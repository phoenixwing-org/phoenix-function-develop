import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../packages/admin-plugin/manifest.json', import.meta.url), 'utf8'));
const packageManifest = JSON.parse(await readFile(new URL('../packages/admin-plugin/package.json', import.meta.url), 'utf8'));
const wingPackageUrl = new URL('../../phoenix-admin-vue/node_modules/phoenix-wing/package.json', import.meta.url);
const wingEntrypointUrl = new URL('../../phoenix-admin-vue/node_modules/phoenix-wing/dist/icons/pnwIconCatalog.js', import.meta.url);
const wingPackage = JSON.parse(await readFile(wingPackageUrl, 'utf8'));
const { pnwIsIconName } = await import(wingEntrypointUrl.href);

function pfdCollectPnwIconIds(value, found = new Set()) {
  if (typeof value === 'string' && value.startsWith('pnw:')) found.add(value);
  else if (Array.isArray(value)) value.forEach(item => pfdCollectPnwIconIds(item, found));
  else if (value && typeof value === 'object') Object.values(value).forEach(item => pfdCollectPnwIconIds(item, found));
  return found;
}

if (manifest.wingCompatibility !== '>=0.6.2 <0.7.0' || packageManifest.peerDependencies?.['phoenix-wing'] !== '>=0.6.2 <0.7.0') {
  throw new Error('Function 的 manifest 与 peerDependency 必须共同声明 Phoenix Wing >=0.6.2 <0.7.0');
}

if (!/^0\.6\.[2-9]\d*$/.test(wingPackage.version)) {
  throw new Error(`Function 图标语义基线要求已安装 Phoenix Wing 0.6.2+ 且小于 0.7，当前为 ${wingPackage.version}`);
}

const invalid = [...pfdCollectPnwIconIds(manifest)]
  .filter(iconId => !pnwIsIconName(iconId.slice('pnw:'.length)));
if (invalid.length) {
  throw new Error(`Function manifest 含不存在的 Wing 图标：${invalid.join(', ')}`);
}

console.log(`Function 插件图标语义通过：Phoenix Wing ${wingPackage.version} catalog 已确认 ${[...pfdCollectPnwIconIds(manifest)].join(', ')}。`);
