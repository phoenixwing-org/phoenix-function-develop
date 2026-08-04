import { readFile } from 'node:fs/promises';

const pfdLegacyView = new URL('../frontend/src/views/PanoramaView.vue', import.meta.url);
const pfdLegacyController = new URL('../frontend/src/views/PanoramaView.ts', import.meta.url);
const pfdPluginView = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdPanoramaMigration.vue', import.meta.url);
const pfdPluginController = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdPanoramaController.ts', import.meta.url);
const [legacyView, legacyController, pluginView, pluginController] = await Promise.all([
  readFile(pfdLegacyView, 'utf8'), readFile(pfdLegacyController, 'utf8'),
  readFile(pfdPluginView, 'utf8'), readFile(pfdPluginController, 'utf8'),
]);

const pfdLegacyViewAnchors = ['全景图宽度(px)', '截图', '分类', '全景图', '行分类方式', '列分类方式', 'rows', 'columns', 'getCellData', 'showLegend', '数据统计'];
const pfdPluginViewAnchors = ['全景图宽度(px)', '截图（迁移中）', '分类', '功能全景图', 'rowGroupBy', 'colGroupBy', 'rows', 'columns', 'cellData', '共 {{ items.length }} 条记录', '年份颜色对应关系：', '标签图标说明：', '其他标识说明：', 'showLegend', 'showPersonMonths', 'showOnlyOutsource', 'showAllPersonMonths'];
const pfdControllerAnchors = ['pfdBuildPanoramaGroupValues', 'pfdBuildPanoramaCellDataMap', 'pfdGetPanoramaCellData', 'pfdFormatPanoramaAxisValue', 'pfdGetPanoramaGroupLabel'];
const pfdPluginControllerAnchors = ['pfdIsPanoramaYearVisible', 'PFD_YEAR_COLOR_CONFIG', 'PFD_TAG_ICONS'];
const pfdAdapterAnchors = ['pfdFetchFunctionCatalog'];
const pfdMissing = [
  ...pfdLegacyViewAnchors.filter(anchor => !legacyView.includes(anchor)),
  ...pfdPluginViewAnchors.filter(anchor => !pluginView.includes(anchor)),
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
} else {
  console.log('Panorama UI：Legacy 分组工具栏、屋顶表头、二维网格、年份色块和只读刷新锚点保持；写入类操作明确迁移中。');
}
