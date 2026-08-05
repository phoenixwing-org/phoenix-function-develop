<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue';
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';

type PfdCardsPrimaryModel = {
  sections: { filters: boolean; stats: boolean; view: boolean; sort: boolean };
  searchKeyword: Ref<string>;
  filters: Ref<{ clientGroup: string; competitor: string; hasOutsource: boolean[]; hasEvaluated: boolean[]; hasRequirement: boolean[]; targetYears: number[]; tags: string[]; phases: string[]; developGroups: string[]; evaluators: string[] }>;
  pagination: { page: number; pageSize: number; total: number };
  sortConfig: Ref<{ prop: string | null; order: 'ascending' | 'descending' | null }>;
  tableData: ComputedRef<unknown[]>;
  clientGroupOptions: ComputedRef<Array<{ value: string; label: string }>>;
  competitorOptions: ComputedRef<Array<{ value: string; label: string }>>;
  yearOptions: ComputedRef<number[]>;
  tagOptions: ComputedRef<Array<{ value: string; label: string }>>;
  phaseOptions: ComputedRef<Array<{ value: string; label: string }>>;
  developGroupOptions: ComputedRef<Array<{ value: string; label: string }>>;
  evaluatorOptions: ComputedRef<string[]>;
  hasActiveFilters: ComputedRef<boolean>;
  handleFilterChange: () => void;
  handleOutsourceFilterChange: (values: Array<boolean | string | number>) => void;
  handleEvaluatedFilterChange: (values: Array<boolean | string | number>) => void;
  handleRequirementFilterChange: (values: Array<boolean | string | number>) => void;
  handleSortFieldChange: (prop: string | null) => void;
  handleSortOrderChange: (order: 'ascending' | 'descending' | null) => void;
};

const props = defineProps<{ model: PfdCardsPrimaryModel }>();
const { sections, searchKeyword, filters, pagination, sortConfig, tableData, clientGroupOptions, competitorOptions, yearOptions, tagOptions, phaseOptions, developGroupOptions, evaluatorOptions, hasActiveFilters, handleFilterChange, handleOutsourceFilterChange, handleEvaluatedFilterChange, handleRequirementFilterChange, handleSortFieldChange, handleSortOrderChange } = props.model;

function clearAllFilters() {
  searchKeyword.value = '';
  Object.assign(filters.value, { clientGroup: '', competitor: '', hasOutsource: [], hasEvaluated: [], hasRequirement: [], targetYears: [], tags: [], phases: [], developGroups: [], evaluators: [] });
  handleFilterChange();
}
</script>

