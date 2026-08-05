import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const list = await readFile(new URL('../vue/phoenix-function-develop/views/FunctionList.vue', import.meta.url), 'utf8');
const listStyles = await readFile(new URL('../vue/phoenix-function-develop/views/FunctionList.css', import.meta.url), 'utf8');
const placeholder = await readFile(new URL('../vue/phoenix-function-develop/views/PfdMigrationPlaceholder.vue', import.meta.url), 'utf8');
const controller = await readFile(new URL('../vue/phoenix-function-develop/views/PfdFunctionListController.ts', import.meta.url), 'utf8');
const primary = await readFile(new URL('../vue/phoenix-function-develop/components/PfdFunctionListPrimary.vue', import.meta.url), 'utf8');
const adapter = await readFile(new URL('../vue/phoenix-function-develop/adapters/PfdPahPrimaryAdapter.ts', import.meta.url), 'utf8');
const config = await readFile(new URL('../vue/phoenix-function-develop/config.ts', import.meta.url), 'utf8');
const pagePrimaryCases = [
  ['cards', 'PfdFunctionCardsMigration.vue', 'PfdFunctionCardsPrimary.vue', 3],
  ['analysis', 'PfdFunctionAnalysisMigration.vue', 'PfdFunctionAnalysisPrimary.vue', 3],
  ['panorama', 'PfdPanoramaMigration.vue', 'PfdPanoramaPrimary.vue', 4],
  ['annual-plan', 'PfdAnnualPlanMigration.vue', 'PfdAnnualPlanPrimary.vue', 5],
  ['data', 'PfdDataManagementMigration.vue', 'PfdDataManagementPrimary.vue', 3],
  ['config', 'PfdConfigManagementMigration.vue', 'PfdConfigManagementPrimary.vue', 3],
  ['project-schedule', 'PfdProjectScheduleMigration.vue', 'PfdProjectSchedulePrimary.vue', 3],
];

test('Pfd Primary：功能列表通过产品 Pah adapter 贡献 Wing Panel/Section，Editor 不再内嵌 Primary', () => {
  assert.match(list, /usePfdPagePrimaryContribution\('\/function-develop\/catalog'/);
  assert.match(list, /<PnwPageLayout title="功能列表">/);
  assert.match(list, /import \{ PnwPageLayout \} from 'phoenix-wing'/);
  assert.doesNotMatch(list, /PfdPhoenixPage|#titleCenter|#titleActions|#main/);
  assert.match(listStyles, /\.pfd-function-list-main[\s\S]*padding: 0;/);
  assert.match(placeholder, /PnwPageLayout/);
  assert.doesNotMatch(placeholder, /PnwPrimaryPanel|PnwPrimarySection/);
  assert.doesNotMatch(list, /PnwPrimaryPanel|pfd-function-list-workspace/);
  assert.match(primary, /PnwPrimaryPanel/);
  assert.equal((primary.match(/<PnwPrimarySection/g) || []).length, 3);
  assert.match(adapter, /usePahViewContributions/);
  assert.match(adapter, /primary:\s*\{/);
  assert.match(config, /installPfdPahPrimaryAdapter\(\)/);
  assert.doesNotMatch(list, /ArrowDown|attributes-panel|toggleSection|isSectionExpanded/);
});

test('Pfd Primary：展开状态由插件按 catalog route 持有，三个业务 Section 受控绑定', () => {
  assert.match(controller, /'phoenix-function-develop-catalog'/);
  assert.match(controller, /filters: true/);
  assert.match(controller, /stats: true/);
  assert.match(controller, /columns: true/);
  for (const section of ['filters', 'stats', 'columns']) {
    assert.match(primary, new RegExp(`v-model:expanded="primarySections\\.${section}"`));
  }
});

test('Pfd Primary：已恢复业务页把 legacy 右侧筛选、显示或统计贡献给框架容器', async () => {
  for (const [routeId, viewFile, primaryFile, minimumSections, minimumViewSections = 0] of pagePrimaryCases) {
    const view = await readFile(new URL(`../vue/phoenix-function-develop/views/${viewFile}`, import.meta.url), 'utf8');
    const pagePrimary = await readFile(new URL(`../vue/phoenix-function-develop/components/${primaryFile}`, import.meta.url), 'utf8');
    assert.match(view, new RegExp(`usePfdPagePrimaryContribution\\('\\/function-develop\\/${routeId}'`));
    assert.doesNotMatch(view, /<PnwPrimaryPanel/);
    assert.match(pagePrimary, /PnwPrimaryPanel/);
    assert.ok((pagePrimary.match(/<PnwPrimarySection/g) || []).length >= minimumSections);
    assert.ok((view.match(/id: '/g) || []).length >= minimumViewSections);
  }
});
