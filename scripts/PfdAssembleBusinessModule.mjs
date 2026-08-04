import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, rename, stat } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';

function pfdArg(name) {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}
function pfdRequireCleanGit(root, label) {
  const dirty = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim();
  if (dirty) throw new Error(`${label} 必须是干净 Git 快照，拒绝从 dirty Host 装配`);
}
function pfdArchive(source, target) {
  execFileSync('mkdir', ['-p', target]);
  const stream = execFileSync('git', ['archive', '--format=tar', 'HEAD'], { cwd: source, encoding: 'buffer' });
  execFileSync('tar', ['-xf', '-', '-C', target], { input: stream });
}

const nodeRoot = pfdArg('--node-root');
const vueRoot = pfdArg('--vue-root');
const modulePath = pfdArg('--module');
const outputValue = pfdArg('--output');
const registryEvidence = pfdArg('--registry-evidence');
if (!nodeRoot || !vueRoot || !modulePath || !outputValue || !registryEvidence) {
  throw new Error('必须提供 --node-root --vue-root --module --registry-evidence --output');
}
const resolvedNodeRoot = resolve(nodeRoot);
const resolvedVueRoot = resolve(vueRoot);
const resolvedModule = resolve(modulePath);
const output = resolve(outputValue);
await stat(resolvedModule);
try { await stat(output); throw new Error(`拒绝覆盖已存在的装配目录：${basename(output)}`); } catch (error) { if (error?.code !== 'ENOENT') throw error; }
pfdRequireCleanGit(resolvedNodeRoot, 'Node Host');
pfdRequireCleanGit(resolvedVueRoot, 'Vue Host');
execFileSync(process.execPath, ['scripts/PfdVerifyBusinessModule.mjs', '--module', resolvedModule], { cwd: resolve('.'), stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/PfdVerifyProductionReleaseAvailability.mjs', '--registry-evidence', resolve(registryEvidence)], { cwd: resolve('.'), stdio: 'inherit' });

await mkdir(dirname(output), { recursive: true });
// 与最终目录同父目录，rename 才能保留目录发布的原子语义。
const stage = await mkdtemp(join(dirname(output), '.pfd-business-assemble-'));
try {
  pfdArchive(resolvedNodeRoot, join(stage, 'node-host'));
  pfdArchive(resolvedVueRoot, join(stage, 'vue-host'));
  await mkdir(join(stage, 'modules'));
  await copyFile(resolvedModule, join(stage, 'modules', basename(resolvedModule)));
  await writeFile(join(stage, 'assembly.json'), `${JSON.stringify({
    formatVersion: 1,
    module: basename(resolvedModule),
    nodeCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: resolvedNodeRoot, encoding: 'utf8' }).trim(),
    vueCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: resolvedVueRoot, encoding: 'utf8' }).trim(),
    dataPolicy: 'uninstall-retains-business-data; reinstall-preserves-retained-data',
  }, null, 2)}\n`);
  await rename(stage, output);
  console.log(`Function clean Host 装配快照已生成：${output}`);
} catch (error) {
  await rm(stage, { recursive: true, force: true });
  throw error;
}
