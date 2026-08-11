<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <PnwPageLayout title="年度计划">
    <template #actions>
      <div class="pfd-plan-year-selector">
        <el-button @click="currentYear--" title="上一年">‹</el-button>
        <el-select v-model="currentYear" class="pfd-plan-year"><el-option v-for="year in yearOptions" :key="year" :label="`${year}年`" :value="year" /></el-select>
        <el-button @click="currentYear++" title="下一年">›</el-button>
      </div>
      <el-select v-model="status" placeholder="计划状态" clearable class="pfd-plan-status"><el-option label="未开始" value="未开始" /><el-option label="进行中" value="进行中" /><el-option label="已完成" value="已完成" /><el-option label="已取消" value="已取消" /></el-select>
      <template v-if="viewMode === 'timeline'">
        <span class="pfd-plan-width-label">表格宽度(px)</span>
        <el-input-number v-model="tableWidth" :min="800" :max="5000" :step="50" controls-position="right" class="pfd-plan-width" aria-label="表格宽度(px)" />
      </template>
      <el-button-group><el-button :type="viewMode === 'timeline' ? 'primary' : 'default'" @click="viewMode = 'timeline'">时间轴</el-button><el-button :type="viewMode === 'list' ? 'primary' : 'default'" @click="viewMode = 'list'">列表</el-button></el-button-group>
      <el-tooltip content="从同目标年份的功能资料批量生成计划；已有同年度计划会跳过"><el-button :disabled="!canPlanImport" @click="openPlanImport">导入计划</el-button></el-tooltip>
      <el-tooltip content="先生成草稿；保存按钮仅提交计划名称和起止日期补丁"><el-button :disabled="!plans.length" @click="createAutoArrangePreview">自动排列预览</el-button></el-tooltip>
      <el-tooltip content="需要 plan:create 权限"><el-button type="primary" :disabled="!canPlanCreate" @click="openCreatePlan">添加计划</el-button></el-tooltip>
    </template>

    <main v-loading="scheduleLoading" class="pfd-plan" :aria-label="`${currentYear}年度计划`">
      <el-alert v-if="scheduleError" class="pfd-plan-error" :title="scheduleError" type="warning" :closable="false" />
      <section v-if="viewMode === 'timeline'" class="pfd-plan-timeline">
        <table class="pfd-plan-table" :style="{ width: `${tableWidth}px` }"><thead><tr><th class="pfd-plan-name-header" :style="{ width: `${leftColumnWidth}px` }">计划名称</th><th><div class="pfd-plan-months"><div v-for="month in months" :key="month" class="pfd-plan-month"><span>{{ month }}月</span><div class="pfd-plan-periods"><i v-for="period in 3" :key="period" :aria-label="`${month}月第${period}旬`" /></div></div></div></th></tr></thead><tbody><tr v-for="plan in filteredPlans" :key="plan.id"><td class="pfd-plan-name" :style="{ width: `${leftColumnWidth}px` }"><strong>{{ plan.name || plan.functionName || `计划 ${plan.id}` }}</strong><small>{{ plan.status }} · {{ plan.functionName || '未关联功能' }}</small></td><td><div class="pfd-plan-track" :class="{ 'is-drop-target': canPlanUpdate && !timelineDragSaving }" @dragover.prevent @drop="handleTimelineDrop"><div class="pfd-plan-bar" :class="{ 'is-draggable': canPlanUpdate && !timelineDragSaving }" :style="planTimelineStyle(plan)" :title="`${plan.startDate} 至 ${plan.endDate}${canPlanUpdate ? '；可拖动调整日期' : ''}`" :draggable="canPlanUpdate && !timelineDragSaving" @dragstart="handleTimelineDragStart($event, plan)" @dragend="handleTimelineDragEnd" @dblclick="canPlanUpdate && openEditPlan(plan)">{{ plan.name || plan.functionName }}</div></div></td></tr><tr v-if="!filteredPlans.length"><td colspan="2"><el-empty :description="scheduleError ? '计划读取失败' : '暂无计划：没有符合条件的记录'" /></td></tr></tbody></table>
      </section>
      <section v-else class="pfd-plan-list"><el-table :data="filteredPlans" empty-text="暂无计划：没有符合条件的记录"><el-table-column prop="name" label="计划名称" min-width="220" /><el-table-column prop="startDate" label="开始时间" width="130" /><el-table-column prop="endDate" label="结束时间" width="130" /><el-table-column prop="status" label="状态" width="110" /><el-table-column prop="functionName" label="关联功能" min-width="160" /><el-table-column prop="remark" label="备注" min-width="200" /><el-table-column label="操作" width="118"><template #default="{ row }"><el-button link :disabled="!canPlanUpdate" @click="openEditPlan(row)">编辑</el-button><el-button link type="danger" :disabled="!canPlanDelete" @click="removePlan(row)">删除</el-button></template></el-table-column></el-table></section>
      <footer class="pfd-plan-status"><el-tag size="small" type="info">当前读取 `plan:read`；已接通新增、编辑、删除、功能导入、时间轴拖动与自动排列保存，历史仍在迁移</el-tag><span>当前：{{ currentYear }}年{{ status ? ` · ${status}` : '' }}</span><span>总计划数：{{ plans.length }} · 当前显示：{{ filteredPlans.length }}</span></footer>
    </main>
  </PnwPageLayout>

  <el-dialog v-model="planDialogVisible" :title="planDialogTitle" width="min(620px, calc(100vw - 32px))" :close-on-click-modal="false">
    <el-form label-position="top" class="pfd-plan-dialog-form">
      <div class="pfd-plan-dialog-grid">
        <el-form-item label="计划名称" required><el-input v-model="planForm.name" /></el-form-item>
        <el-form-item label="状态"><el-select v-model="planForm.status"><el-option label="未开始" value="未开始" /><el-option label="进行中" value="进行中" /><el-option label="已完成" value="已完成" /><el-option label="已取消" value="已取消" /></el-select></el-form-item>
        <el-form-item label="开始日期" required><el-date-picker v-model="planForm.startDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
        <el-form-item label="结束日期" required><el-date-picker v-model="planForm.endDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
        <el-form-item label="关联功能 ID"><el-input-number v-model="planForm.functionId" :min="1" controls-position="right" style="width: 100%" /></el-form-item>
        <el-form-item label="关联功能名称"><el-input v-model="planForm.functionName" /></el-form-item>
        <el-form-item label="目标年份"><el-input-number v-model="planForm.targetYear" :min="2000" :max="2100" controls-position="right" style="width: 100%" /></el-form-item>
        <el-form-item label="开发分组"><el-input v-model="planForm.developGroup" /></el-form-item>
        <el-form-item label="进度(%)"><el-input-number v-model="planForm.progress" :min="0" :max="100" controls-position="right" style="width: 100%" /></el-form-item>
        <el-form-item label="颜色"><el-color-picker v-model="planForm.color" /></el-form-item>
      </div>
      <el-form-item label="备注"><el-input v-model="planForm.remark" type="textarea" :rows="3" /></el-form-item>
    </el-form>
    <template #footer><el-button :disabled="planEditorBusy" @click="planDialogVisible = false">取消</el-button><el-button type="primary" :loading="planEditorBusy" @click="submitPlan">保存</el-button></template>
  </el-dialog>

  <el-dialog v-model="importDialogVisible" title="导入计划" width="min(820px, calc(100vw - 32px))" :close-on-click-modal="false">
    <el-alert type="info" :closable="false" title="从功能资料生成计划">
      <template #default>仅显示目标年份一致的功能；1 人月推荐 1 个月计划时长。已有同年度计划会被服务端跳过，导入不会覆盖或删除现有计划。</template>
    </el-alert>
    <div class="pfd-plan-import-filters">
      <el-select v-model="importTargetYear" aria-label="导入目标年份"><el-option v-for="year in yearOptions" :key="year" :label="`${year}年`" :value="year" /></el-select>
      <el-input v-model="importKeyword" clearable placeholder="搜索功能名称" aria-label="搜索功能名称" />
    </div>
    <el-table :data="importableFunctions" max-height="380" class="pfd-plan-import-table" @selection-change="pfdSetSelectedImportFunctions">
      <el-table-column type="selection" width="52" :selectable="canSelectImportFunction" />
      <el-table-column prop="id" label="ID" width="72" />
      <el-table-column prop="label" label="功能名称" min-width="200" />
      <el-table-column prop="personMonths" label="人月" width="88" />
      <el-table-column label="推荐时长" width="108"><template #default="{ row }">{{ pfdGetRecommendedPlanDuration(row.personMonths) }}</template></el-table-column>
      <el-table-column label="已有计划" width="100"><template #default="{ row }"><el-tag v-if="plans.some(plan => plan.functionId === row.id && plan.targetYear === importTargetYear)" type="warning" size="small">已有计划</el-tag><span v-else>-</span></template></el-table-column>
    </el-table>
    <p class="pfd-plan-import-summary">已选择：{{ selectedImportFunctionIds.length }}；可导入：{{ importableSelectedCount }}；当前列表：{{ importableFunctions.length }}。</p>
    <template #footer><el-button :disabled="importBusy" @click="importDialogVisible = false">取消</el-button><el-button type="primary" :loading="importBusy" :disabled="!importableSelectedCount" @click="submitPlanImport">导入选中功能</el-button></template>
  </el-dialog>
