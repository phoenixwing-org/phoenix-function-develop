// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { storage } from '/@/cool';
import { pfdFetchFunctionCatalog, pfdUpdateFunction, type PfdFunctionCatalogItem } from '../api/PfdFunctionCatalogApi';
import { pfdAdoptFunctionEvaluation, pfdCreateFunctionEvaluation } from '../api/PfdFunctionEvaluationApi';
import { pfdFetchFunctionConfig } from '../api/PfdFunctionConfigApi';
import { usePfdBusinessDictionary } from '../adapters/PfdBusinessDictionary';
import { pfdTagIconFromDictionaryTags } from '../domain/PfdBusinessDictionaryCatalog';
import {
  pfdBuildPanoramaCellDataMap,
  pfdBuildPanoramaGroupValues,
  pfdFormatPanoramaAxisValue,
  pfdGetPanoramaCellData,
  pfdGetPanoramaGroupLabel,
  pfdGetPanoramaYearKey,
  pfdHasPanoramaOutsourceCost,
  pfdIsPanoramaYearVisible,
  type PfdPanoramaGridOptions,
  type PfdPanoramaYearRule,
} from '../domain/PfdPanoramaGridModel';
import { pfdPlanPanoramaDrop, type PfdPanoramaGroupBy } from '../domain/PfdPanoramaDropPlanning';
import type { PfdFunctionConfigSnapshot } from '../midway-types/PfdFunctionConfigTypes';

const PFD_GROUP_OPTIONS: Array<{ value: PfdPanoramaGroupBy; label: string }> = [
  { value: 'targetYear', label: '按目标年份' }, { value: 'clientGroup', label: '按自定义分组' },
  { value: 'competitor', label: '按对标软件' }, { value: 'tag', label: '按标签' },
  { value: 'developGroup', label: '按开发分组' }, { value: 'personMonths', label: '按人月' },
];
type PfdPanoramaYearColor = PfdPanoramaYearRule & { readonly label: string; readonly color: string };

/** 配置 read port 接通前的 Legacy 默认展示值；不是已保存的 Host 配置。 */
const PFD_YEAR_COLOR_CONFIG: readonly PfdPanoramaYearColor[] = [
  { year: 'before', label: '<=2024年', color: '#909399' },
  { year: 2025, label: '2025年', color: '#409EFF' },
  { year: 2026, label: '2026年', color: '#67C23A' },
  { year: 2027, label: '2027年', color: '#E6A23C' },
  { year: 2028, label: '2028年', color: '#F56C6C' },
  { year: 2029, label: '2029年', color: '#626AEE' },
  { year: 'after', label: '2030年及以后', color: '#9C27B0' },
];

function pfdMapPanoramaYearColors(colors: readonly PfdFunctionConfigSnapshot['yearColors'][number][]): PfdPanoramaYearColor[] {
  return colors.map(item => ({ year: item.year, label: item.label, color: item.color }));
}

function pfdCreateVisibleYears(colors: readonly PfdPanoramaYearColor[], current: Readonly<Record<string, boolean>>): Record<string, boolean> {
  return Object.fromEntries(colors.map(config => {
    const key = pfdGetPanoramaYearKey(config.year);
    return [key, key in current ? current[key] : config.year !== 'before'];
  }));
}

function pfdPanoramaTextColor(color: string, threshold: number): string {
  const normalized = color.trim().replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(normalized)) return 'var(--el-color-white)';
  const values = [normalized.slice(0, 2), normalized.slice(2, 4), normalized.slice(4, 6)].map(value => Number.parseInt(value, 16) / 255);
  const luminance = values.reduce((sum, value, index) => sum + value * [0.299, 0.587, 0.114][index]!, 0);
  return luminance < threshold ? 'var(--el-color-white)' : 'var(--el-color-black)';
}

/**
 * 全景图复用 Legacy 分组/单元格算法和已验证的 function/read。
 * 截图由 View 直接下载；拖放即时保存，批量评估复用独立 evaluation Port。
 */
