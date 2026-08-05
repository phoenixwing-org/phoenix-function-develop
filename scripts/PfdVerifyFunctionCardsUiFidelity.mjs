import { readFile } from 'node:fs/promises';

const pfdLegacy = new URL('../frontend/src/views/FunctionCards.vue', import.meta.url);
const pfdPlugin = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdFunctionCardsMigration.vue', import.meta.url);
const pfdPrimary = new URL('../packages/admin-plugin/vue/phoenix-function-develop/components/PfdFunctionCardsPrimary.vue', import.meta.url);
const pfdDetail = new URL('../packages/admin-plugin/vue/phoenix-function-develop/components/PfdFunctionDetailEditor.vue', import.meta.url);
const pfdEvaluation = new URL('../packages/admin-plugin/vue/phoenix-function-develop/components/PfdFunctionEvaluationSection.vue', import.meta.url);
const [legacy, plugin, primary, detail, evaluation] = await Promise.all([readFile(pfdLegacy, 'utf8'), readFile(pfdPlugin, 'utf8'), readFile(pfdPrimary, 'utf8'), readFile(pfdDetail, 'utf8'), readFile(pfdEvaluation, 'utf8')]);
const pfdSurface = `${plugin}\n${primary}\n${detail}\n${evaluation}`;
const pfdAnchors = [
  '搜索功能名称', '自定义分组', '对标软件', '功能卡片', '暂无数据',
  '需求详情', 'Markdown 格式', '源码', '预览', '评估人:', '评估ID:', 'getTagIcon(row.tag)', 'class="tag-icon"',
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
  if (!legacy.includes('导出MD') || !legacy.includes('handleExportMD') || !plugin.includes('导出 MD') || !plugin.includes('handleExportCardsMarkdown')) {
    console.error('FunctionCards 本地 Markdown 导出未从 Legacy 迁入。');
    process.exitCode = 1;
  }
  const pfdSortIndex = primary.indexOf('title="排序设置"');
  const pfdStatsIndex = primary.indexOf('title="数据统计"');
  if (pfdSortIndex < 0 || pfdStatsIndex < 0 || pfdSortIndex > pfdStatsIndex) {
    console.error('FunctionCards Primary 的排序设置必须排在数据统计前。');
    process.exitCode = 1;
  } else if (!detail.includes('PfdFunctionEvaluationSection') || !evaluation.includes('pfdFetchFunctionEvaluations') || !evaluation.includes('采纳平均值')) {
    console.error('FunctionCards 共用详情 Drawer 没有接入功能评估的读取、创建与采纳入口。');
    process.exitCode = 1;
  }
  console.log('Function cards UI：Legacy 卡片、读取筛选、分页、详情 Drawer、Markdown 预览、本地 MD 导出和共用评估入口锚点保持；批量操作仍待独立能力。');
}
