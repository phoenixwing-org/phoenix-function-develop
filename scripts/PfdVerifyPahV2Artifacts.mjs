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
if (!Array.isArray(manifest.migrations) || manifest.migrations.length !== 1) failures.push('首批必须且只能声明一个 catalog DDL 制品');

const declaredPaths = (manifest.migrations || []).map(item => item.artifact?.path).sort();
const packagedPaths = await pfdListSqlArtifacts(new URL('./migrations/', pluginRoot), pluginRoot);
if (JSON.stringify(declaredPaths) !== JSON.stringify(packagedPaths)) failures.push('manifest 与随包 SQL 制品不是一一对应');

for (const migration of manifest.migrations || []) {
  const artifactUrl = new URL(`./${migration.artifact.path}`, pluginRoot);
  const bytes = await readFile(artifactUrl);
  const checksum = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
  if (migration.checksum !== checksum) failures.push(`SHA-256 不匹配：${migration.id}`);
  const sql = bytes.toString('utf8');
  const executableSql = sql.replace(/^--.*$/gm, '');
  if (!/CREATE TABLE IF NOT EXISTS phoenix_function/.test(sql) || !/CREATE TABLE IF NOT EXISTS phoenix_config/.test(sql)) failures.push('DDL 未覆盖功能列表只读的两张业务表');
  if (!/CREATE INDEX IF NOT EXISTS/.test(sql)) failures.push('DDL 缺少幂等索引声明');
  if (/\b(BEGIN|COMMIT|ROLLBACK|INSERT|UPDATE|DELETE|DROP|TRUNCATE|GRANT|REVOKE|ALTER\s+TABLE)\b/i.test(executableSql)) failures.push('SQL v1 首批制品不得包含事务控制、数据修正或破坏性 DDL');
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Pah v2 Function 制品通过：descriptor、路径、SHA-256 与只读 DDL 边界一致。');
}
