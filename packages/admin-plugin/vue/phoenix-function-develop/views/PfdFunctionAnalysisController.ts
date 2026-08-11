// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { storage } from '/@/cool';
import echarts, { type PfdEChart } from '../runtime/PfdEChartsRuntime.js';
import { pfdFetchFunctionCatalog, type PfdFunctionCatalogItem } from '../api/PfdFunctionCatalogApi';
import {
  pfdBuildFunctionAnalysisRefreshKey,
  pfdBuildFunctionAnalysisYearGroupChartData,
  pfdBuildFunctionAnalysisYearGroupDisplaySeries,
  pfdCalculateFunctionAnalysisSummary,
  pfdCalculateFunctionDevelopGroupStatistics,
  pfdCalculateFunctionYearStatistics,
  pfdCollectFunctionAnalysisYears,
  pfdFormatFunctionAnalysisDevelopGroupTooltip,
  type PfdFunctionAnalysisChartMode,
  type PfdFunctionAnalysisMatrixUnit,
} from '../domain/PfdFunctionAnalysisStatistics';

type PfdDevelopGroupDisplayType = 'personYears' | 'functionCount' | 'both';
type PfdCostChartType = 'bar' | 'pie';

/** Legacy `analysisStore` 的页面偏好改为复用 Host 已有 storage，不另建产品 Pinia。 */
const PFD_ANALYSIS_PREFERENCES_KEY = 'phoenix-function-develop.analysis.preferences.v1';
type PfdFunctionAnalysisPreferences = {
  selectedYear?: string;
  chartDisplayType?: PfdDevelopGroupDisplayType;
  barChartUnit?: PfdFunctionAnalysisMatrixUnit;
  barChartMode?: PfdFunctionAnalysisChartMode;
  barChartShowLabel?: boolean;
  costChartType?: PfdCostChartType;
};

function pfdReadFunctionAnalysisPreferences(): PfdFunctionAnalysisPreferences {
  const value = storage.get(PFD_ANALYSIS_PREFERENCES_KEY);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const input = value as Record<string, unknown>;
  return {
    selectedYear: typeof input.selectedYear === 'string' && (input.selectedYear === 'all' || /^\d{4}$/.test(input.selectedYear)) ? input.selectedYear : undefined,
    chartDisplayType: input.chartDisplayType === 'personYears' || input.chartDisplayType === 'functionCount' || input.chartDisplayType === 'both' ? input.chartDisplayType : undefined,
    barChartUnit: input.barChartUnit === 'personMonths' || input.barChartUnit === 'personYears' ? input.barChartUnit : undefined,
    barChartMode: input.barChartMode === 'stack' || input.barChartMode === 'group' ? input.barChartMode : undefined,
    barChartShowLabel: typeof input.barChartShowLabel === 'boolean' ? input.barChartShowLabel : undefined,
    costChartType: input.costChartType === 'bar' || input.costChartType === 'pie' ? input.costChartType : undefined,
  };
}

/**
 * 人员需求分析的产品侧薄 adapter：仅把 Legacy 的只读统计接到已验收的 function/read。
 * Host 登录、菜单、权限和持久化设置均不在此复制。
 */
