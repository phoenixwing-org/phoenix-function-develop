import { readFile } from 'node:fs/promises';

const pfdLegacy = new URL('../frontend/src/views/FunctionCards.vue', import.meta.url);
const pfdPlugin = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdFunctionCardsMigration.vue', import.meta.url);
const pfdPrimary = new URL('../packages/admin-plugin/vue/phoenix-function-develop/components/PfdFunctionCardsPrimary.vue', import.meta.url);
const [legacy, plugin, primary] = await Promise.all([readFile(pfdLegacy, 'utf8'), readFile(pfdPlugin, 'utf8'), readFile(pfdPrimary, 'utf8')]);
const pfdSurface = `${plugin}\n${primary}`;
const pfdAnchors = [
  '搜索功能名称', '自定义分组', '对标软件', '功能卡片', '暂无数据',
  '需求详情', 'Markdown 格式', '源码', '预览', '评估ID:',
  'filters.clientGroup', 'filters.competitor', 'filters.hasOutsource', 'filters.hasEvaluated', 'filters.hasRequirement', 'filters.evaluators', '排序设置', 'pagination.page',
  'handleViewDetail(row)', 'handleAdd', 'handleRefresh', 'v-html',
];
const pfdMissing = pfdAnchors.filter(anchor => !legacy.includes(anchor) || !pfdSurface.includes(anchor));
if (pfdMissing.length) {
  console.error(`FunctionCards UI 保真锚点缺失：${pfdMissing.join(', ')}`);
  process.exitCode = 1;
} else if (!plugin.includes('<PnwPageLayout title="功能卡片">') || plugin.includes('PfdMigrationPlaceholder')) {
  console.error('FunctionCards 未由真实 Wing 页面承载，或仍保留迁移占位页。');
  process.exitCode = 1;
} else {
  console.log('Function cards UI：Legacy 卡片、读取筛选、分页、详情 Drawer 与 Markdown 预览锚点保持；导出/评估写入仍不启用。');
}