export function usePfdPanorama() {
  const loading = ref(false);
  const items = ref<PfdFunctionCatalogItem[]>([]);
  const rowGroupBy = ref<PfdPanoramaGroupBy>('targetYear');
  const colGroupBy = ref<PfdPanoramaGroupBy>('clientGroup');
  const panoramaWidth = ref(1700);
  const panoramaTitle = ref('功能全景图');
  const panoramaSubtitle = ref('按目标年份与自定义分组展示');
  const contrastThreshold = ref(0.4);
  const configSource = ref<'plugin-config' | 'legacy-fallback'>('legacy-fallback');
  const yearColorConfig = ref<PfdPanoramaYearColor[]>(PFD_YEAR_COLOR_CONFIG.map(item => ({ ...item })));
  const showLegend = ref(true);
  const showPersonMonths = ref(true);
  const showOnlyOutsource = ref(false);
  const showAllPersonMonths = ref(false);
  const visibleYears = ref<Record<string, boolean>>(pfdCreateVisibleYears(yearColorConfig.value, {}));
  const dropSaving = ref(false);
  const batchEvaluationDialogVisible = ref(false);
  const batchEvaluationSaving = ref(false);
  const batchEvaluationReason = ref('');
  const batchEvaluationAutoAdopt = ref(true);
  const selectedBatchEvaluationIds = ref<number[]>([]);
  const batchEvaluationFailures = ref<string[]>([]);
  const businessDictionary = usePfdBusinessDictionary();
  const tagDictionaryItems = businessDictionary.items('tag', () => items.value
    .flatMap(item => String(item.tag ?? '').split(','))
    .map(value => value.trim())
    .filter(Boolean));
  const tagLegend = computed(() => tagDictionaryItems.value
    .map(item => ({ tag: item.label, icon: pfdTagIconFromDictionaryTags(item.tags) }))
    .filter(item => item.icon !== '—'));
  const pfdGridOptions = computed<PfdPanoramaGridOptions>(() => ({
    isYearVisible: year => pfdIsPanoramaYearVisible(year, yearColorConfig.value, () => visibleYears.value),
    showOnlyOutsource: showOnlyOutsource.value,
    showAllPersonMonths: showAllPersonMonths.value,
  }));
  const rows = computed(() => pfdBuildPanoramaGroupValues(() => items.value, rowGroupBy.value, pfdGridOptions.value));
  const columns = computed(() => pfdBuildPanoramaGroupValues(() => items.value, colGroupBy.value, pfdGridOptions.value));
  const pfdCellMap = computed(() => pfdBuildPanoramaCellDataMap(items.value, rowGroupBy.value, colGroupBy.value, pfdGridOptions.value));
  const cellData = (row: string | number, column: string | number) => pfdGetPanoramaCellData(pfdCellMap.value, row, column);
  const formatAxis = (value: string | number, groupBy: PfdPanoramaGroupBy) => pfdFormatPanoramaAxisValue(value, groupBy);
  const groupLabel = (groupBy: PfdPanoramaGroupBy) => pfdGetPanoramaGroupLabel(groupBy);
  const yearColor = (year: number) => yearColorConfig.value.find(config => (config.year === 'before' && year <= 2024) || (config.year === 'after' && year >= 2030) || config.year === year)?.color || 'var(--el-color-info)';
  const yearColorTextColor = (color: string) => pfdPanoramaTextColor(color, contrastThreshold.value);
  const getTagIcon = (tag: string | undefined) => {
    const dictionaryItem = tag?.split(',')
      .map(value => value.trim())
      .map(value => tagDictionaryItems.value.find(item => item.value === value))
      .find(item => item && pfdTagIconFromDictionaryTags(item.tags) !== '—');
    return dictionaryItem ? pfdTagIconFromDictionaryTags(dictionaryItem.tags) : undefined;
  };
  const formatOutsourceCost = (value: number | null | undefined) => ((value ?? 0) / 10000).toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  const isPersonMonthsGrouped = computed(() => rowGroupBy.value === 'personMonths' || colGroupBy.value === 'personMonths');
  function pfdHasCapability(resource: string, action: string) {
    const permissions = storage.get('base.menuPerms');
    return Array.isArray(permissions) && permissions.some(permission => String(permission).replace(/:/g, '/').includes(`phoenix-function-develop/${resource}/${action}`));
  }
  const canFunctionUpdate = computed(() => pfdHasCapability('function', 'update'));
  const canEvaluationCreate = computed(() => pfdHasCapability('evaluation', 'create'));
  const canEvaluationAdopt = computed(() => pfdHasCapability('evaluation', 'adopt'));
  const batchEvaluationCandidates = computed(() => items.value.filter(item => typeof item.id === 'number' && item.id > 0));
  function handleGroupChange() {
    if (rowGroupBy.value === colGroupBy.value) colGroupBy.value = rowGroupBy.value === 'clientGroup' ? 'targetYear' : 'clientGroup';
  }
  function openBatchEvaluation() {
    if (!canEvaluationCreate.value) {
      ElMessage.warning('需要 evaluation:create 权限才能批量评估');
      return;
    }
    selectedBatchEvaluationIds.value = [];
    batchEvaluationReason.value = '';
    batchEvaluationAutoAdopt.value = canEvaluationAdopt.value;
    batchEvaluationFailures.value = [];
    batchEvaluationDialogVisible.value = true;
  }
  function setBatchEvaluationSelection(rows: readonly PfdFunctionCatalogItem[]) {
    selectedBatchEvaluationIds.value = rows.flatMap(item => typeof item.id === 'number' && item.id > 0 ? [item.id] : []);
  }
  async function submitBatchEvaluation() {
    const reason = batchEvaluationReason.value.trim();
    const candidates = batchEvaluationCandidates.value.filter(item => item.id != null && selectedBatchEvaluationIds.value.includes(item.id));
    if (!reason) {
      ElMessage.warning('请填写统一评估理由');
      return;
    }
    if (!candidates.length) {
      ElMessage.warning('请至少选择一条功能资料');
      return;
    }
    if (batchEvaluationAutoAdopt.value && !canEvaluationAdopt.value) {
      ElMessage.warning('自动采纳需要 evaluation:adopt 权限');
      return;
    }
    batchEvaluationSaving.value = true;
    batchEvaluationFailures.value = [];
    const failures: string[] = [];
    let success = 0;
    try {
      for (const item of candidates) {
        try {
          const evaluation = await pfdCreateFunctionEvaluation(item.id!, {
            personMonths: Number(item.personMonths ?? 0),
            outsourceCost: Number(item.outsourceCost ?? 0),
            reason,
          });
          if (batchEvaluationAutoAdopt.value) {
            const adopted = await pfdAdoptFunctionEvaluation(item.id!, evaluation.id);
            items.value = items.value.map(candidate => candidate.id === adopted.function.id ? { ...candidate, ...adopted.function } : candidate);
          }
          success += 1;
        } catch (error) {
          failures.push(`${item.function || `功能 ${item.id}`}：${error instanceof Error ? error.message : '评估失败'}`);
        }
      }
      batchEvaluationFailures.value = failures;
      if (!failures.length) {
        batchEvaluationDialogVisible.value = false;
        ElMessage.success(`已完成 ${success} 条批量评估${batchEvaluationAutoAdopt.value ? '并采纳' : ''}`);
      } else {
        ElMessage.warning(`已完成 ${success} 条；${failures.length} 条失败，可检查结果后重试`);
      }
    } finally {
      batchEvaluationSaving.value = false;
    }
  }
  function applyFunctionConfig(config: PfdFunctionConfigSnapshot) {
    panoramaWidth.value = config.panorama.width;
    panoramaTitle.value = config.panorama.title;
    panoramaSubtitle.value = config.panorama.subtitle;
    contrastThreshold.value = config.panorama.contrastThreshold;
    yearColorConfig.value = pfdMapPanoramaYearColors(config.yearColors);
    visibleYears.value = pfdCreateVisibleYears(yearColorConfig.value, visibleYears.value);
    configSource.value = 'plugin-config';
  }
  async function loadData(showSuccess = false) {
    loading.value = true;
    const [catalogResult, configResult, dictionaryResult] = await Promise.allSettled([
      pfdFetchFunctionCatalog(),
      pfdFetchFunctionConfig(),
      businessDictionary.refresh(),
    ]);
    try {
      if (catalogResult.status !== 'fulfilled') throw catalogResult.reason;
      items.value = catalogResult.value.functions.filter(item => !item.deletedAt);
      if (configResult.status === 'fulfilled') applyFunctionConfig(configResult.value);
      else configSource.value = 'legacy-fallback';
      if (dictionaryResult.status === 'rejected') ElMessage.warning('Function 业务字典刷新失败，当前显示可用的 Legacy 图例');
      if (showSuccess) ElMessage.success(configResult.status === 'fulfilled' ? '已刷新功能资料和业务配置' : '已刷新功能资料；业务配置显示 Legacy fallback');
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '全景图加载失败');
    } finally { loading.value = false; }
  }
  function handleDragStart(event: DragEvent, item: PfdFunctionCatalogItem) {
    if (!canFunctionUpdate.value || !item.id || dropSaving.value) return;
    event.dataTransfer?.setData('text/plain', String(item.id));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }
  async function handleDrop(event: DragEvent, targetRow: string | number, targetColumn: string | number) {
    event.preventDefault();
    if (!canFunctionUpdate.value || dropSaving.value) return;
    const id = Number(event.dataTransfer?.getData('text/plain'));
    const item = items.value.find(candidate => candidate.id === id);
    if (!item?.id) return;
    const patch = pfdPlanPanoramaDrop(item, rowGroupBy.value, colGroupBy.value, targetRow, targetColumn);
    if (!patch) return;
    dropSaving.value = true;
    try {
      const updated = await pfdUpdateFunction(item.id, patch);
      items.value = items.value.map(candidate => candidate.id === updated.id ? { ...candidate, ...updated } : candidate);
      ElMessage.success(`已更新“${updated.function}”的全景图分组`);
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '移动功能资料失败');
    } finally {
      dropSaving.value = false;
    }
  }
  onMounted(() => { void loadData(); });
  return { loading, items, rowGroupBy, colGroupBy, panoramaWidth, panoramaTitle, panoramaSubtitle, configSource, groupOptions: PFD_GROUP_OPTIONS, rows, columns, cellData, formatAxis, groupLabel, handleGroupChange, handleRefresh: () => loadData(true), yearColor, yearColorTextColor, yearColorConfig, visibleYears, showLegend, showPersonMonths, showOnlyOutsource, showAllPersonMonths, isPersonMonthsGrouped, tagLegend, getTagIcon, hasOutsourceCost: pfdHasPanoramaOutsourceCost, formatOutsourceCost, canFunctionUpdate, dropSaving, handleDragStart, handleDrop, canEvaluationCreate, canEvaluationAdopt, batchEvaluationCandidates, batchEvaluationDialogVisible, batchEvaluationSaving, batchEvaluationReason, batchEvaluationAutoAdopt, selectedBatchEvaluationIds, batchEvaluationFailures, openBatchEvaluation, setBatchEvaluationSelection, submitBatchEvaluation };
}