<template>
  <PnwPrimaryPanel title="功能卡片 Primary" aria-label="功能卡片筛选和统计" body-scroll>
    <PnwPrimarySection v-model:expanded="sections.filters" title="筛选条件">
      <div class="pfd-cards-primary__fields">
        <el-input v-model="searchKeyword" clearable placeholder="搜索功能名称" @input="handleFilterChange" />
        <el-select v-model="filters.clientGroup" clearable placeholder="自定义分组" @change="handleFilterChange"><el-option v-for="option in clientGroupOptions" :key="option.value" :label="option.label" :value="option.value" /></el-select>
        <el-select v-model="filters.competitor" clearable placeholder="对标软件" @change="handleFilterChange"><el-option v-for="option in competitorOptions" :key="option.value" :label="option.label" :value="option.value" /></el-select>
        <el-select v-model="filters.targetYears" multiple clearable placeholder="目标年份" @change="handleFilterChange"><el-option v-for="value in yearOptions" :key="value" :label="`${value}年`" :value="value" /></el-select>
        <el-select v-model="filters.tags" multiple clearable placeholder="类型/标签" @change="handleFilterChange"><el-option v-for="option in tagOptions" :key="option.value" :label="option.label" :value="option.value" /></el-select>
        <el-select v-model="filters.phases" multiple clearable placeholder="阶段" @change="handleFilterChange"><el-option v-for="option in phaseOptions" :key="option.value" :label="option.label" :value="option.value" /></el-select>
        <el-select v-model="filters.developGroups" multiple clearable placeholder="开发分组" @change="handleFilterChange"><el-option v-for="option in developGroupOptions" :key="option.value" :label="option.label" :value="option.value" /></el-select>
        <div class="pfd-cards-primary__option-row"><span>外包</span><el-checkbox-group v-model="filters.hasOutsource" @change="handleOutsourceFilterChange"><el-checkbox :value="true">有费用</el-checkbox><el-checkbox :value="false">无费用</el-checkbox></el-checkbox-group></div>
        <div class="pfd-cards-primary__option-row"><span>评估</span><el-checkbox-group v-model="filters.hasEvaluated" @change="handleEvaluatedFilterChange"><el-checkbox :value="true">已评估</el-checkbox><el-checkbox :value="false">未评估</el-checkbox></el-checkbox-group></div>
        <div class="pfd-cards-primary__option-row"><span>需求</span><el-checkbox-group v-model="filters.hasRequirement" @change="handleRequirementFilterChange"><el-checkbox :value="true">有需求</el-checkbox><el-checkbox :value="false">无需求</el-checkbox></el-checkbox-group></div>
        <el-select v-model="filters.evaluators" multiple clearable placeholder="评估人" @change="handleFilterChange"><el-option v-for="value in evaluatorOptions" :key="value" :label="value" :value="value" /></el-select>
      </div>
      <div v-if="hasActiveFilters" class="pfd-cards-primary__active"><span>筛选已生效</span><el-button link type="primary" @click="clearAllFilters">清除全部</el-button></div>
    </PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.sort" title="排序设置">
      <div class="pfd-cards-primary__fields">
        <el-select :model-value="sortConfig.prop" clearable placeholder="排序字段" @update:model-value="handleSortFieldChange"><el-option label="功能名称" value="function" /><el-option label="ID" value="id" /><el-option label="目标年份" value="targetYear" /><el-option label="人月数" value="personMonths" /><el-option label="外包费用" value="outsourceCost" /><el-option label="自定义分组" value="clientGroup" /><el-option label="对标软件" value="competitor" /><el-option label="类型" value="tag" /><el-option label="开发分组" value="developGroup" /><el-option label="阶段" value="phase" /><el-option label="评估 ID" value="adoptedEvaluationId" /></el-select>
        <el-radio-group :model-value="sortConfig.order" @update:model-value="handleSortOrderChange"><el-radio-button value="ascending">升序</el-radio-button><el-radio-button value="descending">降序</el-radio-button><el-radio-button :value="null">无排序</el-radio-button></el-radio-group>
      </div>
    </PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.stats" title="数据统计">
      <dl class="pfd-cards-primary__stats"><div><dt>总记录数</dt><dd>{{ pagination.total }}</dd></div><div><dt>当前页</dt><dd>{{ pagination.page }}</dd></div><div><dt>当前显示</dt><dd>{{ tableData.length }}</dd></div></dl>
    </PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.view" title="卡片视图">
      <p class="pfd-cards-primary__muted">卡片双击可查看详情；需求详情可在卡片内切换 Markdown 源码与预览。</p>
    </PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-cards-primary__fields { display: grid; gap: 10px; padding: 8px; }.pfd-cards-primary__fields :deep(.el-select) { width: 100%; }.pfd-cards-primary__stats { display: grid; gap: 8px; margin: 0; padding: 8px; }.pfd-cards-primary__stats div { display: flex; justify-content: space-between; gap: 12px; }.pfd-cards-primary__stats dt { color: var(--el-text-color-secondary); }.pfd-cards-primary__stats dd { margin: 0; color: var(--el-text-color-primary); font-weight: 600; }.pfd-cards-primary__muted { margin: 0; padding: 8px; color: var(--el-text-color-secondary); line-height: 1.7; }
.pfd-cards-primary__option-row { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 8px; align-items: start; color: var(--el-text-color-secondary); font-size: 13px; }.pfd-cards-primary__active { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 0 8px; padding: 8px; border-top: 1px solid var(--el-border-color-lighter); color: var(--el-text-color-secondary); font-size: 13px; }
</style>
