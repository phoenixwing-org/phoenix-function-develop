<template>
  <PhoenixPage title="人员需求分析" :attributes-expanded="attributesExpanded" :attributes-width="320"
    config-key="function-analysis" @update:attributes-expanded="attributesExpanded = $event">
    <template #titleActions>
      <el-button v-if="hasPermission('function.view')" type="default" size="small" @click="handleRefresh" title="刷新">
        <el-icon>
          <Refresh />
        </el-icon>
        刷新
      </el-button>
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

          <!-- 详细数据表格 -->
          <div class="table-section">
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
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { Refresh } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useAnalysisStore } from '../stores/analysisStore';
import PhoenixPage from '../components/PhoenixPage.vue';
import { hasPermission } from '../utils/permission';
import * as echarts from 'echarts';

const functionStore = useFunctionStore();
const analysisStore = useAnalysisStore();
const attributesExpanded = ref(true);
const barChartRef = ref<HTMLDivElement>();
const pieChartRef = ref<HTMLDivElement>();
const developGroupChartRef = ref<HTMLDivElement>();
let barChart: echarts.ECharts | null = null;
let pieChart: echarts.ECharts | null = null;
let developGroupChart: echarts.ECharts | null = null;

// 从 store 恢复设置
const selectedYear = ref<string>(analysisStore.developGroupChart.selectedYear);
const chartDisplayType = ref<'personYears' | 'functionCount' | 'both'>(analysisStore.developGroupChart.displayType);
const barChartUnit = ref<'personMonths' | 'personYears'>(analysisStore.yearBarChart.unit);
const barChartMode = ref<'stack' | 'group'>(analysisStore.yearBarChart.mode);
const barChartShowLabel = ref(analysisStore.yearBarChart.showLabel);

// 按年份统计人月数
const yearStatistics = computed(() => {
  const yearMap = new Map<number, { personMonths: number; functionCount: number }>();

  functionStore.functionList.forEach(item => {
    if (item.targetYear && item.personMonths != null && item.personMonths > 0) {
      const year = item.targetYear;
      const current = yearMap.get(year) || { personMonths: 0, functionCount: 0 };
      current.personMonths += item.personMonths;
      current.functionCount += 1;
      yearMap.set(year, current);
    }
  });

  const total = Array.from(yearMap.values()).reduce((sum, item) => sum + item.personMonths, 0);

  return Array.from(yearMap.entries())
    .map(([year, data]) => ({
      year,
      personMonths: data.personMonths,
      personYears: data.personMonths / 12, // 人年 = 人月/12
      functionCount: data.functionCount,
      percentage: total > 0 ? (data.personMonths / total) * 100 : 0,
    }))
    .sort((a, b) => a.year - b.year);
});

// 总人月数
const totalPersonMonths = computed(() => {
  return yearStatistics.value.reduce((sum, item) => sum + item.personMonths, 0);
});

// 有数据的功能数
const functionCountWithData = computed(() => {
  return functionStore.functionList.filter(item =>
    item.personMonths != null && item.personMonths > 0
  ).length;
});

// 覆盖年份数
const yearCount = computed(() => {
  return yearStatistics.value.length;
});

// 平均人月/年
const averagePerYear = computed(() => {
  return yearCount.value > 0 ? totalPersonMonths.value / yearCount.value : 0;
});

// 可用的年份列表
const availableYears = computed(() => {
  const years = new Set<number>();
  functionStore.functionList.forEach(item => {
    if (item.targetYear) {
      years.add(item.targetYear);
    }
  });
  return Array.from(years).sort((a, b) => a - b);
});