export function usePfdFunctionAnalysis() {
  const preferences = pfdReadFunctionAnalysisPreferences();
  const loading = ref(false);
  const pfdItems = ref<PfdFunctionCatalogItem[]>([]);
  const barChartRef = ref<HTMLDivElement>();
  const pieChartRef = ref<HTMLDivElement>();
  const developGroupChartRef = ref<HTMLDivElement>();
  const costChartRef = ref<HTMLDivElement>();
  const selectedYear = ref(preferences.selectedYear ?? 'all');
  const chartDisplayType = ref<PfdDevelopGroupDisplayType>(preferences.chartDisplayType ?? 'both');
  const barChartUnit = ref<PfdFunctionAnalysisMatrixUnit>(preferences.barChartUnit ?? 'personYears');
  const barChartMode = ref<PfdFunctionAnalysisChartMode>(preferences.barChartMode ?? 'stack');
  const barChartShowLabel = ref(preferences.barChartShowLabel ?? true);
  const costChartType = ref<PfdCostChartType>(preferences.costChartType ?? 'bar');
  let barChart: PfdEChart | undefined;
  let pieChart: PfdEChart | undefined;
  let developGroupChart: PfdEChart | undefined;
  let costChart: PfdEChart | undefined;
  let resizeObserver: ResizeObserver | undefined;

  const yearStatistics = computed(() => pfdCalculateFunctionYearStatistics(pfdItems.value));
  const analysisSummary = computed(() => pfdCalculateFunctionAnalysisSummary(pfdItems.value, yearStatistics.value));
  const totalPersonMonths = computed(() => analysisSummary.value.totalPersonMonths);
  const functionCountWithData = computed(() => analysisSummary.value.functionCountWithData);
  const yearCount = computed(() => analysisSummary.value.yearCount);
  const averagePerYear = computed(() => analysisSummary.value.averagePerYear);
  const availableYears = computed(() => pfdCollectFunctionAnalysisYears(pfdItems.value));
  const developGroupStatistics = computed(() => pfdCalculateFunctionDevelopGroupStatistics(pfdItems.value, selectedYear.value));
  const yearDevelopGroupStatistics = computed(() => pfdBuildFunctionAnalysisYearGroupChartData(
    pfdItems.value,
    barChartUnit.value,
    barChartMode.value,
    barChartShowLabel.value,
  ));
  const pfdRefreshKey = computed(() => pfdBuildFunctionAnalysisRefreshKey(pfdItems.value));

  function pfdPersistPreferences() {
    storage.set(PFD_ANALYSIS_PREFERENCES_KEY, {
      selectedYear: selectedYear.value,
      chartDisplayType: chartDisplayType.value,
      barChartUnit: barChartUnit.value,
      barChartMode: barChartMode.value,
      barChartShowLabel: barChartShowLabel.value,
      costChartType: costChartType.value,
    } satisfies PfdFunctionAnalysisPreferences);
  }

  const formatPercentage = (percentage: number) => Number.isInteger(percentage) ? percentage.toString() : percentage.toFixed(1);
  const getDisplayTypeLabel = (value: PfdDevelopGroupDisplayType) => ({ personYears: '人年', functionCount: '功能数', both: '两者' })[value];

  function pfdDisposeChart(chart: PfdEChart | undefined) {
    chart?.dispose();
  }

  function pfdBuildGradient(colors: string[]) {
    return new echarts.graphic.LinearGradient(0, 0, 0, 1, colors.map((color, index) => ({ offset: index / (colors.length - 1), color })));
  }

  function initBarChart() {
    if (!barChartRef.value || !barChartRef.value.clientWidth) return;
    pfdDisposeChart(barChart);
    barChart = echarts.init(barChartRef.value);
    const stats = yearDevelopGroupStatistics.value;
    const unitLabel = barChartUnit.value === 'personMonths' ? '人月' : '人年';
    barChart.setOption({
      tooltip: { trigger: 'axis', formatter: (params: unknown) => Array.isArray(params) ? `${params[0]?.name || ''}年<br/>${params.filter(item => item?.value > 0).map(item => `${item.seriesName}: ${Number(item.value).toFixed(2)}${unitLabel}`).join('<br/>')}` : '' },
      legend: { data: stats.groups, top: 10 },
      xAxis: { type: 'category', data: stats.years, name: '年份', axisLabel: { rotate: 45 } },
      yAxis: { type: 'value', name: barChartUnit.value === 'personMonths' ? '人月数' : '人年数' },
      series: pfdBuildFunctionAnalysisYearGroupDisplaySeries(stats, barChartMode.value, barChartShowLabel.value),
      grid: { left: '10%', right: '10%', bottom: '15%', top: barChartShowLabel.value ? '20%' : '15%', containLabel: true },
    });
  }

  function initPieChart() {
    if (!pieChartRef.value || !pieChartRef.value.clientWidth) return;
    pfdDisposeChart(pieChart);
    pieChart = echarts.init(pieChartRef.value);
    pieChart.setOption({
      title: { text: '按年份分布', left: 'center', textStyle: { fontSize: 16 } },
      tooltip: { trigger: 'item', formatter: '{b}<br/>人月数: {c}<br/>占比: {d}%' },
      legend: { orient: 'vertical', left: 'left', top: 'middle' },
      series: [{ name: '人月数', type: 'pie', radius: ['40%', '70%'], avoidLabelOverlap: false, itemStyle: { borderRadius: 10, borderWidth: 2 }, label: { show: true, formatter: '{b}: {c} ({d}%)' }, data: yearStatistics.value.map(item => ({ value: item.personMonths, name: `${item.year}年` })) }],
    });
  }

  function initDevelopGroupChart() {
    if (!developGroupChartRef.value || !developGroupChartRef.value.clientWidth) return;
    pfdDisposeChart(developGroupChart);
    developGroupChart = echarts.init(developGroupChartRef.value);
    const pfdGroups = developGroupStatistics.value;
    const pfdShowYears = chartDisplayType.value !== 'functionCount';
    const pfdShowCount = chartDisplayType.value !== 'personYears';
    const pfdYearTitle = selectedYear.value === 'all' ? '全部年份' : `${selectedYear.value}年`;
    developGroupChart.setOption({
      title: { text: chartDisplayType.value === 'both' ? `各开发类型统计（${pfdYearTitle}）` : `各开发类型${pfdShowYears ? '人年' : '功能数'}统计（${pfdYearTitle}）`, left: 'center', textStyle: { fontSize: 16 } },
      tooltip: { trigger: 'axis', formatter: (params: unknown) => pfdFormatFunctionAnalysisDevelopGroupTooltip(params as never, pfdGroups) },
      legend: { data: [pfdShowYears ? '人年' : '', pfdShowCount ? '功能数' : ''].filter(Boolean), top: 30 },
      xAxis: { type: 'category', data: pfdGroups.map(item => item.developGroup), name: '开发类型', axisLabel: { rotate: 45 } },
      yAxis: chartDisplayType.value === 'both' ? [{ type: 'value', name: '人年' }, { type: 'value', name: '功能数' }] : { type: 'value', name: pfdShowYears ? '人年' : '功能数' },
      series: [
        pfdShowYears ? { name: '人年', type: 'bar', data: pfdGroups.map(item => item.personYears), yAxisIndex: 0, itemStyle: { color: pfdBuildGradient(['#95d475', '#67c23a', '#529b2e']) }, label: { show: true, position: 'top', formatter: (params: { value?: unknown }) => typeof params.value === 'number' ? params.value.toFixed(1) : '' } } : undefined,
        pfdShowCount ? { name: '功能数', type: 'bar', data: pfdGroups.map(item => item.functionCount), yAxisIndex: chartDisplayType.value === 'both' ? 1 : 0, itemStyle: { color: pfdBuildGradient(['#a0cfff', '#409eff', '#337ecc']) }, label: { show: true, position: 'top' } } : undefined,
      ].filter(Boolean),
      grid: { left: '10%', right: '10%', bottom: '20%', top: '20%', containLabel: true },
    });
  }

  function initCostChart() {
    if (!costChartRef.value || !costChartRef.value.clientWidth) return;
    pfdDisposeChart(costChart);
    costChart = echarts.init(costChartRef.value);
    const pfdCosts = yearStatistics.value.filter(item => item.outsourceCostWan > 0);
    costChart.setOption(costChartType.value === 'bar' ? {
      title: { text: '按年份费用统计', left: 'center', textStyle: { fontSize: 16 } },
      tooltip: { trigger: 'axis', formatter: (params: Array<{ name: string; value: number }>) => `${params[0]?.name || ''}年<br/>费用: ${Number(params[0]?.value || 0).toFixed(1)}万元` },
      xAxis: { type: 'category', data: pfdCosts.map(item => `${item.year}年`), name: '年份', axisLabel: { rotate: 45 } },
      yAxis: { type: 'value', name: '费用（万元）' },
      series: [{ name: '费用', type: 'bar', data: pfdCosts.map(item => item.outsourceCostWan), itemStyle: { color: pfdBuildGradient(['#ffd93d', '#E6A23C', '#c97a1e']) }, label: { show: true, position: 'top' } }],
      grid: { left: '10%', right: '10%', bottom: '20%', top: '15%', containLabel: true },
    } : {
      title: { text: '按年份费用分布', left: 'center', textStyle: { fontSize: 16 } },
      tooltip: { trigger: 'item', formatter: '{b}<br/>费用: {c}万元<br/>占比: {d}%' },
      legend: { orient: 'horizontal', left: 'center', top: 30, type: 'scroll' },
      series: [{ name: '费用', type: 'pie', radius: ['40%', '70%'], label: { show: true, formatter: '{b}: {c}万元 ({d}%)' }, data: pfdCosts.map(item => ({ value: item.outsourceCostWan, name: `${item.year}年` })) }],
    });
  }

  function initCharts() {
    nextTick(() => {
      initBarChart();
      initPieChart();
      initDevelopGroupChart();
      initCostChart();
    });
  }

  async function loadData(showSuccess = false) {
    loading.value = true;
    try {
      const pfdCatalog = await pfdFetchFunctionCatalog();
      pfdItems.value = pfdCatalog.functions;
      initCharts();
      if (showSuccess) ElMessage.success('已刷新');
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '人员需求分析加载失败');
    } finally {
      loading.value = false;
    }
  }

  function resizeCharts() {
    barChart?.resize(); pieChart?.resize(); developGroupChart?.resize(); costChart?.resize();
  }

  watch([selectedYear, chartDisplayType, barChartUnit, barChartMode, barChartShowLabel, costChartType, pfdRefreshKey], initCharts);
  watch([selectedYear, chartDisplayType, barChartUnit, barChartMode, barChartShowLabel, costChartType], pfdPersistPreferences);
  onMounted(() => {
    void loadData();
    const pfdNodes = [barChartRef, pieChartRef, developGroupChartRef, costChartRef];
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resizeCharts);
      nextTick(() => pfdNodes.forEach(node => node.value && resizeObserver?.observe(node.value)));
    }
    window.addEventListener('resize', resizeCharts);
  });
  onUnmounted(() => {
    window.removeEventListener('resize', resizeCharts);
    resizeObserver?.disconnect();
    pfdDisposeChart(barChart); pfdDisposeChart(pieChart); pfdDisposeChart(developGroupChart); pfdDisposeChart(costChart);
  });

  return {
    loading, barChartRef, pieChartRef, developGroupChartRef, costChartRef,
    selectedYear, chartDisplayType, barChartUnit, barChartMode, barChartShowLabel, costChartType,
    yearStatistics, totalPersonMonths, functionCountWithData, yearCount, averagePerYear, availableYears, developGroupStatistics,
    formatPercentage, getDisplayTypeLabel, initCharts, handleRefresh: () => loadData(true), refresh: () => loadData(),
  };
}
