// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { storage } from '/@/cool';
import { pfdFetchFunctionCatalog } from '../api/PfdFunctionCatalogApi';
import { pfdCreatePlan, pfdDeletePlan as pfdDeletePlanApi, pfdFetchPlanSchedule, pfdImportPlans, pfdSavePlanAutoArrange, pfdUpdatePlan } from '../api/PfdPlanScheduleApi';
import { pfdGetRecommendedPlanDuration } from '../domain/PfdPlanScheduleDates';
import { pfdMovePlanTimelineDateRange } from '../domain/PfdPlanScheduleTimeline';
import type { PfdPlanScheduleItem, PfdPlanScheduleMutationInput } from '../midway-types/PfdPlanScheduleTypes';
import { pfdFilterPlanSchedulePlans } from '../domain/PfdPlanScheduleFiltering';
import {
  pfdPreviewPlanScheduleAutoArrange,
  type PfdPlanScheduleAutoArrangePreviewItem,
} from '../domain/PfdPlanScheduleAutoArrangePreview';

export type PfdAnnualPlanFunctionOption = {
  id: number;
  label: string;
  targetYear: number;
  personMonths: number;
  developGroup: string;
};

/**
 * 年度计划的页面状态只恢复 Legacy 已有的视图和筛选语义。
 * 关联功能选项复用 function:read；计划正文只消费现有 plan:read。
 * 写动作一律经独立 plan capability；变更历史仍没有 Port，不能伪造结果。
 */
