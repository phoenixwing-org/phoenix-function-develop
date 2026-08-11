import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

function pfdArg(name) {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}
function pfdVersionAtLeast(version, minimum) {
  const found = String(version).match(/^(\d+)\.(\d+)\.(\d+)$/)?.slice(1).map(Number);
  const required = minimum.split('.').map(Number);
  if (!found) return false;
  for (let index = 0; index < required.length; index += 1) {
    if (found[index] > required[index]) return true;
    if (found[index] < required[index]) return false;
  }
  return true;
}

const evidencePath = pfdArg('--registry-evidence');
if (!evidencePath) throw new Error('正式发布必须提供受控 registry evidence；本地 Wing 源码不能替代已发布依赖。');
const evidence = JSON.parse(await readFile(resolve(evidencePath), 'utf8'));
if (evidence.source !== 'npm-registry' || Number.isNaN(Date.parse(evidence.checkedAt || ''))) {
  throw new Error('registry evidence 必须标明 npm-registry 来源和可解析的 checkedAt 时间；本地 lockfile 不可替代。');
}
for (const [packageName, minimum] of [['phoenix-wing', '0.6.4'], ['@phoenix-wing/db-node', '0.6.3']]) {
  const item = evidence.packages?.[packageName];
  if (item?.distTag !== 'latest' || !/^sha(?:256|512)-/.test(item.integrity || '') || !pfdVersionAtLeast(item.version, minimum)) {
    throw new Error(`正式 registry 尚无 ${packageName}@${minimum}+ latest；拒绝把本地源码作为生产兼容性。`);
  }
}
console.log(`Function 正式 registry 依赖可用：${evidence.packages['phoenix-wing'].version} / ${evidence.packages['@phoenix-wing/db-node'].version}。`);
