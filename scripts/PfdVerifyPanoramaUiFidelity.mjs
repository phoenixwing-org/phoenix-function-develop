import { readFile } from 'node:fs/promises';

const pfdLegacyView = new URL('../frontend/src/views/PanoramaView.vue', import.meta.url);
const pfdLegacyController = new URL('../frontend/src/views/PanoramaView.ts', import.meta.url);
const pfdPluginView = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdPanoramaMigration.vue', import.meta.url);
const pfdPluginController = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdPanoramaController.ts', import.meta.url);
const pfdPluginPrimary = new URL('../packages/admin-plugin/vue/phoenix-function-develop/components/PfdPanoramaPrimary.vue', import.meta.url);
const [legacyView, legacyController, pluginView, pluginController, pluginPrimary] = await Promise.all([
  readFile(pfdLegacyView, 'utf8'), readFile(pfdLegacyController, 'utf8'),
  readFile(pfdPluginView, 'utf8'), readFile(pfdPluginController, 'utf8'), readFile(pfdPluginPrimary, 'utf8'),
]);

const pfdLegacyViewAnchors = ['全景图宽度(px)', '截图', '分类', '全景图', '行分类方式', '列分类方式', 'rows', 'columns', 'getCellData', 'showLegend', '数据统计'];
const pfdPluginViewAnchors = ['全景图宽度(px)', 'handleScreenshot', 'html2canvas', '截图可本地下载', '分类', '功能全景图', 'rowGroupBy', 'colGroupBy', 'rows', 'columns', 'cellData', '共 {{ items.length }} 条记录', '年份颜色对应关系：', '标签图标说明：', '其他标识说明：', 'showLegend', 'showPersonMonths', 'showOnlyOutsource', 'showAllPersonMonths'];
const pfdControllerAnchors = ['pfdBuildPanoramaGroupValues', 'pfdBuildPanoramaCellDataMap', 'pfdGetPanoramaCellData', 'pfdFormatPanoramaAxisValue', 'pfdGetPanoramaGroupLabel'];
const pfdPluginControllerAnchors = [
  'pfdIsPanoramaYearVisible',
  'PFD_YEAR_COLOR_CONFIG',
  'pfdFetchFunctionConfig',
  'usePfdBusinessDictionary',
  'pfdTagIconFromDictionaryTags',
];
const pfdAdapterAnchors = ['pfdFetchFunctionCatalog'];
const pfdMissing = [
  ...pfdLegacyViewAnchors.filter(anchor => !legacyView.includes(anchor)),
  ...pfdPluginViewAnchors.filter(anchor => !pluginView.includes(anchor) && !pluginController.includes(anchor)),
  ...pfdControllerAnchors.filter(anchor => !legacyController.includes(anchor) || !pluginController.includes(anchor)),
  ...pfdPluginControllerAnchors.filter(anchor => !pluginController.includes(anchor)),
  ...pfdAdapterAnchors.filter(anchor => !pluginController.includes(anchor)),
];
if (pfdMissing.length) {
  console.error(`Panorama UI/算法保真锚点缺失：${pfdMissing.join(', ')}`);
  process.exitCode = 1;
} else if (!pluginView.includes('<PnwPageLayout title="全景图">') || pluginView.includes('PfdMigrationPlaceholder')) {
  console.error('Panorama 未由真实 Wing 页面承载，或仍保留迁移占位页。');
  process.exitCode = 1;
} else if (!pluginView.includes('changes: true') || !pluginPrimary.includes('修改状态') || !pluginPrimary.includes('拖放分组已接通') || !pluginPrimary.includes('批量评估') || !pluginController.includes('pfdCreateFunctionEvaluation') || !pluginController.includes('pfdAdoptFunctionEvaluation')) {
  console.error('Panorama 的修改状态、拖放或批量评估接入没有准确显示。');
  process.exitCode = 1;
} else {
  console.log('Panorama UI：Legacy 分组工具栏、屋顶表头、二维网格、年份色块、修改状态、浏览器本地截图、拖放分组和当前已保存资料的批量评估锚点保持；即时保存不提供伪撤销。');
}
