<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue';
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';

type PfdPmsPrimaryModel = {
  filters: Ref<{ developGroup: string; developGroups: string[]; targetYears: number[]; status: string[] }>;
  primarySections: Ref<{ filters: boolean; stats: boolean; legend: boolean }>;
  developGroupOptions: ComputedRef<Array<{ value: string; label: string }>>;
  developGroupSource: ComputedRef<string>;
  targetYearOptions: ComputedRef<number[]>;
  stats: ComputedRef<Record<string, number>>;
  searchKeyword: Ref<string>;
  dateRange: Ref<[string, string]>;
  loading: Ref<boolean>;
  loadError: Ref<string>;
  loadSchedule: () => Promise<void>;
};
const props = defineProps<{ model: PfdPmsPrimaryModel }>();
const { filters, primarySections, developGroupOptions, developGroupSource, targetYearOptions, stats, searchKeyword, dateRange, loading, loadError, loadSchedule } = props.model;

function clearFilters() {
  searchKeyword.value = '';
  Object.assign(filters.value, { developGroup: '', developGroups: [], targetYears: [], status: [] });
}
</script>

<template>
  <PnwPrimaryPanel title="项目排期 Primary" aria-label="项目排期筛选、统计和图例" body-scroll>
    <PnwPrimarySection v-model:expanded="primarySections.filters" title="筛选条件">
      <div class="pfd-pms-primary-content">
        <el-input v-model="searchKeyword" placeholder="搜索功能名称" clearable />
        <div class="pfd-pms-field"><span>开发分组：</span><el-select v-model="filters.developGroups" multiple placeholder="选择开发分组" clearable><el-option v-for="group in developGroupOptions" :key="group.value" :label="group.label" :value="group.value" /></el-select></div>
        <p class="pfd-pms-dictionary-source">{{ developGroupSource }}</p>
        <div class="pfd-pms-field"><span>年份：</span><el-select v-model="filters.targetYears" multiple placeholder="选择年份" clearable><el-option v-for="year in targetYearOptions" :key="year" :label="`${year}年`" :value="year" /></el-select></div>
        <div class="pfd-pms-field"><span>状态：</span><el-select v-model="filters.status" multiple placeholder="选择状态" clearable><el-option label="未开始" value="not_started" /><el-option label="进行中" value="in_progress" /><el-option label="已完成" value="completed" /><el-option label="已超期" value="delayed" /></el-select></div>
        <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" format="YYYY-MM-DD" value-format="YYYY-MM-DD" />
        <el-alert v-if="!searchKeyword && !filters.developGroups.length && !filters.targetYears.length && !filters.status.length" type="info" :closable="false" title="暂无筛选条件；当前显示全部只读排期" />
        <div v-else class="pfd-pms-active-filter"><span>筛选条件已设置，并已应用到当前只读排期。</span><el-button link type="primary" @click="clearFilters">清除全部</el-button></div>
      </div>
    </PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="primarySections.stats" title="数据统计"><div class="pfd-pms-primary-content"><el-button :loading="loading" @click="loadSchedule">刷新排期</el-button><el-alert v-if="loadError" :title="loadError" type="warning" :closable="false" /><div v-for="(value, key) in stats" :key="key" class="pfd-pms-stat"><span>{{ { total: '总任务数', not_started: '未开始', in_progress: '进行中', completed: '已完成', delayed: '已超期' }[key] }}：</span><strong>{{ value }}</strong></div></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="primarySections.legend" title="图例说明"><div class="pfd-pms-primary-content"><div v-for="item in [{ key: 'not_started', label: '未开始' }, { key: 'in_progress', label: '进行中' }, { key: 'completed', label: '已完成' }, { key: 'delayed', label: '已超期' }, { key: 'weekend', label: '周末' }]" :key="item.key" class="pfd-pms-legend"><i :class="item.key" /><span>{{ item.label }}</span></div></div></PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-pms-primary-content { display: grid; gap: 12px; }.pfd-pms-field { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 8px; align-items: center; }.pfd-pms-field :deep(.el-select) { width: 100%; }.pfd-pms-dictionary-source { margin: 0; color: var(--el-text-color-secondary); font-size: 12px; line-height: 1.5; }.pfd-pms-stat,.pfd-pms-legend { display: flex; justify-content: space-between; align-items: center; gap: 8px; }.pfd-pms-legend { justify-content: flex-start; }.pfd-pms-legend i { width: 14px; height: 14px; border-radius: 3px; }.pfd-pms-active-filter { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--el-text-color-secondary); font-size: 13px; }.not_started { background: var(--el-color-info-light-5); }.in_progress { background: var(--el-color-primary-light-5); }.completed { background: var(--el-color-success-light-5); }.delayed { background: var(--el-color-danger-light-5); }.weekend { background: repeating-linear-gradient(-45deg, var(--el-fill-color), var(--el-fill-color) 3px, var(--el-border-color) 3px, var(--el-border-color) 6px); }
</style>
