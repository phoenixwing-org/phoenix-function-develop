<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue';
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';
import type { PfdAnnualPlanFunctionOption } from '../views/PfdAnnualPlanController';
import type { PfdPlanScheduleItem } from '../midway-types/PfdPlanScheduleTypes';
import type { PfdPlanScheduleAutoArrangePreviewItem } from '../domain/PfdPlanScheduleAutoArrangePreview';

type PfdAnnualPlanPrimaryModel = {
  sections: { filters: boolean; view: boolean; stats: boolean; changes: boolean; history: boolean };
  currentYear: Ref<number>;
  status: Ref<string>;
  functionId: Ref<number | undefined>;
  viewMode: Ref<'timeline' | 'list'>;
  tableWidth: Ref<number>;
  leftColumnWidth: Ref<number>;
  yearOptions: ComputedRef<number[]>;
  functionOptions: Ref<PfdAnnualPlanFunctionOption[]>;
  functionOptionsLoading: Ref<boolean>;
  functionOptionsError: Ref<string>;
  loadFunctionOptions: () => Promise<void>;
  plans: Ref<PfdPlanScheduleItem[]>;
  filteredPlans: ComputedRef<PfdPlanScheduleItem[]>;
  scheduleLoading: Ref<boolean>;
  scheduleError: Ref<string>;
  loadSchedule: () => Promise<void>;
  autoArrangePreview: Ref<PfdPlanScheduleAutoArrangePreviewItem<PfdPlanScheduleItem>[]>;
  autoArrangePreviewError: Ref<string>;
  autoArrangeSaving: Ref<boolean>;
  canPlanSave: ComputedRef<boolean>;
  createAutoArrangePreview: () => Promise<void>;
  clearAutoArrangePreview: () => void;
  saveAutoArrangePreview: () => Promise<void>;
};
const props = defineProps<{ model: PfdAnnualPlanPrimaryModel }>();
const {
  sections,
  currentYear,
  status,
  functionId,
  viewMode,
  tableWidth,
  leftColumnWidth,
  yearOptions,
  functionOptions,
  functionOptionsLoading,
  functionOptionsError,
  loadFunctionOptions,
  plans,
  filteredPlans,
  scheduleLoading,
  scheduleError,
  loadSchedule,
  autoArrangePreview,
  autoArrangePreviewError,
  autoArrangeSaving,
  canPlanSave,
  createAutoArrangePreview,
  clearAutoArrangePreview,
  saveAutoArrangePreview,
} = props.model;
</script>

<template>
  <PnwPrimaryPanel title="年度计划 Primary" aria-label="年度计划筛选和统计" body-scroll>
    <PnwPrimarySection v-model:expanded="sections.filters" title="筛选条件"><div class="pfd-plan-primary__fields"><el-select v-model="currentYear" placeholder="目标年份"><el-option v-for="year in yearOptions" :key="year" :label="`${year}年`" :value="year" /></el-select><el-select v-model="status" clearable placeholder="计划状态"><el-option label="未开始" value="未开始" /><el-option label="进行中" value="进行中" /><el-option label="已完成" value="已完成" /><el-option label="已取消" value="已取消" /></el-select><el-select v-model="functionId" :loading="functionOptionsLoading" clearable filterable placeholder="关联功能"><el-option v-for="option in functionOptions" :key="option.id" :label="option.label" :value="option.id" /></el-select><el-button :loading="functionOptionsLoading" plain @click="loadFunctionOptions">刷新关联功能</el-button><el-alert v-if="functionOptionsError" :title="functionOptionsError" type="warning" :closable="false" /><el-alert v-else-if="functionId" title="已选择关联功能；当前只读计划已按此条件筛选。" type="info" :closable="false" /></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.view" title="显示设置"><div class="pfd-plan-primary__fields"><el-radio-group v-model="viewMode"><el-radio-button value="timeline">时间轴</el-radio-button><el-radio-button value="list">列表</el-radio-button></el-radio-group><template v-if="viewMode === 'timeline'"><span>时间轴宽度</span><el-input-number v-model="tableWidth" :min="800" :max="5000" :step="50" controls-position="right" /><span>计划名称列宽</span><el-input-number v-model="leftColumnWidth" :min="150" :max="500" :step="10" controls-position="right" /><p class="pfd-plan-primary__muted">列宽仅调整当前页面显示；保存计划接口接通后再决定是否持久化。</p></template></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.stats" title="数据统计"><div class="pfd-plan-primary__fields"><p class="pfd-plan-primary__muted">总计划数：{{ plans.length }}；当前显示：{{ filteredPlans.length }}。</p><el-button :loading="scheduleLoading" @click="loadSchedule">刷新计划</el-button><el-alert v-if="scheduleError" :title="scheduleError" type="warning" :closable="false" /><p class="pfd-plan-primary__muted">已接通 `plan:read`；新增、编辑、删除、功能导入和自动排列保存分别由对应 capability 保护。</p></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.changes" title="待保存变更"><div class="pfd-plan-primary__fields"><el-button type="warning" :loading="scheduleLoading" :disabled="!plans.length" @click="createAutoArrangePreview">自动排列预览</el-button><el-alert v-if="autoArrangePreviewError" :title="autoArrangePreviewError" type="warning" :closable="false" /><el-alert v-else-if="!autoArrangePreview.length" title="暂无待保存变更" type="info" :closable="false" description="可先生成自动排列预览；它只计算草稿，不会修改计划或写入数据库。" /><template v-else><el-alert :title="`已生成 ${autoArrangePreview.length} 条自动排列草稿`" type="info" :closable="false" description="保存只提交名称和起止日期补丁，不会以全量快照删除其他计划。" /><el-table :data="autoArrangePreview" size="small" max-height="260"><el-table-column label="计划" min-width="130"><template #default="{ row }">{{ row.name || row.plan.name || `计划 ${row.plan.id}` }}</template></el-table-column><el-table-column prop="startDate" label="开始" width="112" /><el-table-column prop="endDate" label="结束" width="112" /><el-table-column label="变更" width="90"><template #default="{ row }">{{ row.changes.length }}</template></el-table-column></el-table><el-button :disabled="autoArrangeSaving" @click="clearAutoArrangePreview">清除草稿</el-button><el-button type="primary" :loading="autoArrangeSaving" :disabled="!canPlanSave || !autoArrangePreview.some(item => item.changes.length)" @click="saveAutoArrangePreview">保存自动排列</el-button><el-alert v-if="!canPlanSave" type="info" :closable="false" title="需要 plan:save 权限才能保存自动排列草稿" /></template><el-button type="danger" disabled>放弃变更（迁移中）</el-button></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.history" title="历史变更记录"><div class="pfd-plan-primary__fields"><el-empty description="等待 Host 审计适配器；不复制 Legacy action / 用户表" :image-size="72" /><el-button disabled>刷新历史记录（等待 Host 审计）</el-button></div></PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-plan-primary__fields { display: grid; gap: 10px; padding: 8px; }.pfd-plan-primary__fields span,.pfd-plan-primary__muted { color: var(--el-text-color-secondary); font-size: 13px; }.pfd-plan-primary__muted { margin: 0; padding: 8px; line-height: 1.7; }
</style>
