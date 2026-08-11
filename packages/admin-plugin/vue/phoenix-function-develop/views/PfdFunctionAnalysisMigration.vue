<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <PnwPageLayout title="人员需求分析">
    <template #actions>
      <PfdRefreshButton :loading="loading" @click="handleRefresh" />
    </template>

    <div class="function-analysis" v-loading="loading">
      <section class="develop-group-analysis-section">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>按开发类型的人年分析</span>
              <div class="chart-controls">
                <div class="year-selector">
                  <el-radio-group v-model="selectedYear" size="small">
                    <el-radio-button value="all">全部年份</el-radio-button>
                    <el-radio-button v-for="year in availableYears" :key="year" :value="String(year)">{{ year }}年</el-radio-button>
                  </el-radio-group>
                </div>
                <div class="chart-type-selector">
                  <el-radio-group v-model="chartDisplayType" size="small">
                    <el-radio-button value="personYears">人年</el-radio-button>
                    <el-radio-button value="functionCount">功能数</el-radio-button>
                    <el-radio-button value="both">两者</el-radio-button>
                  </el-radio-group>
                </div>
              </div>
            </div>
          </template>
          <el-row :gutter="8">
            <el-col :span="12"><div ref="developGroupChartRef" class="pfd-analysis-chart" /></el-col>
            <el-col :span="12">
              <el-table :data="developGroupStatistics" style="width: 100%" border>
                <el-table-column prop="developGroup" label="开发类型" width="150" />
                <el-table-column prop="personMonths" label="人月数" width="120" align="right"><template #default="{ row }"><span class="pfd-value-blue">{{ row.personMonths.toFixed(1) }}</span></template></el-table-column>
                <el-table-column prop="personYears" label="人年" width="120" align="right"><template #default="{ row }"><span class="pfd-value-green">{{ row.personYears.toFixed(1) }}</span></template></el-table-column>
                <el-table-column prop="functionCount" label="功能数量" width="100" align="right" />
                <el-table-column prop="percentage" label="占比" width="100" align="right"><template #default="{ row }"><span class="pfd-value-neutral">{{ formatPercentage(row.percentage) }}%</span></template></el-table-column>
              </el-table>
            </el-col>
          </el-row>
        </el-card>
      </section>

      <el-divider />
      <section class="analysis-content">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-card>
              <template #header><div class="chart-header"><span>按年份统计（柱状图）</span><div class="chart-controls"><el-radio-group v-model="barChartUnit" size="small"><el-radio-button value="personMonths">人月</el-radio-button><el-radio-button value="personYears">人年</el-radio-button></el-radio-group><el-radio-group v-model="barChartMode" size="small"><el-radio-button value="stack">堆叠</el-radio-button><el-radio-button value="group">分组</el-radio-button></el-radio-group><el-checkbox v-model="barChartShowLabel" size="small">显示标签</el-checkbox></div></div></template>
              <div ref="barChartRef" class="pfd-analysis-chart" />
            </el-card>
          </el-col>
          <el-col :span="12"><el-card><template #header><span>按年份分布（饼图）</span></template><div ref="pieChartRef" class="pfd-analysis-chart" /></el-card></el-col>
        </el-row>
      </section>

      <el-divider />
      <section class="cost-and-table-section">
        <el-row :gutter="12">
          <el-col :span="12"><el-card><template #header><div class="chart-header"><span>按年份费用分析</span><div class="chart-controls"><el-radio-group v-model="costChartType" size="small"><el-radio-button value="bar">柱状图</el-radio-button><el-radio-button value="pie">饼图</el-radio-button></el-radio-group></div></div></template><div ref="costChartRef" class="pfd-analysis-chart" /></el-card></el-col>
          <el-col :span="12">
            <el-card>
              <template #header><span>按年份详细统计</span></template>
              <el-table :data="yearStatistics" style="width: 100%">
                <el-table-column prop="year" label="年份" width="120" />
                <el-table-column prop="personMonths" label="人月数" width="150" align="right"><template #default="{ row }"><span class="pfd-value-blue">{{ row.personMonths.toFixed(1) }}</span></template></el-table-column>
                <el-table-column prop="personYears" label="人年" width="120" align="right"><template #default="{ row }"><span class="pfd-value-green">{{ row.personYears.toFixed(1) }}</span></template></el-table-column>
                <el-table-column prop="outsourceCostWan" label="费用（万元）" width="150" align="right"><template #default="{ row }"><span class="pfd-value-orange">{{ row.outsourceCostWan.toFixed(1) }}</span></template></el-table-column>
                <el-table-column prop="functionCount" label="功能数量" width="120" align="right" />
                <el-table-column prop="percentage" label="占比" width="120" align="right"><template #default="{ row }"><span class="pfd-value-neutral">{{ formatPercentage(row.percentage) }}%</span></template></el-table-column>
              </el-table>
            </el-card>
          </el-col>
        </el-row>
      </section>
    </div>
  </PnwPageLayout>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { PnwPageLayout } from 'phoenix-wing';
import PfdFunctionAnalysisPrimary from '../components/PfdFunctionAnalysisPrimary.vue';
import PfdRefreshButton from '../components/PfdRefreshButton.vue';
import { usePfdPagePrimaryContribution } from '../shell/PfdPrimaryContributions';
import { usePfdFunctionAnalysis } from './PfdFunctionAnalysisController';

const pfdAnalysisPrimarySections = reactive({ summary: true, develop: true, charts: true });
const {
  loading, barChartRef, pieChartRef, developGroupChartRef, costChartRef,
  selectedYear, chartDisplayType, barChartUnit, barChartMode, barChartShowLabel, costChartType,
  yearStatistics, totalPersonMonths, functionCountWithData, yearCount, averagePerYear, availableYears, developGroupStatistics, formatPercentage, handleRefresh,
} = usePfdFunctionAnalysis();

usePfdPagePrimaryContribution('/function-develop/analysis', {
  component: PfdFunctionAnalysisPrimary,
  props: { model: { sections: pfdAnalysisPrimarySections, selectedYear, availableYears, chartDisplayType, barChartUnit, barChartMode, barChartShowLabel, costChartType, totalPersonMonths, functionCountWithData, yearCount, averagePerYear } },
});
</script>

<style scoped>
.function-analysis { height: 100%; overflow-y: auto; overflow-x: hidden; }
.function-analysis :deep(.el-card) { margin-bottom: 12px; }
.function-analysis :deep(.el-card__header) { padding: 12px 16px; }
.function-analysis :deep(.el-card__body) { padding: 16px; }
.function-analysis :deep(.el-divider) { margin: 12px 0; }
.function-analysis :deep(.el-row) { margin-left: -6px !important; margin-right: -6px !important; }
.function-analysis :deep(.el-col) { padding-left: 6px !important; padding-right: 6px !important; }
.pfd-analysis-chart { width: 100%; height: 400px; }
.card-header,.chart-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.chart-header > span { font-weight: 500; }
.chart-controls { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
.year-selector,.chart-type-selector { display: flex; align-items: center; gap: 10px; }
.pfd-value-blue { font-weight: bold; color: var(--el-color-primary); }
.pfd-value-green { font-weight: bold; color: var(--el-color-success); }
.pfd-value-orange { font-weight: bold; color: var(--el-color-warning); }
.pfd-value-neutral { font-weight: bold; color: var(--el-text-color-regular); }
@media (max-width: 720px) {
  .function-analysis :deep(.el-col) { width: 100%; max-width: 100%; flex-basis: 100%; }
  .card-header,.chart-header { align-items: flex-start; flex-direction: column; }
}
</style>
