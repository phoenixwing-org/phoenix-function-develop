import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';

const pfdConfirmation = 'RESET-PHOENIX-FUNCTION';

function pfdArgument(name) {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}

function pfdIsAllowedDevelopmentDatabase(database) {
  return /^phoenix_admin(?:_[a-z0-9]+)*_dev(?:_[a-z0-9]+)*$/i.test(database);
}

function pfdPrintUsage() {
  console.log(`\n仅清空 Phoenix Function 的 phoenix_function 表（不清空配置、用户、权限或其他插件表）。\n\n默认仅预检，不连接或修改数据库：\n  pnpm admin-plugin:reset:function-data -- --database <开发库名>\n\n实际执行前会先生成 pg_dump 备份，且必须明确确认：\n  pnpm admin-plugin:reset:function-data -- --database phoenix_admin_multi_plugin_clean_dev_20260802 \\\n+    --backup-dir /private/tmp/pfd-function-backups --execute --confirm ${pfdConfirmation}\n\n限制：\n  - 数据库名必须是 phoenix_admin_*_dev* 形式；拒绝生产库和未命名的默认库。\n  - 只使用 psql/pg_dump 当前环境已配置的本地连接信息；不接收密码。\n  - TRUNCATE 不带 CASCADE；若存在未预期外键依赖会失败并回滚。\n`);
}

function pfdReadCurrentState(database) {
  const result = execFileSync('psql', [
    '--dbname', database,
    '--no-psqlrc',
    '--tuples-only',
    '--no-align',
    '--set', 'ON_ERROR_STOP=1',
    '--command', "SELECT current_database(), (SELECT count(*) FROM phoenix_function);",
  ], { encoding: 'utf8' }).trim();
  const [actualDatabase, countText] = result.split('|');
  if (actualDatabase !== database) throw new Error('数据库连接校验失败：当前连接不是请求的目标数据库');
  const count = Number(countText);
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('无法读取 phoenix_function 的记录数');
  return count;
}

function pfdResetTransaction(database) {
  const output = execFileSync('psql', [
    '--dbname', database,
    '--no-psqlrc',
    '--tuples-only',
    '--no-align',
    '--set', 'ON_ERROR_STOP=1',
    '--command', [
      'BEGIN;',
      'LOCK TABLE phoenix_function IN ACCESS EXCLUSIVE MODE;',
      "SELECT 'before=' || count(*) FROM phoenix_function;",
      'TRUNCATE TABLE phoenix_function RESTART IDENTITY;',
      "SELECT 'after=' || count(*) FROM phoenix_function;",
      'COMMIT;',
    ].join('\n'),
  ], { encoding: 'utf8' }).trim();
  const values = Object.fromEntries(output.split(/\r?\n/).filter(Boolean).map(line => line.split('=', 2)));
  if (values.before === undefined || values.after !== '0') throw new Error('清空后校验失败；请检查数据库事务输出');
  return Number(values.before);
}

async function pfdMain() {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    pfdPrintUsage();
    return;
  }

  const database = pfdArgument('--database');
  if (!database || !pfdIsAllowedDevelopmentDatabase(database)) {
    throw new Error('必须提供符合 phoenix_admin_*_dev* 规则的开发数据库名；拒绝在未受控数据库上运行');
  }

  const execute = process.argv.includes('--execute');
  if (!execute) {
    console.log(`预检：目标库 ${database}；将只清空 phoenix_function。未传 --execute，未连接、未备份、未写入。`);
    console.log(`如确认，请追加 --backup-dir <绝对目录> --execute --confirm ${pfdConfirmation}`);
    return;
  }

  if (pfdArgument('--confirm') !== pfdConfirmation) {
    throw new Error(`拒绝执行：必须精确传入 --confirm ${pfdConfirmation}`);
  }
  const backupDirectoryArgument = pfdArgument('--backup-dir');
  if (!backupDirectoryArgument || !backupDirectoryArgument.startsWith('/')) {
    throw new Error('拒绝执行：必须通过 --backup-dir 提供绝对备份目录');
  }

  const before = pfdReadCurrentState(database);
  const backupRoot = resolve(backupDirectoryArgument);
  await mkdir(backupRoot, { recursive: true });
  const backupDirectory = await mkdtemp(join(backupRoot, 'pfd-function-reset-'));
  const backupFile = join(backupDirectory, `${database}-phoenix_function-before-reset.dump`);
  execFileSync('pg_dump', [
    '--dbname', database,
    '--format', 'custom',
    '--file', backupFile,
    '--table', 'phoenix_function',
    '--no-owner',
    '--no-privileges',
  ], { stdio: 'inherit' });

  const removed = pfdResetTransaction(database);
  if (removed !== before) throw new Error(`并发保护失败：预检 ${before} 条，锁表后为 ${removed} 条；请从备份核对后再继续`);
  console.log(`已清空 phoenix_function：${removed} 条；备份：${basename(backupFile)}。`);
  console.log(`备份路径：${backupFile}`);
}

pfdMain().catch(error => {
  console.error(error instanceof Error ? error.message : 'Function 数据重置失败');
  process.exitCode = 1;
});
