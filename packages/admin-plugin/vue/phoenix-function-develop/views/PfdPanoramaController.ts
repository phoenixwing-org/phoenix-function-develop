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
  type PfdPanoramaGridOptions,
} from '../domain/PfdPanoramaGridModel';
import type { PfdPanoramaGroupBy } from '../domain/PfdPanoramaDropPlanning';

const PFD_GROUP_OPTIONS: Array<{ value: PfdPanoramaGroupBy; label: string }> = [
  { value: 'targetYear', label: '按目标年份' }, { value: 'clientGroup', label: '按自定义分组' },
  { value: 'competitor', label: '按对标软件' }, { value: 'tag', label: '按标签' },
  { value: 'developGroup', label: '按开发分组' }, { value: 'personMonths', label: '按人月' },
];
const PFD_YEAR_COLORS = ['var(--el-color-primary)', 'var(--el-color-success)', 'var(--el-color-warning)', 'var(--el-color-danger)', 'var(--el-color-info)'];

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
  const pfdGridOptions: PfdPanoramaGridOptions = { isYearVisible: () => true, showOnlyOutsource: false, showAllPersonMonths: false };
  const rows = computed(() => pfdBuildPanoramaGroupValues(() => items.value, rowGroupBy.value, pfdGridOptions));
  const columns = computed(() => pfdBuildPanoramaGroupValues(() => items.value, colGroupBy.value, pfdGridOptions));
  const pfdCellMap = computed(() => pfdBuildPanoramaCellDataMap(items.value, rowGroupBy.value, colGroupBy.value, pfdGridOptions));
  const cellData = (row: string | number, column: string | number) => pfdGetPanoramaCellData(pfdCellMap.value, row, column);
  const formatAxis = (value: string | number, groupBy: PfdPanoramaGroupBy) => pfdFormatPanoramaAxisValue(value, groupBy);
  const groupLabel = (groupBy: PfdPanoramaGroupBy) => pfdGetPanoramaGroupLabel(groupBy);
  const yearColor = (year: number) => PFD_YEAR_COLORS[Math.abs(year || 0) % PFD_YEAR_COLORS.length];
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
  return { loading, items, rowGroupBy, colGroupBy, panoramaWidth, groupOptions: PFD_GROUP_OPTIONS, rows, columns, cellData, formatAxis, groupLabel, handleGroupChange, handleRefresh: () => loadData(true), yearColor };
}