// 按开发类型统计人年数（根据选中的年份筛选）
const developGroupStatistics = computed(() => {
  const developGroupMap = new Map<string, { personMonths: number; functionCount: number }>();

  functionStore.functionList.forEach(item => {
    // 筛选条件：有开发类型、有人月数、符合选中年份
    if (item.developGroup && item.personMonths != null && item.personMonths > 0) {
      // 如果选择了特定年份，只统计该年份的数据
      if (selectedYear.value !== 'all' && item.targetYear !== Number(selectedYear.value)) {
        return;
      }
      // 如果选择了全部年份，统计所有有目标年份的数据
      if (selectedYear.value === 'all' && !item.targetYear) {
        return;
      }

      const group = item.developGroup;
      const current = developGroupMap.get(group) || { personMonths: 0, functionCount: 0 };
      current.personMonths += item.personMonths;
      current.functionCount += 1;
      developGroupMap.set(group, current);
    }
  });

  const total = Array.from(developGroupMap.values()).reduce((sum, item) => sum + item.personMonths, 0);

  return Array.from(developGroupMap.entries())
    .map(([developGroup, data]) => ({
      developGroup,
      personMonths: data.personMonths,
      personYears: data.personMonths / 12, // 人年 = 人月/12
      functionCount: data.functionCount,
      percentage: total > 0 ? (data.personMonths / total) * 100 : 0,
    }))
    .sort((a, b) => b.personYears - a.personYears); // 按人年数降序排列
});

// 格式化占比（保留1位小数或整数）
const formatPercentage = (percentage: number): string => {
  if (Number.isInteger(percentage)) {
    return percentage.toString();
  }
  return percentage.toFixed(1);
};

// 获取显示类型标签
const getDisplayTypeLabel = (type: 'personYears' | 'functionCount' | 'both'): string => {
  const labelMap = {
    'personYears': '人年',
    'functionCount': '功能数',
    'both': '两者',
  };
  return labelMap[type] || type;
};

// 按年份和开发分组统计数据
const yearDevelopGroupStatistics = computed(() => {
  const yearGroupMap = new Map<string, Map<string, number>>();
  const developGroups = new Set<string>();

  functionStore.functionList.forEach(item => {
    if (item.targetYear && item.developGroup && item.personMonths != null && item.personMonths > 0) {
      const year = item.targetYear.toString();
      const group = item.developGroup;
      const value = barChartUnit.value === 'personMonths' ? item.personMonths : item.personMonths / 12;

      if (!yearGroupMap.has(year)) {
        yearGroupMap.set(year, new Map());
      }
      const groupMap = yearGroupMap.get(year)!;
      const current = groupMap.get(group) || 0;
      groupMap.set(group, current + value);
      developGroups.add(group);
    }
  });

  const sortedYears = Array.from(yearGroupMap.keys()).sort((a, b) => parseInt(a) - parseInt(b));
  const sortedGroups = Array.from(developGroups).sort();

  return {
    years: sortedYears,
    groups: sortedGroups,
    data: sortedGroups.map((group: string) => ({
      name: group,
      type: 'bar',
      stack: barChartMode.value === 'stack' ? 'total' : undefined,
      data: sortedYears.map((year: string) => {
        const groupMap = yearGroupMap.get(year);
        return groupMap?.get(group) || 0;
      }),
      label: {
        // 堆叠模式下，如果显示标签，只显示总数，不显示各分段标签
        show: barChartShowLabel.value && barChartMode.value !== 'stack',
        position: 'top',
        formatter: (params: any) => {
          if (params?.value != null && typeof params.value === 'number' && params.value > 0) {
            return params.value.toFixed(1);
          }
          return '';
        },
      },
    })),
  };
});

