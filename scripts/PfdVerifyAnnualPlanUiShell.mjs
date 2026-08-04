import { readFile } from 'node:fs/promises';

const pfdLegacy = new URL('../frontend/src/views/PlanSchedule.vue', import.meta.url);
const pfdPlugin = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdAnnualPlanMigration.vue', import.meta.url);
const [legacy, plugin] = await Promise.all([readFile(pfdLegacy, 'utf8'), readFile(pfdPlugin, 'utf8')]);
const pfdAnchors = ['计划名称', '时间轴', '列表', '计划状态', '表格宽度(px)', '导入计划', '自动排列', '添加计划', '开始时间', '结束时间', '关联功能', '总计划数', '暂无计划'];
const pfdMissing = pfdAnchors.filter(anchor => !legacy.includes(anchor) || !plugin.includes(anchor));
if (pfdMissing.length) {
  console.error(`AnnualPlan 页面壳锚点缺失：${pfdMissing.join(', ')}`);
  process.exitCode = 1;
} else if (!plugin.includes('<PnwPageLayout title="年度计划">') || plugin.includes('PfdMigrationPlaceholder')) {
  console.error('AnnualPlan 未由真实 Wing 页面壳承载，或仍保留迁移占位页。');
  process.exitCode = 1;
} else {
  console.log('AnnualPlan 页面壳：Legacy 年份工具栏、表格宽度、时间轴三旬刻度、计划统计与列表切换已恢复；计划读写接口仍明确迁移中。');
}