</template>

<script setup lang="ts">
import { PnwPageLayout } from 'phoenix-wing';
import PfdAnnualPlanPrimary from '../components/PfdAnnualPlanPrimary.vue';
import { pfdBuildPlanTimelineBarStyle } from '../domain/PfdPlanScheduleTimeline';
import type { PfdPlanScheduleItem } from '../midway-types/PfdPlanScheduleTypes';
import { usePfdPagePrimaryContribution } from '../shell/PfdPrimaryContributions';
import { usePfdAnnualPlan, type PfdAnnualPlanFunctionOption } from './PfdAnnualPlanController';

const {
  currentYear,
  status,
  functionId,
  viewMode,
  tableWidth,
  functionOptions,
  functionOptionsLoading,
  functionOptionsError,
  plans,
  filteredPlans,
  scheduleLoading,
  scheduleError,
  autoArrangePreview,
  autoArrangePreviewError,
  autoArrangeSaving,
  canPlanSave,
  canPlanCreate,
  canPlanUpdate,
  canPlanDelete,
  canPlanImport,
  planDialogVisible,
  planDialogTitle,
  planEditorBusy,
  timelineDragSaving,
  planForm,
  leftColumnWidth,
  yearOptions,
  months,
  primarySections,
  loadFunctionOptions,
  loadSchedule,
  createAutoArrangePreview,
  clearAutoArrangePreview,
  saveAutoArrangePreview,
  openCreatePlan,
  openEditPlan,
  submitPlan,
  removePlan,
  handleTimelineDragStart,
  handleTimelineDragEnd,
  handleTimelineDrop,
  importDialogVisible,
  importBusy,
  importKeyword,
  importTargetYear,
  selectedImportFunctionIds,
  importableFunctions,
  importableSelectedCount,
  pfdGetRecommendedPlanDuration,
  pfdSetSelectedImportFunctions,
  openPlanImport,
  submitPlanImport,
} = usePfdAnnualPlan();