// 初始化柱状图
const initBarChart = () => {
  if (!barChartRef.value) return;

  if (barChart) {
    // 移除之前的事件监听器
    barChart.off('legendselectchanged');
    barChart.dispose();
  }

  barChart = echarts.init(barChartRef.value);

  const stats = yearDevelopGroupStatistics.value;
  const unitLabel = barChartUnit.value === 'personMonths' ? '人月' : '人年';
  const unitName = barChartUnit.value === 'personMonths' ? '人月数' : '人年数';

  // 生成颜色映射（为每个开发分组分配颜色）
  const colors = [
    '#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399',
    '#9C27B0', '#FF9800', '#00BCD4', '#8BC34A', '#FF5722',
  ];
  const groupColors = new Map<string, string>();
  stats.groups.forEach((group, index) => {
    const color = colors[index % colors.length];
    if (color) {
      groupColors.set(group, color);
    }
  });

  // 计算每个年份的总数（用于堆叠模式的总数标签）
  const yearTotals = stats.years.map((year: string) => {
    const yearIndex = stats.years.indexOf(year);
    return stats.data.reduce((sum, series) => {
      const value = series.data[yearIndex] || 0;
      return sum + value;
    }, 0);
  });

  // 在堆叠模式下，只在最后一个系列（最顶部）显示总数标签
  const seriesData = stats.data.map((series, index) => {
    const color = groupColors.get(series.name);
    const isLastSeries = index === stats.data.length - 1;
    
    return {
      ...series,
      itemStyle: {
        color: color || '#409EFF',
      },
      // 堆叠模式下，只在最后一个系列显示总数标签
      label: barChartMode.value === 'stack' && barChartShowLabel.value && isLastSeries ? {
        show: true,
        position: 'top',
        formatter: (params: any) => {
          if (params?.dataIndex != null) {
            const total = yearTotals[params.dataIndex];
            if (total != null && total > 0) {
              return total.toFixed(1);
            }
          }
          return '';
        },
        fontSize: 12,
        fontWeight: 'bold',
        color: '#303133',
      } : (barChartMode.value === 'group' && barChartShowLabel.value ? {
        show: true,
        position: 'top',
        formatter: (params: any) => {
          if (params?.value != null && typeof params.value === 'number' && params.value > 0) {
            return params.value.toFixed(1);
          }
          return '';
        },
      } : { show: false }),
    };
  });

  const option = {
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        if (!Array.isArray(params)) {
          return '';
        }
        let result = `${params[0]?.name || ''}年<br/>`;
        let total = 0;
        params.forEach((param: any) => {
          if (param && param.value != null && param.value > 0) {
            result += `${param.seriesName}: ${param.value.toFixed(2)}${unitLabel}<br/>`;
            total += param.value;
          }
        });
        if (params.length > 1) {
          result += `总计: ${total.toFixed(2)}${unitLabel}`;
        }
        return result;
      },
    },
    legend: {
      data: stats.groups,
      top: 10,
      selected: (() => {
        // 从 store 恢复选中的分组状态
        const selectedMap: Record<string, boolean> = {};
        if (analysisStore.yearBarChart.selectedDevelopGroups.length > 0) {
          // 如果 store 中有保存的选中状态，使用它
          stats.groups.forEach(group => {
            selectedMap[group] = analysisStore.yearBarChart.selectedDevelopGroups.includes(group);
          });
        } else {
          // 如果没有保存的状态，默认全部选中
          stats.groups.forEach(group => {
            selectedMap[group] = true;
          });
        }
        return selectedMap;
      })(),
    },
    xAxis: {
      type: 'category',
      data: stats.years,
      name: '年份',
      axisLabel: {
        rotate: 45,
      },
    },
    yAxis: {
      type: 'value',
      name: unitName,
    },
    series: seriesData,
    grid: {
      left: '10%',
      right: '10%',
      bottom: '15%',
      top: barChartShowLabel.value ? '20%' : '15%',
      containLabel: true,
    },
  };

  barChart.setOption(option);

  // 监听图例点击事件，保存选中的分组
  barChart.on('legendselectchanged', (params: any) => {
    if (params && params.selected) {
      const selectedGroups = Object.keys(params.selected).filter(
        key => params.selected[key] === true
      );
      analysisStore.updateYearBarChartSettings({
        selectedDevelopGroups: selectedGroups,
      });
    }
  });
};

// 更新柱状图（切换单位时调用）
const updateBarChart = () => {
  // 保存设置到 store
  analysisStore.updateYearBarChartSettings({
    unit: barChartUnit.value,
    mode: barChartMode.value,
    showLabel: barChartShowLabel.value,
  });
  initBarChart();
};

// 初始化饼图
const initPieChart = () => {
  if (!pieChartRef.value) return;

  if (pieChart) {
    pieChart.dispose();
  }

  pieChart = echarts.init(pieChartRef.value);

  const data = yearStatistics.value.map(item => ({
    value: item.personMonths,
    name: `${item.year}年`,
  }));

  const option = {
    title: {
      text: '按年份分布',
      left: 'center',
      textStyle: {
        fontSize: 16,
      },
    },
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        if (!params || params.value == null) {
          return '';
        }
        const value = typeof params.value === 'number' ? params.value.toFixed(1) : params.value;
        const percent = params.percent != null ? params.percent : 0;
        return `${params.name || ''}<br/>人月数: ${value}<br/>占比: ${percent}%`;
      },
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      top: 'middle',
    },
    series: [
      {
        name: '人月数',
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2,
        },
        label: {
          show: true,
          formatter: '{b}: {c} ({d}%)',
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold',
          },
        },
        data,
      },
    ],
  };

  pieChart.setOption(option);
};

