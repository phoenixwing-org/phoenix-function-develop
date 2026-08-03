import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pahResolveLocalWing } from '../../phoenix-admin-vue/scripts/pah-wing-mode.mjs';

const pfdRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pfdAdminRoot = path.resolve(pfdRoot, '../phoenix-admin-vue');
const pfdWing = pahResolveLocalWing(pfdAdminRoot, {
  ...process.env,
  PHOENIX_WING_MODE: 'local',
  PHOENIX_WING_ROOT: path.resolve(pfdRoot, '../phoenix-wing'),
});
const pfdEntrypoint = path.join(pfdWing.root, 'dist/index.d.ts');
const pfdTypes = await readFile(pfdEntrypoint, 'utf8');

await access(pfdEntrypoint);
for (const component of ['PnwPrimaryPanel', 'PnwPrimarySection']) {
  if (!pfdTypes.includes(`export { default as ${component} }`)) {
    throw new Error(`Wing ${pfdWing.version} 候选缺少 ${component} 导出：${pfdEntrypoint}`);
  }
}

console.log(`Function Primary 候选通过：Admin resolver 已锁定 Wing ${pfdWing.version}@${pfdWing.commit.slice(0, 12)}。`);