function planTimelineStyle(plan: PfdPlanScheduleItem) {
  return pfdBuildPlanTimelineBarStyle(plan, () => currentYear.value).style;
}

function canSelectImportFunction(row: PfdAnnualPlanFunctionOption) {
  return !plans.value.some(plan => plan.functionId === row.id && plan.targetYear === importTargetYear.value);
}

usePfdPagePrimaryContribution('/function-develop/annual-plan', {
  component: PfdAnnualPlanPrimary,
  props: {
    model: {
      sections: primarySections,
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
    },
  },
});
</script>

<style scoped>
.pfd-plan { height: 100%; overflow: auto; }.pfd-plan-error { margin-bottom: 12px; }.pfd-plan-year-selector { display: inline-flex; align-items: center; gap: 4px; }.pfd-plan-year,.pfd-plan-status,.pfd-plan-width { width: 120px; }.pfd-plan-width-label { color: var(--el-text-color-secondary); font-size: 13px; white-space: nowrap; }
.pfd-plan-timeline { min-width: 760px; border: 1px solid var(--el-border-color); }.pfd-plan-table { min-width: 100%; border-collapse: collapse; }.pfd-plan-table th,.pfd-plan-table td { border: 1px solid var(--el-border-color); }.pfd-plan-name-header,.pfd-plan-name { width: 220px; padding: 14px; text-align: left; background: var(--el-fill-color-light); }.pfd-plan-name { display: grid; gap: 4px; background: var(--el-bg-color); }.pfd-plan-name small { color: var(--el-text-color-secondary); }.pfd-plan-months { display: grid; grid-template-columns: repeat(12, 1fr); }.pfd-plan-month { min-height: 54px; padding: 8px; border-right: 1px solid var(--el-border-color); color: var(--el-text-color-regular); text-align: center; }.pfd-plan-month:last-child { border-right: 0; }.pfd-plan-periods { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 8px; }.pfd-plan-periods i { height: 18px; border-right: 1px dashed var(--el-border-color); }.pfd-plan-periods i:last-child { border-right: 0; }.pfd-plan-track { position: relative; min-height: 58px; transition: background-color .15s ease; }.pfd-plan-track.is-drop-target:hover { background: var(--el-fill-color-light); }.pfd-plan-bar { position: absolute; top: 17px; box-sizing: border-box; min-width: 2.78%; padding: 4px 8px; overflow: hidden; border-radius: 3px; color: var(--el-color-white); text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }.pfd-plan-bar.is-draggable { cursor: grab; }.pfd-plan-bar.is-draggable:active { cursor: grabbing; }
.pfd-plan-list { min-width: 680px; }.pfd-plan-status { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-top: 12px; color: var(--el-text-color-secondary); }.pfd-plan-dialog-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 14px; }.pfd-plan-import-filters { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 12px; margin-top: 14px; }.pfd-plan-import-table { margin-top: 14px; }.pfd-plan-import-summary { margin: 12px 0 0; color: var(--el-text-color-secondary); font-size: 13px; }
@media (max-width: 720px) { .pfd-plan { overflow-x: auto; }.pfd-plan-year-selector,.pfd-plan-year,.pfd-plan-status { width: 100%; }.pfd-plan-dialog-grid { grid-template-columns: 1fr; } }
</style>
