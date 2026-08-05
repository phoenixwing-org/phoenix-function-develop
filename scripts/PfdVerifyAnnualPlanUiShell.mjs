import { readFile } from 'node:fs/promises';

const pfdLegacy = new URL('../frontend/src/views/PlanSchedule.vue', import.meta.url);
const pfdPlugin = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdAnnualPlanMigration.vue', import.meta.url);
const pfdPrimary = new URL('../packages/admin-plugin/vue/phoenix-function-develop/components/PfdAnnualPlanPrimary.vue', import.meta.url);
const pfdController = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdAnnualPlanController.ts', import.meta.url);
const [legacy, plugin, primary, controller] = await Promise.all([readFile(pfdLegacy, 'utf8'), readFile(pfdPlugin, 'utf8'), readFile(pfdPrimary, 'utf8'), readFile(pfdController, 'utf8')]);
const pfdAnchors = ['计划名称', '时间轴', '列表', '计划状态', '表格宽度(px)', '导入计划', '自动排列', '添加计划', '开始时间', '结束时间', '关联功能', '总计划数', '暂无计划', '历史变更记录', '刷新历史记录'];
const pfdPluginSurface = `${plugin}\n${primary}`;
const pfdMissing = pfdAnchors.filter(anchor => !legacy.includes(anchor) || !pfdPluginSurface.includes(anchor));
if (legacy.includes('变更日志') && !pfdPluginSurface.includes('待保存变更')) pfdMissing.push('待保存变更');
if (!controller.includes('pfdFetchPlanSchedule')) pfdMissing.push('plan:read 读取端口');
if (!plugin.includes('自动排列预览') || !primary.includes('自动排列预览') || !controller.includes('pfdPreviewPlanScheduleAutoArrange')) pfdMissing.push('只读自动排列草稿');
if (!legacy.includes('@dragstart') || !plugin.includes('@dragstart="handleTimelineDragStart($event, plan)"') || !controller.includes('handleTimelineDrop') || !controller.includes('pfdMovePlanTimelineDateRange')) pfdMissing.push('时间轴拖动日期调整');
if (!legacy.includes('resize-handle') || !primary.includes('计划名称列宽') || !primary.includes('v-model="leftColumnWidth"') || !primary.includes(':min="150"') || !primary.includes(':max="500"')) pfdMissing.push('计划名称列宽调整');
if (pfdMissing.length) {
  console.error(`AnnualPlan 页面壳锚点缺失：${pfdMissing.join(', ')}`);
  process.exitCode = 1;
} else if (!plugin.includes('<PnwPageLayout title="年度计划">') || plugin.includes('PfdMigrationPlaceholder')) {
  console.error('AnnualPlan 未由真实 Wing 页面壳承载，或仍保留迁移占位页。');
  process.exitCode = 1;
} else {
  if (!primary.includes('新增、编辑、删除、功能导入和自动排列保存分别由对应 capability 保护') || !primary.includes('等待 Host 审计适配器；不复制 Legacy action / 用户表')) {
    console.error('AnnualPlan Primary 未准确区分已接通操作与 Host 审计尾项。');
    process.exitCode = 1;
  } else {
    console.log('AnnualPlan 页面壳：Legacy 年份工具栏、表格宽度、时间轴三旬刻度、计划统计、列表与自动排列草稿已恢复；计划读写、功能导入与自动排列已接通，历史记录等待 Host 审计适配器。');
  }
}
