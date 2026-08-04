// SPDX-FileCopyrightText: 2026 The Phoenix Contributors
// SPDX-License-Identifier: Apache-2.0

import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { pfdFetchFunctionCatalog, type PfdFunctionCatalogItem } from '../api/PfdFunctionCatalogApi';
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
import type { PfdPanoramaGroupBy } from '../domain/PfdPanoramaDropPlanning';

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

const PFD_TAG_ICONS: Readonly<Record<string, string>> = { 核心: '🔥', 特色功能: '🎁', 自动化提效: '⏱️', 废弃: '❌' };

/**
 * 全景图的只读 adapter：复用 legacy 分组/单元格算法和已验证的 function/read。
 * 拖放、截图、配置色板和批量评估仍是下一轮写能力，不能在此伪造完成。
 */
export function usePfdPanorama() {
  const loading = ref(false);
  const items = ref<PfdFunctionCatalogItem[]>([]);
  const rowGroupBy = ref<PfdPanoramaGroupBy>('targetYear');
  const colGroupBy = ref<PfdPanoramaGroupBy>('clientGroup');
  const panoramaWidth = ref(1700);
  const showLegend = ref(true);
  const showPersonMonths = ref(true);
  const showOnlyOutsource = ref(false);
  const showAllPersonMonths = ref(false);
  const visibleYears = ref<Record<string, boolean>>(Object.fromEntries(PFD_YEAR_COLOR_CONFIG.map(config => [pfdGetPanoramaYearKey(config.year), config.year !== 'before'])));
  const pfdGridOptions = computed<PfdPanoramaGridOptions>(() => ({
    isYearVisible: year => pfdIsPanoramaYearVisible(year, PFD_YEAR_COLOR_CONFIG, () => visibleYears.value),
    showOnlyOutsource: showOnlyOutsource.value,
    showAllPersonMonths: showAllPersonMonths.value,
  }));
  const rows = computed(() => pfdBuildPanoramaGroupValues(() => items.value, rowGroupBy.value, pfdGridOptions.value));
  const columns = computed(() => pfdBuildPanoramaGroupValues(() => items.value, colGroupBy.value, pfdGridOptions.value));
  const pfdCellMap = computed(() => pfdBuildPanoramaCellDataMap(items.value, rowGroupBy.value, colGroupBy.value, pfdGridOptions.value));
  const cellData = (row: string | number, column: string | number) => pfdGetPanoramaCellData(pfdCellMap.value, row, column);
  const formatAxis = (value: string | number, groupBy: PfdPanoramaGroupBy) => pfdFormatPanoramaAxisValue(value, groupBy);
  const groupLabel = (groupBy: PfdPanoramaGroupBy) => pfdGetPanoramaGroupLabel(groupBy);
  const yearColor = (year: number) => PFD_YEAR_COLOR_CONFIG.find(config => (config.year === 'before' && year <= 2024) || (config.year === 'after' && year >= 2030) || config.year === year)?.color || 'var(--el-color-info)';
  const getTagIcon = (tag: string | undefined) => {
    const matchedTag = tag?.split(',').map(value => value.trim()).find(value => PFD_TAG_ICONS[value]);
    return matchedTag ? PFD_TAG_ICONS[matchedTag] : undefined;
  };
  const formatOutsourceCost = (value: number | null | undefined) => ((value ?? 0) / 10000).toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  const isPersonMonthsGrouped = computed(() => rowGroupBy.value === 'personMonths' || colGroupBy.value === 'personMonths');
  function handleGroupChange() {
    if (rowGroupBy.value === colGroupBy.value) colGroupBy.value = rowGroupBy.value === 'clientGroup' ? 'targetYear' : 'clientGroup';
  }
  async function loadData(showSuccess = false) {
    loading.value = true;
    try { items.value = (await pfdFetchFunctionCatalog()).functions.filter(item => !item.deletedAt); if (showSuccess) ElMessage.success('已刷新'); }
    catch (error) { ElMessage.error(error instanceof Error ? error.message : '全景图加载失败'); }
    finally { loading.value = false; }
  }
  onMounted(() => { void loadData(); });
  return { loading, items, rowGroupBy, colGroupBy, panoramaWidth, groupOptions: PFD_GROUP_OPTIONS, rows, columns, cellData, formatAxis, groupLabel, handleGroupChange, handleRefresh: () => loadData(true), yearColor, yearColorConfig: PFD_YEAR_COLOR_CONFIG, visibleYears, showLegend, showPersonMonths, showOnlyOutsource, showAllPersonMonths, isPersonMonthsGrouped, getTagIcon, hasOutsourceCost: pfdHasPanoramaOutsourceCost, formatOutsourceCost };
}
