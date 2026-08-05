import { readFile } from 'node:fs/promises';

const pfdLegacyView = new URL('../frontend/src/views/FunctionAnalysis.vue', import.meta.url);
const pfdLegacyController = new URL('../frontend/src/views/FunctionAnalysis.ts', import.meta.url);
const pfdPluginView = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdFunctionAnalysisMigration.vue', import.meta.url);
const pfdPluginController = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdFunctionAnalysisController.ts', import.meta.url);

const [legacyView, legacyController, pluginView, pluginController] = await Promise.all([
  readFile(pfdLegacyView, 'utf8'),
  readFile(pfdLegacyController, 'utf8'),
  readFile(pfdPluginView, 'utf8'),
  readFile(pfdPluginController, 'utf8'),
]);

const pfdViewAnchors = [
  '按开发类型的人年分析',
  '全部年份',
  '功能数',
  '按年份统计（柱状图）',
  '按年份分布（饼图）',
  '按年份费用分析',
  '按年份详细统计',
  '费用（万元）',
  'selectedYear',
  'chartDisplayType',
  'barChartUnit',
  'barChartMode',
  'barChartShowLabel',
  'costChartType',
  'developGroupStatistics',
  'yearStatistics',
];
const pfdControllerAnchors = [
  'pfdCalculateFunctionYearStatistics',
  'pfdCalculateFunctionDevelopGroupStatistics',
  'pfdBuildFunctionAnalysisYearGroupChartData',
  'pfdBuildFunctionAnalysisYearGroupDisplaySeries',
  'pfdFormatFunctionAnalysisDevelopGroupTooltip',
  'ResizeObserver',
  'handleRefresh',
];
const pfdPluginAdapterAnchors = ['pfdFetchFunctionCatalog', 'PFD_ANALYSIS_PREFERENCES_KEY', 'pfdReadFunctionAnalysisPreferences', 'pfdPersistPreferences', 'storage.set'];
const pfdMissing = [
  ...pfdViewAnchors.filter(anchor => !legacyView.includes(anchor) || !pluginView.includes(anchor)),
  ...pfdControllerAnchors.filter(anchor => !legacyController.includes(anchor) || !pluginController.includes(anchor)),
  ...pfdPluginAdapterAnchors.filter(anchor => !pluginController.includes(anchor)),
];

if (pfdMissing.length) {
  console.error(`FunctionAnalysis UI/算法保真锚点缺失：${pfdMissing.join(', ')}`);
  process.exitCode = 1;
} else if (!pluginView.includes('<PnwPageLayout title="人员需求分析">') || pluginView.includes('PfdMigrationPlaceholder')) {
  console.error('FunctionAnalysis 未由真实 Wing 页面承载，或仍保留迁移占位页。');
  process.exitCode = 1;
} else {
  console.log('Function analysis UI：Legacy 四个分析区域、图表切换与只读统计 adapter 锚点保持；PageLayout 是已登记 Host 结构归一。');
}
