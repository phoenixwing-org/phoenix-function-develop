<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue';
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';

type PfdAnalysisPrimaryModel = {
  sections: { summary: boolean; develop: boolean; charts: boolean };
  selectedYear: Ref<string>;
  availableYears: ComputedRef<number[]>;
  chartDisplayType: Ref<'personYears' | 'functionCount' | 'both'>;
  barChartUnit: Ref<'personMonths' | 'personYears'>;
  barChartMode: Ref<'stack' | 'group'>;
  barChartShowLabel: Ref<boolean>;
  costChartType: Ref<'bar' | 'pie'>;
  totalPersonMonths: ComputedRef<number>;
  functionCountWithData: ComputedRef<number>;
  yearCount: ComputedRef<number>;
  averagePerYear: ComputedRef<number>;
};
const props = defineProps<{ model: PfdAnalysisPrimaryModel }>();
const { sections, selectedYear, availableYears, chartDisplayType, barChartUnit, barChartMode, barChartShowLabel, costChartType, totalPersonMonths, functionCountWithData, yearCount, averagePerYear } = props.model;
</script>

<template>
  <PnwPrimaryPanel title="人员需求分析 Primary" aria-label="人员需求分析统计和显示设置" body-scroll>
    <PnwPrimarySection v-model:expanded="sections.summary" title="统计摘要"><dl class="pfd-analysis-primary__stats"><div><dt>总人月</dt><dd>{{ totalPersonMonths.toFixed(1) }}</dd></div><div><dt>功能数量</dt><dd>{{ functionCountWithData }}</dd></div><div><dt>年份数量</dt><dd>{{ yearCount }}</dd></div><div><dt>年均人月</dt><dd>{{ averagePerYear.toFixed(1) }}</dd></div></dl></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.develop" title="开发类型分析设置"><div class="pfd-analysis-primary__fields"><span>目标年份</span><el-radio-group v-model="selectedYear" size="small"><el-radio-button value="all">全部</el-radio-button><el-radio-button v-for="year in availableYears" :key="year" :value="String(year)">{{ year }}年</el-radio-button></el-radio-group><span>显示数据</span><el-radio-group v-model="chartDisplayType" size="small"><el-radio-button value="personYears">人年</el-radio-button><el-radio-button value="functionCount">功能数</el-radio-button><el-radio-button value="both">两者</el-radio-button></el-radio-group></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.charts" title="图表显示设置"><div class="pfd-analysis-primary__fields"><span>年份图单位</span><el-radio-group v-model="barChartUnit" size="small"><el-radio-button value="personMonths">人月</el-radio-button><el-radio-button value="personYears">人年</el-radio-button></el-radio-group><span>年份图布局</span><el-radio-group v-model="barChartMode" size="small"><el-radio-button value="stack">堆叠</el-radio-button><el-radio-button value="group">分组</el-radio-button></el-radio-group><el-checkbox v-model="barChartShowLabel">显示柱图标签</el-checkbox><span>费用图</span><el-radio-group v-model="costChartType" size="small"><el-radio-button value="bar">柱状图</el-radio-button><el-radio-button value="pie">饼图</el-radio-button></el-radio-group></div></PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-analysis-primary__stats { display: grid; gap: 8px; margin: 0; padding: 8px; }.pfd-analysis-primary__stats div { display: flex; justify-content: space-between; gap: 12px; }.pfd-analysis-primary__stats dt { color: var(--el-text-color-secondary); }.pfd-analysis-primary__stats dd { margin: 0; color: var(--el-text-color-primary); font-weight: 600; }.pfd-analysis-primary__fields { display: grid; gap: 10px; padding: 8px; color: var(--el-text-color-regular); }.pfd-analysis-primary__fields > span { color: var(--el-text-color-secondary); font-size: 13px; }
</style>
