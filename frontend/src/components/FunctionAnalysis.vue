<template>
  <div class="function-analysis">
    <el-card class="analysis-card">
      <template #header>
        <div class="card-header">
          <span>人员需求分析</span>
          <el-button link type="primary" @click="handleRefresh">
            <el-icon><Refresh /></el-icon>
            刷新数据
          </el-button>
        </div>
      </template>
      
      <div class="analysis-content">
        <!-- 统计摘要 -->
        <div class="summary-section">
          <el-row :gutter="20">
            <el-col :span="6">
              <el-statistic title="总人月数" :value="totalPersonMonths" :precision="1">
                <template #suffix>
                  <span style="font-size: 14px">人月</span>
                </template>
              </el-statistic>
            </el-col>
            <el-col :span="6">
              <el-statistic title="有数据的功能数" :value="functionCountWithData">
                <template #suffix>
                  <span style="font-size: 14px">个</span>
                </template>
              </el-statistic>
            </el-col>
            <el-col :span="6">
              <el-statistic title="覆盖年份数" :value="yearCount">
                <template #suffix>
                  <span style="font-size: 14px">年</span>
                </template>
              </el-statistic>
            </el-col>
            <el-col :span="6">
              <el-statistic title="平均人月/年" :value="averagePerYear" :precision="1">
                <template #suffix>
                  <span style="font-size: 14px">人月</span>
                </template>
              </el-statistic>
            </el-col>
          </el-row>
        </div>

        <el-divider />

        <!-- 图表区域 -->
        <div class="charts-section">
          <el-row :gutter="20">
            <!-- 柱状图 -->
            <el-col :span="12">
              <el-card>
                <template #header>
                  <span>按年份统计（柱状图）</span>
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
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue';
import { Refresh } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import type { FunctionItem } from '../api/data';
import * as echarts from 'echarts';

const functionStore = useFunctionStore();
const barChartRef = ref<HTMLDivElement>();
const pieChartRef = ref<HTMLDivElement>();
let barChart: echarts.ECharts | null = null;
let pieChart: echarts.ECharts | null = null;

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

// 获取进度条颜色
const getProgressColor = (percentage: number): string => {
  if (percentage >= 30) return '#67C23A';
  if (percentage >= 15) return '#E6A23C';
  return '#F56C6C';
};

// 格式化占比（保留1位小数或整数）
const formatPercentage = (percentage: number): string => {
  if (Number.isInteger(percentage)) {
    return percentage.toString();
  }
  return percentage.toFixed(1);
};

// 初始化柱状图
const initBarChart = () => {
  if (!barChartRef.value) return;
  
  if (barChart) {
    barChart.dispose();
  }
  
  barChart = echarts.init(barChartRef.value);
  
  const years = yearStatistics.value.map(item => item.year.toString());
  const personMonths = yearStatistics.value.map(item => item.personMonths);
  
  const option = {
    title: {
      text: '按年份统计人月数',
      left: 'center',
      textStyle: {
        fontSize: 16,
      },
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        const data = params[0];
        return `${data.name}年<br/>人月数: ${data.value.toFixed(1)}`;
      },
    },
    xAxis: {
      type: 'category',
      data: years,
      name: '年份',
      axisLabel: {
        rotate: 45,
      },
    },
    yAxis: {
      type: 'value',
      name: '人月数',
    },
    series: [
      {
        name: '人月数',
        type: 'bar',
        data: personMonths,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#83bff6' },
            { offset: 0.5, color: '#188df0' },
            { offset: 1, color: '#188df0' },
          ]),
        },
        label: {
          show: true,
          position: 'top',
          formatter: (params: any) => params.value.toFixed(1),
        },
      },
    ],
    grid: {
      left: '10%',
      right: '10%',
      bottom: '15%',
      top: '15%',
      containLabel: true,
    },
  };
  
  barChart.setOption(option);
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
        return `${params.name}<br/>人月数: ${params.value.toFixed(1)}<br/>占比: ${params.percent}%`;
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
  
  // 监听窗口大小变化
  const handleResize = () => {
    if (isInitialized.value) {
      try {
        barChart?.resize();
        pieChart?.resize();
      } catch (error) {
        console.error('图表resize错误:', error);
      }
    }
  };
  
  window.addEventListener('resize', handleResize);
  
  // 清理函数
  return () => {
    window.removeEventListener('resize', handleResize);
  };
});
</script>

<style scoped>
.function-analysis {
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
}

.analysis-card {
  min-height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.analysis-content {
  padding: 20px;
}

.summary-section {
  margin-bottom: 20px;
}

.charts-section {
  margin-bottom: 20px;
}

.table-section {
  margin-top: 20px;
}
</style>