export function usePfdAnnualPlan() {
  const currentYear = ref(new Date().getFullYear());
  const status = ref('');
  const functionId = ref<number | undefined>();
  const viewMode = ref<'timeline' | 'list'>('timeline');
  const tableWidth = ref(1400);
  const functionOptions = ref<PfdAnnualPlanFunctionOption[]>([]);
  const functionOptionsLoading = ref(false);
  const functionOptionsError = ref('');
  const plans = ref<PfdPlanScheduleItem[]>([]);
  const scheduleLoading = ref(false);
  const scheduleError = ref('');
  const scheduleLoaded = ref(false);
  const autoArrangePreview = ref<PfdPlanScheduleAutoArrangePreviewItem<PfdPlanScheduleItem>[]>([]);
  const autoArrangePreviewError = ref('');
  const autoArrangeSaving = ref(false);
  const importDialogVisible = ref(false);
  const importBusy = ref(false);
  const importKeyword = ref('');
  const importTargetYear = ref<number>();
  const selectedImportFunctionIds = ref<number[]>([]);
  const planDialogVisible = ref(false);
  const planEditorBusy = ref(false);
  const timelineDragSaving = ref(false);
  const draggedTimelinePlan = ref<PfdPlanScheduleItem>();
  const timelineDragOffsetX = ref(0);
  const editingPlanId = ref<number>();
  const planForm = reactive<PfdPlanScheduleMutationInput>({
    name: '', startDate: `${new Date().getFullYear()}-01-01`, endDate: `${new Date().getFullYear()}-01-01`,
    status: '未开始', progress: 0,
  });
  const leftColumnWidth = ref(220);
  const yearOptions = computed(() => Array.from({ length: 8 }, (_, index) => new Date().getFullYear() - 2 + index));
  const months = Array.from({ length: 12 }, (_, index) => index + 1);
  const primarySections = reactive({ filters: true, view: true, stats: true, changes: true, history: true });
  const filteredPlans = computed(() => pfdFilterPlanSchedulePlans(
    plans.value,
    currentYear.value,
    { status: status.value, functionId: functionId.value },
  ));
  const canPlanSave = computed(() => {
    const permissions = storage.get('base.menuPerms');
    return Array.isArray(permissions) && permissions.some(item => String(item).replace(/:/g, '/').includes('phoenix-function-develop/plan/save'));
  });
  const canPlanCreate = computed(() => pfdHasPlanPermission('create'));
  const canPlanUpdate = computed(() => pfdHasPlanPermission('update'));
  const canPlanDelete = computed(() => pfdHasPlanPermission('delete'));
  const canPlanImport = computed(() => pfdHasPlanPermission('import'));
  const planDialogTitle = computed(() => editingPlanId.value ? '编辑计划' : '添加计划');
  const importableFunctions = computed(() => {
    const targetYear = importTargetYear.value ?? currentYear.value;
    const keyword = importKeyword.value.trim().toLowerCase();
    return functionOptions.value.filter(item => item.targetYear === targetYear
      && (!keyword || item.label.toLowerCase().includes(keyword)));
  });
  const importableSelectedCount = computed(() => selectedImportFunctionIds.value
    .filter(id => !plans.value.some(plan => plan.functionId === id && plan.targetYear === (importTargetYear.value ?? currentYear.value))).length);

  function pfdHasPlanPermission(action: string) {
    const permissions = storage.get('base.menuPerms');
    return Array.isArray(permissions) && permissions.some(item => String(item).replace(/:/g, '/').includes(`phoenix-function-develop/plan/${action}`));
  }

  async function loadFunctionOptions() {
    functionOptionsLoading.value = true;
    functionOptionsError.value = '';
    try {
      const catalog = await pfdFetchFunctionCatalog();
      functionOptions.value = catalog.functions
        .filter(item => typeof item.id === 'number' && !item.deletedAt)
        .map(item => ({
          id: item.id as number,
          label: item.function,
          targetYear: item.targetYear,
          personMonths: Number(item.personMonths || 0),
          developGroup: item.developGroup || '',
        }));
    } catch (error) {
      functionOptions.value = [];
      functionOptionsError.value = error instanceof Error ? error.message : '无法读取关联功能选项';
    } finally {
      functionOptionsLoading.value = false;
    }
  }

  async function loadSchedule() {
    scheduleLoading.value = true;
    scheduleError.value = '';
    try {
      const schedule = await pfdFetchPlanSchedule();
      plans.value = schedule.plans;
      leftColumnWidth.value = schedule.leftColumnWidth || 220;
      if (!scheduleLoaded.value) {
        currentYear.value = schedule.currentYear || currentYear.value;
        tableWidth.value = schedule.tableWidth || tableWidth.value;
        viewMode.value = schedule.viewMode;
      }
      scheduleLoaded.value = true;
    } catch (error) {
      plans.value = [];
      scheduleError.value = error instanceof Error ? error.message : '无法读取年度计划';
    } finally {
      scheduleLoading.value = false;
    }
  }

  async function createAutoArrangePreview() {
    autoArrangePreviewError.value = '';
    try {
      const catalog = await pfdFetchFunctionCatalog();
      const next = pfdPreviewPlanScheduleAutoArrange(
        plans.value,
        catalog.functions,
        currentYear.value,
      );
      autoArrangePreview.value = next;
      if (!next.length) autoArrangePreviewError.value = '当前年份没有可自动排列的计划。';
    } catch (error) {
      autoArrangePreview.value = [];
      autoArrangePreviewError.value = error instanceof Error ? error.message : '无法生成自动排列预览';
    }
  }
  function clearAutoArrangePreview() {
    autoArrangePreview.value = [];
    autoArrangePreviewError.value = '';
  }

  async function saveAutoArrangePreview() {
    const updates = autoArrangePreview.value
      .filter(item => item.changes.length > 0)
      .map(item => ({ id: item.plan.id, name: item.name || item.plan.name || `计划 ${item.plan.id}`, startDate: item.startDate, endDate: item.endDate }));
    if (!updates.length) {
      ElMessage.info('自动排列草稿没有需要保存的变更');
      return;
    }
    autoArrangeSaving.value = true;
    try {
      const result = await pfdSavePlanAutoArrange(updates);
      const byId = new Map(updates.map(item => [item.id, item]));
      plans.value = plans.value.map(plan => {
        const update = byId.get(plan.id);
        return update ? { ...plan, name: update.name, startDate: update.startDate, endDate: update.endDate } : plan;
      });
      clearAutoArrangePreview();
      ElMessage.success(`已保存 ${result.count} 条自动排列计划`);
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '自动排列保存失败');
    } finally {
      autoArrangeSaving.value = false;
    }
  }

  function openCreatePlan() {
    editingPlanId.value = undefined;
    Object.assign(planForm, {
      name: '', startDate: `${currentYear.value}-01-01`, endDate: `${currentYear.value}-01-01`,
      functionId: undefined, functionName: undefined, targetYear: currentYear.value, developGroup: undefined,
      status: '未开始', progress: 0, remark: undefined, color: undefined,
    });
    planDialogVisible.value = true;
  }

  function openEditPlan(plan: PfdPlanScheduleItem) {
    editingPlanId.value = plan.id;
    Object.assign(planForm, {
      name: plan.name || plan.functionName || `计划 ${plan.id}`,
      startDate: plan.startDate,
      endDate: plan.endDate,
      functionId: plan.functionId,
      functionName: plan.functionName,
      targetYear: plan.targetYear,
      developGroup: plan.developGroup,
      status: plan.status || '未开始',
      progress: plan.progress ?? 0,
      remark: plan.remark,
      color: plan.color,
    });
    planDialogVisible.value = true;
  }

  async function submitPlan() {
    planEditorBusy.value = true;
    try {
      const payload = { ...planForm };
      const saved = editingPlanId.value
        ? await pfdUpdatePlan(editingPlanId.value, payload)
        : await pfdCreatePlan(payload);
      const index = plans.value.findIndex(plan => plan.id === saved.id);
      if (index >= 0) plans.value.splice(index, 1, saved);
      else plans.value.push(saved);
      planDialogVisible.value = false;
      ElMessage.success(editingPlanId.value ? '计划已更新' : '计划已添加');
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '计划保存失败');
    } finally {
      planEditorBusy.value = false;
    }
  }

  async function removePlan(plan: PfdPlanScheduleItem) {
    try {
      await ElMessageBox.confirm(`确定删除“${plan.name || plan.functionName || `计划 ${plan.id}`}”吗？`, '删除计划', { type: 'warning' });
    } catch {
      return;
    }
    planEditorBusy.value = true;
    try {
      await pfdDeletePlanApi(plan.id);
      plans.value = plans.value.filter(item => item.id !== plan.id);
      autoArrangePreview.value = autoArrangePreview.value.filter(item => item.plan.id !== plan.id);
      ElMessage.success('计划已删除');
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '计划删除失败');
    } finally {
      planEditorBusy.value = false;
    }
  }

  function handleTimelineDragStart(event: DragEvent, plan: PfdPlanScheduleItem) {
    if (!canPlanUpdate.value || timelineDragSaving.value) return;
    const pfdBar = event.currentTarget;
    if (!(pfdBar instanceof HTMLElement)) return;
    draggedTimelinePlan.value = plan;
    timelineDragOffsetX.value = Math.max(0, event.clientX - pfdBar.getBoundingClientRect().left);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  function handleTimelineDragEnd() {
    draggedTimelinePlan.value = undefined;
  }

  async function handleTimelineDrop(event: DragEvent) {
    const pfdPlan = draggedTimelinePlan.value;
    const pfdTrack = event.currentTarget;
    draggedTimelinePlan.value = undefined;
    if (!pfdPlan || !canPlanUpdate.value || timelineDragSaving.value || !(pfdTrack instanceof HTMLElement)) return;
    const pfdRect = pfdTrack.getBoundingClientRect();
    if (!pfdRect.width) return;
    const pfdDates = pfdMovePlanTimelineDateRange(
      pfdPlan,
      currentYear.value,
      Math.max(0, Math.min(pfdRect.width, event.clientX - pfdRect.left - timelineDragOffsetX.value)),
      pfdRect.width,
    );
    if (pfdDates.startDate === pfdPlan.startDate && pfdDates.endDate === pfdPlan.endDate) return;
    timelineDragSaving.value = true;
    try {
      const pfdSaved = await pfdUpdatePlan(pfdPlan.id, {
        name: pfdPlan.name || pfdPlan.functionName || `计划 ${pfdPlan.id}`,
        startDate: pfdDates.startDate,
        endDate: pfdDates.endDate,
        functionId: pfdPlan.functionId,
        functionName: pfdPlan.functionName,
        targetYear: pfdPlan.targetYear,
        developGroup: pfdPlan.developGroup,
        status: pfdPlan.status,
        progress: pfdPlan.progress,
        remark: pfdPlan.remark,
        color: pfdPlan.color,
      });
      const pfdIndex = plans.value.findIndex(item => item.id === pfdSaved.id);
      if (pfdIndex >= 0) plans.value.splice(pfdIndex, 1, pfdSaved);
      ElMessage.success('计划日期已调整');
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '计划日期调整失败');
    } finally {
      timelineDragSaving.value = false;
    }
  }

  function openPlanImport() {
    importTargetYear.value = currentYear.value;
    importKeyword.value = '';
    selectedImportFunctionIds.value = [];
    importDialogVisible.value = true;
  }

  function pfdSetSelectedImportFunctions(rows: readonly PfdAnnualPlanFunctionOption[]) {
    selectedImportFunctionIds.value = rows.map(item => item.id);
  }

  function pfdPlanAlreadyExists(functionId: number) {
    return plans.value.some(plan => plan.functionId === functionId && plan.targetYear === (importTargetYear.value ?? currentYear.value));
  }

  async function submitPlanImport() {
    const targetYear = importTargetYear.value ?? currentYear.value;
    const functionIds = selectedImportFunctionIds.value.filter(id => !pfdPlanAlreadyExists(id));
    if (!functionIds.length) {
      ElMessage.warning('没有可导入的功能：所选功能都已有同年度计划');
      return;
    }
    importBusy.value = true;
    try {
      const result = await pfdImportPlans(targetYear, functionIds);
      plans.value.push(...result.plans);
      selectedImportFunctionIds.value = [];
      importDialogVisible.value = false;
      const skipped = result.skippedFunctionIds.length ? `；跳过 ${result.skippedFunctionIds.length} 条已有计划` : '';
      ElMessage.success(`已导入 ${result.imported} 条计划${skipped}`);
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '导入计划失败');
    } finally {
      importBusy.value = false;
    }
  }

  onMounted(() => {
    void loadFunctionOptions();
    void loadSchedule();
  });

  return {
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
  };
}
