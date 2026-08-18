import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';

function pfdArg(name) {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}
function pfdSha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}
function pfdReadArchive(archive, path) {
  // Excel runtime 已知约 2 MB；显式上限避免 Node 默认 1 MB 把受检制品误判为失败。
  // 上限仍足以防止校验器在异常压缩包上无界占用内存。
  return execFileSync('unzip', ['-p', archive, path], { encoding: 'buffer', maxBuffer: 16 * 1024 * 1024 });
}
function pfdValidateLocalDependencies(packageManifest) {
  for (const [name, specifier] of Object.entries({ ...packageManifest.dependencies, ...packageManifest.peerDependencies })) {
    if (/^(file:|link:|workspace:)/.test(String(specifier))) throw new Error(`模块包生产依赖禁止本地协议：${name}=${specifier}`);
  }
}

const sourceManifest = JSON.parse(await readFile(resolve('packages/admin-plugin/manifest.json'), 'utf8'));
const sourcePackage = JSON.parse(await readFile(resolve('packages/admin-plugin/package.json'), 'utf8'));
const supportedWingRange = '>=0.7.0 <0.8.0';
const modulePath = pfdArg('--module') ?? join('dist', 'admin-plugin', `${sourceManifest.moduleId}-${sourcePackage.version}.phoenix.cool`);
const allowDirty = process.argv.includes('--allow-dirty');
const archive = resolve(modulePath);
if (!archive.endsWith('.phoenix.cool')) throw new Error('Function 业务模块只接受 .phoenix.cool；旧 .pah.cool 后缀不兼容');
const entries = execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' }).trim().split('\n').filter(Boolean).sort();
const forbidden = entries.filter(path => path.startsWith('/') || path.split('/').includes('..') || path.includes('\\') || /(^|\/)(test|tests|__tests__|fixtures|node_modules|runtime-src|scripts)(\/|$)|\.test\.[cm]?[jt]sx?$/.test(path));
if (forbidden.length) throw new Error(`模块包含禁止路径：${forbidden.join(', ')}`);
for (const required of ['README.md', 'plugin.json', 'manifest.json', 'integrity.json', 'metadata/source-package.json']) {
  if (!entries.includes(required)) throw new Error(`模块包缺少 ${required}`);
}

const plugin = JSON.parse(pfdReadArchive(archive, 'plugin.json').toString('utf8'));
const integrity = JSON.parse(pfdReadArchive(archive, 'integrity.json').toString('utf8'));
if (
  plugin.formatVersion !== 1 ||
  plugin.kind !== 'pah-business-module' ||
  plugin.moduleId !== 'phoenix-function-develop' ||
  plugin.manifest !== 'manifest.json' ||
  plugin.integrity !== 'integrity.json' ||
  plugin.installerCompatibility?.pahBusinessModule !== true ||
  plugin.installerCompatibility?.coolNativeHook !== false
) throw new Error('模块包 plugin.json 身份或安装边界不合法');
if (plugin.source?.repository !== 'https://gitee.com/phoenixwing/phoenix-function-develop.git' || !/^[a-f0-9]{40}$/.test(plugin.source?.commit || '') || typeof plugin.source?.dirty !== 'boolean') {
  throw new Error('模块包缺少可信的 Function 源码身份');
}
if (plugin.source.dirty && !allowDirty) throw new Error('模块包来自 dirty 工作树；独立验包默认拒绝');
if (!Array.isArray(integrity.files) || integrity.algorithm !== 'sha256') throw new Error('模块包 integrity 格式不合法');
const declaredPaths = integrity.files.map(item => item.path).sort();
const actualPaths = entries.filter(path => path !== 'integrity.json').sort();
if (JSON.stringify(declaredPaths) !== JSON.stringify(actualPaths)) throw new Error('integrity 文件清单与压缩包内容不一致');
for (const item of integrity.files) {
  if (!item.path || item.path.startsWith('/') || item.path.split('/').includes('..') || !Number.isSafeInteger(item.size) || !/^[a-f0-9]{64}$/.test(item.sha256 || '')) {
    throw new Error(`integrity 声明非法：${JSON.stringify(item)}`);
  }
  const bytes = pfdReadArchive(archive, item.path);
  if (bytes.length !== item.size || pfdSha256(bytes) !== item.sha256) throw new Error(`integrity 校验失败：${item.path}`);
}

const packageManifest = JSON.parse(pfdReadArchive(archive, 'metadata/source-package.json').toString('utf8'));
const manifest = JSON.parse(pfdReadArchive(archive, 'manifest.json').toString('utf8'));
const nodePayload = 'payload/node/phoenix-function-develop';
const vuePayload = 'payload/vue/phoenix-function-develop';
const descriptor = JSON.parse(pfdReadArchive(archive, `${nodePayload}/pah-plugin.artifacts.json`).toString('utf8'));
pfdValidateLocalDependencies(packageManifest);
if (packageManifest.name !== '@phoenix-function-develop/admin-plugin' || packageManifest.version !== plugin.version || manifest.version !== plugin.version || descriptor.version !== plugin.version) {
  throw new Error('模块包 package/manifest/descriptor version 不一致');
}
if (manifest.wingCompatibility !== supportedWingRange || packageManifest.peerDependencies?.['phoenix-wing'] !== supportedWingRange) {
  throw new Error('模块包未声明 Wing 0.7.0+ 正式兼容下限');
}
if (
  manifest.uninstall?.retainDataByDefault !== true ||
  manifest.uninstall?.requiresBackup !== true ||
  manifest.dataOwnership?.retainedOnUninstall !== true ||
  plugin.lifecycle?.manager !== 'pah' ||
  plugin.lifecycle?.installMode !== 'controlled-build-restart' ||
  plugin.lifecycle?.requiresTrustedBackup !== true ||
  plugin.lifecycle?.uninstall?.retainBusinessData !== true ||
  plugin.lifecycle?.uninstall?.retainDictionary !== true ||
  plugin.lifecycle?.uninstall?.purgeEndpoint !== null
) {
  throw new Error('模块包未声明默认保留业务数据的卸载模型');
}
const expectedPayloads = [
  { runtime: 'node', source: nodePayload, target: 'src/modules/phoenix-function-develop' },
  { runtime: 'vue', source: vuePayload, target: 'src/modules/phoenix-function-develop' },
];
if (JSON.stringify(plugin.payloads) !== JSON.stringify(expectedPayloads)) {
  throw new Error('模块包 Node/Vue payload 安装映射不合法');
}
for (const entrypoint of [`${nodePayload}/config.ts`, `${vuePayload}/config.ts`]) {
  if (!entries.includes(entrypoint)) throw new Error(`模块包缺少业务模块入口：${entrypoint}`);
}
for (const migration of manifest.migrations || []) {
  const bytes = pfdReadArchive(archive, `${nodePayload}/${migration.artifact.path}`);
  if (`sha256:${pfdSha256(bytes)}` !== migration.checksum) throw new Error(`迁移 checksum 不一致：${migration.id}`);
}
for (const artifact of descriptor.runtimeArtifacts || []) {
  const bytes = pfdReadArchive(archive, `${nodePayload}/${artifact.path}`);
  if (bytes.length !== artifact.size || pfdSha256(bytes) !== artifact.sha256) throw new Error(`runtime artifact 不一致：${artifact.id}`);
}
console.log(`Function 不可变业务模块校验通过：${basename(archive)}，${integrity.files.length} 个受完整性保护文件。`);
