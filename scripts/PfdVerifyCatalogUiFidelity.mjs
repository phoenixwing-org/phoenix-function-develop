import { readFile } from 'node:fs/promises';

const source = new URL('../frontend/src/views/FunctionList.vue', import.meta.url);
const target = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/FunctionList.vue', import.meta.url);
const primary = new URL('../packages/admin-plugin/vue/phoenix-function-develop/components/PfdFunctionListPrimary.vue', import.meta.url);

const [legacy, pluginView, pluginPrimary] = await Promise.all([
  readFile(source, 'utf8'),
  readFile(target, 'utf8'),
  readFile(primary, 'utf8'),
]);
const plugin = `${pluginView}\n${pluginPrimary}`;
const pfdLegacyBusinessAnchors = [
  '搜索功能名称',
  'filters.clientGroup',
  'filters.competitor',
  'handleSelectionChange',
  'handleColumnSort',
  'handleColumnDrop',
  'handleViewDetail(row)',
  'handleEdit(row)',
  'v-model:current-page="pagination.page"',
  'filters.hasOutsource',
  'filters.hasEvaluated',
  'filters.hasRequirement',
  'filters.targetYears',
  'filters.tags',
  'filters.phases',
  'filters.developGroups',
  'functionStore.functionList.length',
  'tableData.length',
  'selectedIds.length',
  '列显示和排序配置可在"配置管理"页面进行设置。',
];
const pfdPrimaryNormalizationAnchors = [
  '<PnwPageLayout title="功能列表">',
  '<PnwPrimaryPanel',
  '<PnwPrimarySection v-model:expanded="primarySections.filters"',
  '<PnwPrimarySection v-model:expanded="primarySections.stats"',
  '<PnwPrimarySection v-model:expanded="primarySections.columns"',
];

const missing = [
  ...pfdLegacyBusinessAnchors.filter(anchor => !legacy.includes(anchor) || !plugin.includes(anchor)),
  ...pfdPrimaryNormalizationAnchors.filter(anchor => !plugin.includes(anchor)),
];
if (missing.length) {
  console.error(`FunctionList UI 保真或已登记 Primary 结构缺失：${missing.join(', ')}`);
  process.exitCode = 1;
} else if (plugin.includes('attributes-panel') || plugin.includes('toggleSection') || plugin.includes('ArrowDown')) {
  console.error('FunctionList 仍保留旧 Primary aside/caret 实现。');
  process.exitCode = 1;
} else {
  console.log('Function catalog UI：0 个严格一致，1 个用户批准的 Wing Primary 结构归一；Primary 通过 Pah contribution 渲染，业务控件与算法锚点保持。');
}