// 初始化开发类型人年分析图表
const initDevelopGroupChart = () => {
  if (!developGroupChartRef.value) return;

  if (developGroupChart) {
    developGroupChart.dispose();
  }

  developGroupChart = echarts.init(developGroupChartRef.value);

  const developGroups = developGroupStatistics.value.map(item => item.developGroup);
  const personYears = developGroupStatistics.value.map(item => item.personYears);
  const functionCounts = developGroupStatistics.value.map(item => item.functionCount);

  // 根据显示类型决定标题和系列
  let titleText = '';
  let yAxisName = '';
  let series: any[] = [];

  if (chartDisplayType.value === 'personYears') {
    titleText = selectedYear.value === 'all'
      ? '各开发类型人年统计（全部年份）'
      : `各开发类型人年统计（${selectedYear.value}年）`;
    yAxisName = '人年';
    series = [
      {
        name: '人年',
        type: 'bar',
        data: personYears,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#95d475' },
            { offset: 0.5, color: '#67c23a' },
            { offset: 1, color: '#529b2e' },
          ]),
        },
        label: {
          show: true,
          position: 'top',
          formatter: (params: any) => {
            if (params?.value != null && typeof params.value === 'number') {
              return params.value.toFixed(1);
            }
            return '';
          },
        },
      },
    ];
  } else if (chartDisplayType.value === 'functionCount') {
    titleText = selectedYear.value === 'all'
      ? '各开发类型功能数统计（全部年份）'
      : `各开发类型功能数统计（${selectedYear.value}年）`;
    yAxisName = '功能数';
    series = [
      {
        name: '功能数',
        type: 'bar',
        data: functionCounts,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#a0cfff' },
            { offset: 0.5, color: '#409eff' },
            { offset: 1, color: '#337ecc' },
          ]),
        },
        label: {
          show: true,
          position: 'top',
          formatter: (params: any) => {
            if (params?.value != null) {
              return params.value.toString();
            }
            return '';
          },
        },
      },
    ];
  } else {
    // 两者都显示
    titleText = selectedYear.value === 'all'
      ? '各开发类型统计（全部年份）'
      : `各开发类型统计（${selectedYear.value}年）`;
    yAxisName = '';
    series = [
      {
        name: '人年',
        type: 'bar',
        data: personYears,
        yAxisIndex: 0,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#95d475' },
            { offset: 0.5, color: '#67c23a' },
            { offset: 1, color: '#529b2e' },
          ]),
        },
        label: {
          show: true,
          position: 'top',
          formatter: (params: any) => {
            if (params?.value != null && typeof params.value === 'number') {
              return params.value.toFixed(1);
            }
            return '';
          },
        },
      },
      {
        name: '功能数',
        type: 'bar',
        data: functionCounts,
        yAxisIndex: 1,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#a0cfff' },
            { offset: 0.5, color: '#409eff' },
            { offset: 1, color: '#337ecc' },
          ]),
        },
        label: {
          show: true,
          position: 'top',
          formatter: (params: any) => {
            if (params?.value != null) {
              return params.value.toString();
            }
            return '';
          },
        },
      },
    ];
  }

  const option: any = {
    title: {
      text: titleText,
      left: 'center',
      textStyle: {
        fontSize: 16,
      },
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        if (Array.isArray(params)) {
          // 双柱状图
          if (!params[0] || params[0].dataIndex == null) {
            return '';
          }
          const personYearData = params.find((p: any) => p.seriesName === '人年');
          const functionCountData = params.find((p: any) => p.seriesName === '功能数');
          const item = developGroupStatistics.value[params[0].dataIndex];
          if (!item) {
            return '';
          }
          let result = `${params[0].name || ''}<br/>`;
          if (personYearData && personYearData.value != null) {
            result += `人年: ${personYearData.value.toFixed(1)}<br/>`;
          }
          if (functionCountData && functionCountData.value != null) {
            result += `功能数: ${functionCountData.value}<br/>`;
          }
          result += `人月: ${item.personMonths.toFixed(1)}`;
          return result;
        } else {
          // 单柱状图
          const data = params;
          if (!data || data.dataIndex == null) {
            return '';
          }
          const item = developGroupStatistics.value[data.dataIndex];
          if (!item) {
            return '';
          }
          const valueStr = data.value != null
            ? (data.value.toFixed ? data.value.toFixed(1) : String(data.value))
            : '0';
          return `${data.name || ''}<br/>${data.seriesName || ''}: ${valueStr}<br/>人月: ${item.personMonths.toFixed(1)}<br/>功能数: ${item.functionCount}`;
        }
      },
    },
    legend: {
      data: chartDisplayType.value === 'both' ? ['人年', '功能数'] : [chartDisplayType.value === 'personYears' ? '人年' : '功能数'],
      top: 30,
    },
    xAxis: {
      type: 'category',
      data: developGroups,
      name: '开发类型',
      axisLabel: {
        rotate: 45,
      },
    },
    yAxis: chartDisplayType.value === 'both' ? [
      {
        type: 'value',
        name: '人年',
        position: 'left',
        axisLabel: {
          formatter: '{value}',
        },
      },
      {
        type: 'value',
        name: '功能数',
        position: 'right',
        axisLabel: {
          formatter: '{value}',
        },
      },
    ] : {
      type: 'value',
      name: yAxisName,
    },
    series,
    grid: {
      left: '10%',
      right: chartDisplayType.value === 'both' ? '10%' : '10%',
      bottom: '20%',
      top: '20%',
      containLabel: true,
    },
  };

  developGroupChart.setOption(option);
};

