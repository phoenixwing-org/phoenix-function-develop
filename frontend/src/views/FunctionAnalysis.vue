<template>
  <PhoenixPage title="人员需求分析" pfd-primary-id="analysis" :attributes-expanded="attributesExpanded" :attributes-width="320"
    config-key="function-analysis" @update:attributes-expanded="attributesExpanded = $event">
    <template #titleActions>
      <RefreshButton @click="handleRefresh" permission="function.view" />
    </template>

    <template #main>
      <div class="function-analysis">
        <!-- 按开发类型的人年分析 -->
        <div class="develop-group-analysis-section">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>按开发类型的人年分析</span>
                <div class="chart-controls">
                  <div class="year-selector">
                    <el-radio-group v-model="selectedYear" size="small" @change="updateDevelopGroupChart">
                      <el-radio-button :value="'all'">全部年份</el-radio-button>
                      <el-radio-button v-for="year in availableYears" :key="year" :value="String(year)">
                        {{ year }}年
                      </el-radio-button>
                    </el-radio-group>
                  </div>
                  <div class="chart-type-selector">
                    <el-radio-group v-model="chartDisplayType" size="small" @change="updateDevelopGroupChart">
                      <el-radio-button value="personYears">人年</el-radio-button>
                      <el-radio-button value="functionCount">功能数</el-radio-button>
                      <el-radio-button value="both">两者</el-radio-button>
                    </el-radio-group>
                  </div>
                </div>
              </div>
            </template>

            <el-row :gutter="8">
              <!-- 开发类型人年柱状图 -->
              <el-col :span="12">
                <div ref="developGroupChartRef" style="width: 100%; height: 400px;"></div>
              </el-col>

              <!-- 开发类型人年表格 -->
              <el-col :span="12">
                <el-table :data="developGroupStatistics" style="width: 100%" border>
                  <el-table-column prop="developGroup" label="开发类型" width="150" />
                  <el-table-column prop="personMonths" label="人月数" width="120" align="right">
                    <template #default="{ row }">
                      <span style="font-weight: bold; color: #409EFF;">{{ row.personMonths.toFixed(1) }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column prop="personYears" label="人年" width="120" align="right">
                    <template #default="{ row }">
                      <span style="font-weight: bold; color: #67C23A;">{{ row.personYears.toFixed(1) }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column prop="functionCount" label="功能数量" width="100" align="right" />
                  <el-table-column prop="percentage" label="占比" width="100" align="right">
                    <template #default="{ row }">
                      <span style="font-weight: bold; color: #606266;">
                        {{ formatPercentage(row.percentage) }}%
                      </span>
                    </template>
                  </el-table-column>
                </el-table>
              </el-col>
            </el-row>
          </el-card>
        </div>

        <el-divider />

        <div class="analysis-content">

          <!-- 图表区域 -->
          <div class="charts-section">
            <el-row :gutter="12">
              <!-- 柱状图 -->
              <el-col :span="12">
                <el-card>
                  <template #header>
                    <div class="chart-header">
                      <span>按年份统计（柱状图）</span>
                      <div class="chart-controls">
                        <el-radio-group v-model="barChartUnit" size="small" @change="updateBarChart">
                          <el-radio-button value="personMonths">人月</el-radio-button>
                          <el-radio-button value="personYears">人年</el-radio-button>
                        </el-radio-group>
                        <el-radio-group v-model="barChartMode" size="small" @change="updateBarChart">
                          <el-radio-button value="stack">堆叠</el-radio-button>
                          <el-radio-button value="group">分组</el-radio-button>
                        </el-radio-group>
                        <el-checkbox v-model="barChartShowLabel" size="small" @change="updateBarChart">
                          显示标签
                        </el-checkbox>
                      </div>
                    </div>
                  </template>
                  <div ref="barChartRef" style="width: 100%; height: 400px;"></div>
                </el-card>
              </el-col>

              <!-- 饼图 -->
              <el-col :span="12">
                <el-card>
                  <template #header>
                    <span>按年份分布（饼图）</span>
                  </template>
                  <div ref="pieChartRef" style="width: 100%; height: 400px;"></div>
                </el-card>
              </el-col>
            </el-row>
          </div>

          <el-divider />

          <!-- 费用分析图表和详细数据表格 -->
          <div class="cost-and-table-section">
            <el-row :gutter="12">
              <!-- 费用分析图表 -->
              <el-col :span="12">
                <el-card>
                  <template #header>
                    <div class="chart-header">
                      <span>按年份费用分析</span>
                      <div class="chart-controls">
                        <el-radio-group v-model="costChartType" size="small" @change="updateCostChart">
                          <el-radio-button value="bar">柱状图</el-radio-button>
                          <el-radio-button value="pie">饼图</el-radio-button>
                        </el-radio-group>
                      </div>
                    </div>
                  </template>
                  <div ref="costChartRef" style="width: 100%; height: 400px;"></div>
                </el-card>
              </el-col>

              <!-- 详细数据表格 -->
              <el-col :span="12">
                <el-card>
                  <template #header>
                    <span>按年份详细统计</span>
                  </template>
                  <el-table :data="yearStatistics" style="width: 100%">
                    <el-table-column prop="year" label="年份" width="120" />
                    <el-table-column prop="personMonths" label="人月数" width="150" align="right">
                      <template #default="{ row }">
                        <span style="font-weight: bold; color: #409EFF;">{{ row.personMonths.toFixed(1) }}</span>
                      </template>
                    </el-table-column>
                    <el-table-column prop="personYears" label="人年" width="120" align="right">
                      <template #default="{ row }">
                        <span style="font-weight: bold; color: #67C23A;">{{ (row.personMonths / 12).toFixed(1) }}</span>
                      </template>
                    </el-table-column>
                    <el-table-column prop="outsourceCostWan" label="费用（万元）" width="150" align="right">
                      <template #default="{ row }">
                        <span style="font-weight: bold; color: #E6A23C;">
                          {{ row.outsourceCostWan.toFixed(1) }}
                        </span>
                      </template>
                    </el-table-column>
                    <el-table-column prop="functionCount" label="功能数量" width="120" align="right" />
                    <el-table-column prop="percentage" label="占比" width="120" align="right">
                      <template #default="{ row }">
                        <span style="font-weight: bold; color: #606266;">
                          {{ formatPercentage(row.percentage) }}%
                        </span>
                      </template>
                    </el-table-column>
                  </el-table>
                </el-card>
              </el-col>
            </el-row>
          </div>
        </div>
      </div>
    </template>

    <template #attributes>
      <div class="attributes-panel">
        <h3>统计摘要</h3>
        <div class="stat-item">
          <span class="stat-label">总人月数：</span>
          <span class="stat-value">{{ totalPersonMonths.toFixed(1) }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">有数据功能数：</span>
          <span class="stat-value">{{ functionCountWithData }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">覆盖年份数：</span>
          <span class="stat-value">{{ yearCount }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">平均人月/年：</span>
          <span class="stat-value">{{ averagePerYear.toFixed(1) }}</span>
        </div>

        <el-divider />

        <h3>开发类型分析设置</h3>
        <div class="setting-item">
          <span class="setting-label">选中年份：</span>
          <el-tag size="small">{{ selectedYear === 'all' ? '全部年份' : `${selectedYear}年` }}</el-tag>
        </div>
        <div class="setting-item">
          <span class="setting-label">显示类型：</span>
          <el-tag size="small">{{ getDisplayTypeLabel(chartDisplayType) }}</el-tag>
        </div>

      </div>
    </template>
  </PhoenixPage>
</template>

<script setup lang="ts">
import { nextTick, watch } from 'vue';
import PhoenixPage from '../components/PhoenixPage.vue';
import RefreshButton from '../components/RefreshButton.vue';
import { useFunctionAnalysis } from './FunctionAnalysis';

const pfdProps = defineProps<{
  active?: boolean;
}>();

// 使用提取的业务逻辑
const {
  attributesExpanded,
  barChartRef,
  pieChartRef,
  developGroupChartRef,
  costChartRef,
  selectedYear,
  chartDisplayType,
  barChartUnit,
  barChartMode,
  barChartShowLabel,
  costChartType,
  yearStatistics,
  totalPersonMonths,
  functionCountWithData,
  yearCount,
  averagePerYear,
  availableYears,
  developGroupStatistics,
  formatPercentage,
  getDisplayTypeLabel,
  updateBarChart,
  updateDevelopGroupChart,
  updateCostChart,
  handleRefresh,
  refresh,
  initCharts,
} = useFunctionAnalysis();

watch(() => pfdProps.active, (pfdIsActive) => {
  if (!pfdIsActive) return;
  nextTick(() => initCharts());
}, { flush: 'post' });

// 暴露方法供父组件调用
defineExpose({
  refresh,
  initCharts,
});
</script>
<style scoped>
@import './FunctionAnalysis.css';
</style>
