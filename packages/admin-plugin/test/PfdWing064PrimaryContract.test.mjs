import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const wingPackage = JSON.parse(await readFile(new URL('../node_modules/phoenix-wing/package.json', import.meta.url), 'utf8'));
const adapter = await readFile(new URL('../vue/phoenix-function-develop/adapters/PfdPahPrimaryAdapter.ts', import.meta.url), 'utf8');
const primaryFiles = [
  'PfdFunctionListPrimary.vue',
  'PfdFunctionCardsPrimary.vue',
  'PfdFunctionAnalysisPrimary.vue',
  'PfdPanoramaPrimary.vue',
  'PfdAnnualPlanPrimary.vue',
  'PfdProjectSchedulePrimary.vue',
  'PfdDataManagementPrimary.vue',
  'PfdConfigManagementPrimary.vue',
];

test('Wing 0.6.4：Function 从插件自身 Registry 依赖消费 Primary，并不复制折叠箭头样式', async () => {
  assert.equal(wingPackage.version, '0.6.4');
  assert.match(adapter, /usePahViewContributions/);
  assert.match(adapter, /primary:\s*\{/);

  for (const file of primaryFiles) {
    const source = await readFile(new URL(`../vue/phoenix-function-develop/components/${file}`, import.meta.url), 'utf8');
    assert.match(source, /PnwPrimaryPanel/);
    assert.match(source, /PnwPrimarySection/);
    assert.doesNotMatch(source, /PnwExpandCaret|pnw-primary-section-toggle|pnw-expand-twistie-inline/);
  }
});