// 更新开发类型图表
const updateDevelopGroupChart = () => {
  // 保存设置到 store（每次更新时都保存）
  analysisStore.updateDevelopGroupChartSettings({
    selectedYear: selectedYear.value,
    displayType: chartDisplayType.value,
  });
  nextTick(() => {
    if (!developGroupChartRef.value) return;

    if (developGroupChartRef.value.clientWidth === 0 || developGroupChartRef.value.clientHeight === 0) {
      setTimeout(() => {
        if (developGroupChartRef.value && developGroupChartRef.value.clientWidth > 0) {
          initDevelopGroupChart();
        }
      }, 100);
      return;
    }

    initDevelopGroupChart();
  });
};

// 刷新图表
const updateCharts = () => {
  nextTick(() => {
    // 确保 DOM 元素已经渲染且有尺寸
    if (!barChartRef.value || !pieChartRef.value) {
      return;
    }

    // 检查元素是否有尺寸
    if (barChartRef.value.clientWidth === 0 || barChartRef.value.clientHeight === 0) {
      // 如果还没有尺寸，延迟初始化
      setTimeout(() => {
        if (barChartRef.value && barChartRef.value.clientWidth > 0) {
          initBarChart();
        }
        if (pieChartRef.value && pieChartRef.value.clientWidth > 0) {
          initPieChart();
        }
      }, 100);
      return;
    }

    initBarChart();
    initPieChart();
    updateDevelopGroupChart();
  });
};

// 刷新数据
const handleRefresh = () => {
  updateCharts();
};

// 暴露方法供父组件调用
defineExpose({
  refresh: handleRefresh,
  initCharts: updateCharts, // 暴露初始化方法
});

// 是否已初始化
const isInitialized = ref(false);

// 监听数据变化（仅在已初始化后）
watch(
  () => functionStore.functionList.length,
  () => {
    if (isInitialized.value) {
      updateCharts();
    }
  }
);

// 监听组件是否可见（使用 Intersection Observer 或通过 props）
const props = defineProps<{
  active?: boolean;
}>();

