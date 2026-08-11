import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

function pfdArgument(name) {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}

const manifest = JSON.parse(await readFile(resolve('packages/admin-plugin/manifest.json'), 'utf8'));
const packageManifest = JSON.parse(await readFile(resolve('packages/admin-plugin/package.json'), 'utf8'));
const output = resolve(pfdArgument('--output') ?? join('dist', 'admin-plugin', `${manifest.moduleId}-${packageManifest.version}.phoenix.cool`));
const registryEvidence = pfdArgument('--registry-evidence');
if (!registryEvidence) {
  throw new Error('必须提供 --registry-evidence <受控证据.json>；--output 省略时写入 dist/admin-plugin');
}

function pfdRunNode(script, args = []) {
  execFileSync(process.execPath, [script, ...args], { cwd: resolve('.'), stdio: 'inherit' });
}

function pfdRunPnpm(script) {
  execFileSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', [script], { cwd: resolve('.'), stdio: 'inherit' });
}

// 此顺序是发布契约：不得依赖发布者此前手工运行过的门禁或旧 runtime 制品。
pfdRunNode('scripts/PfdBuildFunctionImportRuntime.mjs');
pfdRunPnpm('admin-plugin:verify');
pfdRunNode('scripts/PfdVerifyProductionReleaseAvailability.mjs', ['--registry-evidence', resolve(registryEvidence)]);
pfdRunNode('scripts/PfdBuildBusinessModule.mjs', ['--output', output]);

console.log(`Function Phoenix 业务模块已完成受控发布构建：${output}`);
