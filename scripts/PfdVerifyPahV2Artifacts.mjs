import { createHash } from 'node:crypto';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';

const pluginRoot = new URL('../packages/admin-plugin/midway/phoenix-function-develop/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('../packages/admin-plugin/manifest.json', import.meta.url), 'utf8'));
const descriptor = JSON.parse(await readFile(new URL('./pah-plugin.artifacts.json', pluginRoot), 'utf8'));
const failures = [];

async function pfdListSqlArtifacts(directoryUrl, rootUrl) {
  const entries = await readdir(directoryUrl, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const entryUrl = new URL(`./${entry.name}`, directoryUrl);
    const state = await lstat(entryUrl);
    if (state.isSymbolicLink()) failures.push(`迁移目录不允许符号链接：${entry.name}`);
    else if (entry.isDirectory()) results.push(...await pfdListSqlArtifacts(entryUrl, rootUrl));
    else if (entry.isFile() && entry.name.endsWith('.sql')) results.push(relative(resolve(rootUrl.pathname), resolve(entryUrl.pathname)).replaceAll('\\', '/'));
  }
  return results.sort();
}

if (manifest.formatVersion !== 2) failures.push('manifest 必须升级到 Pah formatVersion 2');
if (descriptor.formatVersion !== 1) failures.push('制品 descriptor 必须使用 formatVersion 1');
if (descriptor.moduleId !== manifest.moduleId || descriptor.version !== manifest.version) failures.push('descriptor 与 manifest 的 moduleId/version 不一致');
const expectedRuntimeArtifact = {
  id: 'pfd-excel-import-runtime',
  runtime: 'node',
  format: 'commonjs',
  path: 'runtime/PfdFunctionImportExcelRuntime.cjs',
};
if (!Array.isArray(descriptor.runtimeArtifacts) || descriptor.runtimeArtifacts.length !== 1) {
  failures.push('descriptor 必须精确声明一个 Node Excel 导入运行时制品');
} else {
  const runtimeArtifact = descriptor.runtimeArtifacts[0];
  for (const [key, value] of Object.entries(expectedRuntimeArtifact)) {
    if (runtimeArtifact[key] !== value) failures.push(`运行时制品字段不匹配：${key}`);
  }
  if (!Number.isSafeInteger(runtimeArtifact.size) || runtimeArtifact.size <= 0) failures.push('运行时制品 size 必须为正整数');
  if (!/^[a-f0-9]{64}$/.test(runtimeArtifact.sha256 || '')) failures.push('运行时制品 sha256 格式不合法');
  const runtimeUrl = new URL(`./${runtimeArtifact.path || ''}`, pluginRoot);
  const runtimeState = await lstat(runtimeUrl).catch(() => undefined);
  if (!runtimeState?.isFile() || runtimeState.isSymbolicLink()) {
    failures.push('运行时制品必须是随包普通文件，且不得使用符号链接');
  } else {
    const bytes = await readFile(runtimeUrl);
    if (bytes.length !== runtimeArtifact.size) failures.push('运行时制品 size 与实际字节不一致');
    if (createHash('sha256').update(bytes).digest('hex') !== runtimeArtifact.sha256) failures.push('运行时制品 SHA-256 与实际字节不一致');
    const meta = JSON.parse(await readFile(new URL('./runtime/PfdFunctionImportExcelRuntime.meta.json', pluginRoot), 'utf8'));
    if (meta.path !== runtimeArtifact.path || meta.size !== runtimeArtifact.size || meta.sha256 !== runtimeArtifact.sha256 || !Number.isSafeInteger(meta.gzipSize) || meta.gzipSize <= 0) {
      failures.push('运行时制品元数据与 descriptor 不一致，或缺少 gzipSize');
    }
  }
}
const expectedMigrations = [
  {
    id: 'phoenix-function-develop-catalog-bootstrap',
    version: 1,
    path: 'migrations/0001-pfd-catalog-bootstrap.sql',
    table: 'phoenix_function',
    checksum: 'sha256:44aa661a97d1525c18af460e064d1074d64156fa8370dfc60709480f3dcc5184',
  },
  {
    id: 'phoenix-function-develop-plan-readonly',
    version: 2,
    path: 'migrations/0002-pfd-plan-readonly.sql',
    table: 'phoenix_plan',
  },
  {
    id: 'phoenix-function-develop-function-evaluation',
    version: 3,
    path: 'migrations/0003-pfd-function-evaluation.sql',
    table: 'phoenix_function_evaluation',
  },
];
if (!Array.isArray(manifest.migrations) || manifest.migrations.length !== expectedMigrations.length) failures.push('DDL 制品必须精确覆盖 catalog v1、计划 v2 与评估 v3');

const declaredPaths = (manifest.migrations || []).map(item => item.artifact?.path).sort();
const packagedPaths = await pfdListSqlArtifacts(new URL('./migrations/', pluginRoot), pluginRoot);
if (JSON.stringify(declaredPaths) !== JSON.stringify(packagedPaths)) failures.push('manifest 与随包 SQL 制品不是一一对应');

for (const expected of expectedMigrations) {
  const migration = manifest.migrations?.find(item => item.id === expected.id);
  if (!migration || migration.version !== expected.version || migration.artifact?.path !== expected.path) {
    failures.push(`迁移元数据不匹配：${expected.id}`);
    continue;
  }
  if (expected.checksum && migration.checksum !== expected.checksum) failures.push(`${expected.id} 的既有 checksum 不得改写`);
  const artifactUrl = new URL(`./${migration.artifact.path}`, pluginRoot);
  const bytes = await readFile(artifactUrl);
  const checksum = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
  if (migration.checksum !== checksum) failures.push(`SHA-256 不匹配：${migration.id}`);
  const sql = bytes.toString('utf8');
  const executableSql = sql.replace(/^--.*$/gm, '');
  if (!new RegExp(`CREATE TABLE IF NOT EXISTS ${expected.table}`).test(sql)) failures.push(`DDL 未覆盖业务表：${expected.table}`);
  if (expected.version === 1 && (!/CREATE TABLE IF NOT EXISTS phoenix_function/.test(sql) || !/CREATE TABLE IF NOT EXISTS phoenix_config/.test(sql))) {
    failures.push('catalog v1 未覆盖功能列表只读的两张业务表');
  }
  if (expected.version === 2 && !/"planId" INTEGER NOT NULL UNIQUE/.test(sql)) failures.push('计划只读 v2 缺少 Legacy planId 唯一约束');
  if (expected.version === 3 && (!/"evaluatorUserId" INTEGER NOT NULL/.test(sql) || /\bevaluator\b\s+VARCHAR/i.test(sql))) failures.push('评估 v3 必须只保存 Host 稳定 evaluatorUserId');
  if (!/CREATE INDEX IF NOT EXISTS/.test(sql)) failures.push('DDL 缺少幂等索引声明');
  if (/\b(BEGIN|COMMIT|ROLLBACK|INSERT|UPDATE|DELETE|DROP|TRUNCATE|GRANT|REVOKE|ALTER\s+TABLE)\b/i.test(executableSql)) failures.push(`${migration.id} 不得包含事务控制、数据修正或破坏性 DDL`);
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Pah v2 Function 制品通过：descriptor、路径、SHA-256 与业务 DDL 边界一致。');
}