// 监听 active 变化，当 tab 激活时才初始化
watch(
  () => props.active,
  (isActive, wasActive) => {
    // 只在从非激活变为激活时初始化，避免重复
    if (isActive && wasActive === false && !isInitialized.value) {
      // 延迟初始化，确保 DOM 已渲染
      setTimeout(() => {
        if (!isInitialized.value) { // 再次检查，避免重复初始化
          try {
            updateCharts();
            isInitialized.value = true;
          } catch (error) {
            console.error('图表初始化错误:', error);
          }
        }
      }, 300);
    } else if (isActive && isInitialized.value) {
      // 如果已经初始化且激活，只需要更新数据
      try {
        updateCharts();
      } catch (error) {
        console.error('图表更新错误:', error);
      }
    }
  },
  { immediate: false }
);

// 监听窗口大小变化
const handleResize = () => {
  if (isInitialized.value) {
    try {
      barChart?.resize();
      pieChart?.resize();
      developGroupChart?.resize();
    } catch (error) {
      console.error('图表resize错误:', error);
    }
  }
};

// 监听选中年份变化
watch(selectedYear, () => {
  if (isInitialized.value) {
    updateDevelopGroupChart();
  }
});

// 监听图表显示类型变化
watch(chartDisplayType, () => {
  if (isInitialized.value) {
    updateDevelopGroupChart();
  }
});

// 监听开发类型统计数据变化
watch(
  () => developGroupStatistics.value.length,
  () => {
    if (isInitialized.value) {
      updateDevelopGroupChart();
    }
  }
);

// 监听图表设置变化，自动保存到 store
watch([barChartUnit, barChartMode, barChartShowLabel], () => {
  if (isInitialized.value) {
    analysisStore.updateYearBarChartSettings({
      unit: barChartUnit.value,
      mode: barChartMode.value,
      showLabel: barChartShowLabel.value,
    });
  }
});

onMounted(() => {
  // 如果组件挂载时已经是激活状态，初始化图表（只执行一次）
  if (props.active && !isInitialized.value) {
    setTimeout(() => {
      try {
        updateCharts();
        isInitialized.value = true;
      } catch (error) {
        console.error('组件挂载时图表初始化错误:', error);
      }
    }, 300);
  }

  window.addEventListener('resize', handleResize);
});

// 清理函数
onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  // 销毁图表实例
  barChart?.dispose();
  pieChart?.dispose();
  developGroupChart?.dispose();
  barChart = null;
  pieChart = null;
  developGroupChart = null;
});
</script>

<style scoped>
.function-analysis {
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
}

/* .analysis-content 的 padding 已由 .phoenix-main 提供，不需要重复 */

/* 减少卡片内边距 */
.function-analysis :deep(.el-card) {
  margin-bottom: 12px;
}

.function-analysis :deep(.el-card__header) {
  padding: 12px 16px;
}

.function-analysis :deep(.el-card__body) {
  padding: 16px;
}

/* 减少分隔线间距 */
.function-analysis :deep(.el-divider) {
  margin: 12px 0;
}

/* 减少行间距（gutter 已改为 12，这里对应调整） */
.function-analysis :deep(.el-row) {
  margin-left: -6px !important;
  margin-right: -6px !important;
}

.function-analysis :deep(.el-col) {
  padding-left: 6px !important;
  padding-right: 6px !important;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.summary-section {
  margin-bottom: 12px;
}

.charts-section {
  margin-bottom: 12px;
}

.table-section {
  margin-top: 12px;
}

.develop-group-analysis-section {
  margin-bottom: 12px;
}

.chart-controls {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.year-selector {
  display: flex;
  align-items: center;
  gap: 10px;
}

.chart-type-selector {
  display: flex;
  align-items: center;
  gap: 10px;
}

.attributes-panel {
  width: 100%;
  min-width: fit-content;
}

.attributes-panel h3 {
  margin: 0 0 15px 0;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding: 8px 0;
}

.stat-label {
  font-size: 13px;
  color: #606266;
}

.stat-value {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  padding: 8px 0;
}

.setting-label {
  font-size: 13px;
  color: #606266;
  margin-right: 10px;
}

.attributes-panel .el-button {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 0 !important;
}

.attributes-panel .el-button .el-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

.attributes-panel .el-button span {
  flex: 1;
  text-align: left;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-header span {
  font-weight: 500;
}
</style>
