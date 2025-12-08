/**
 * FunctionAnalysis 业务逻辑
 * 从 FunctionAnalysis.vue 中提取的业务逻辑
 */

import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';
import { useFunctionStore } from '../stores/functionStore';
import { useAnalysisStore } from '../stores/analysisStore';
import * as echarts from 'echarts';

export function useFunctionAnalysis() {
  const functionStore = useFunctionStore();
  const analysisStore = useAnalysisStore();
  const attributesExpanded = ref(true);
  const barChartRef = ref<HTMLDivElement>();
  const pieChartRef = ref<HTMLDivElement>();
  const developGroupChartRef = ref<HTMLDivElement>();
  let barChart: echarts.ECharts | null = null;
  let pieChart: echarts.ECharts | null = null;
  let developGroupChart: echarts.ECharts | null = null;
  const costChartRef = ref<HTMLDivElement>();
  let costChart: echarts.ECharts | null = null;
  const costChartType = ref<'bar' | 'pie'>('bar'); // 费用图表类型：柱状图或饼图

  // 从 store 恢复设置
  const selectedYear = ref<string>(analysisStore.developGroupChart.selectedYear);
  const chartDisplayType = ref<'personYears' | 'functionCount' | 'both'>(analysisStore.developGroupChart.displayType);
  const barChartUnit = ref<'personMonths' | 'personYears'>(analysisStore.yearBarChart.unit);
  const barChartMode = ref<'stack' | 'group'>(analysisStore.yearBarChart.mode);
  const barChartShowLabel = ref(analysisStore.yearBarChart.showLabel);

  // 按年份统计人月数和费用
  const yearStatistics = computed(() => {
    const yearMap = new Map<number, { personMonths: number; functionCount: number; outsourceCost: number }>();

    functionStore.functionList.forEach(item => {
      if (item.targetYear) {
        const year = item.targetYear;
        const current = yearMap.get(year) || { personMonths: 0, functionCount: 0, outsourceCost: 0 };
        
        // 统计人月数（只统计有值的）
        if (item.personMonths != null && item.personMonths > 0) {
          current.personMonths += item.personMonths;
        }
        
        // 统计费用（只统计有值的）
        if (item.outsourceCost != null && item.outsourceCost > 0) {
          current.outsourceCost += item.outsourceCost;
        }
        
        // 功能数：只要有人月数或费用，就计入功能数（每个功能只计一次）
        if ((item.personMonths != null && item.personMonths > 0) || 
            (item.outsourceCost != null && item.outsourceCost > 0)) {
          current.functionCount += 1;
        }
        
        yearMap.set(year, current);
      }
    });

    const totalPersonMonths = Array.from(yearMap.values()).reduce((sum, item) => sum + item.personMonths, 0);
    const totalCost = Array.from(yearMap.values()).reduce((sum, item) => sum + item.outsourceCost, 0);

    return Array.from(yearMap.entries())
      .map(([year, data]) => ({
        year,
        personMonths: data.personMonths,
        personYears: data.personMonths / 12, // 人年 = 人月/12
        functionCount: data.functionCount,
        outsourceCost: data.outsourceCost, // 费用（元）
        outsourceCostWan: data.outsourceCost / 10000, // 费用（万元）
        percentage: totalPersonMonths > 0 ? (data.personMonths / totalPersonMonths) * 100 : 0,
        costPercentage: totalCost > 0 ? (data.outsourceCost / totalCost) * 100 : 0,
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

  // 初始化费用图表（支持柱状图和饼图切换）
  const initCostChart = () => {
    if (!costChartRef.value) return;

    // 检查 DOM 元素的尺寸，如果为 0 则延迟初始化
    if (costChartRef.value.clientWidth === 0 || costChartRef.value.clientHeight === 0) {
      setTimeout(() => {
        if (costChartRef.value && costChartRef.value.clientWidth > 0 && costChartRef.value.clientHeight > 0) {
          initCostChart();
        }
      }, 100);
      return;
    }

    if (costChart) {
      costChart.dispose();
    }

    costChart = echarts.init(costChartRef.value);

    const data = yearStatistics.value
      .filter(item => item.outsourceCostWan > 0)
      .map(item => ({
        year: item.year,
        cost: item.outsourceCostWan,
      }));

    let option: echarts.EChartsOption;

    if (costChartType.value === 'bar') {
      // 柱状图
      option = {
        title: {
          text: '按年份费用统计',
          left: 'center',
          textStyle: {
            fontSize: 16,
          },
        },
        tooltip: {
          trigger: 'axis',
          formatter: (params: any) => {
            if (!Array.isArray(params)) {
              return '';
            }
            const param = params[0];
            return `${param.name}年<br/>费用: ${param.value.toFixed(1)}万元`;
          },
        },
        xAxis: {
          type: 'category',
          data: data.map(item => `${item.year}年`),
          name: '年份',
          axisLabel: {
            rotate: 45,
          },
        },
        yAxis: {
          type: 'value',
          name: '费用（万元）',
        },
        series: [
          {
            name: '费用',
            type: 'bar',
            data: data.map(item => item.cost),
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#ffd93d' },
                { offset: 0.5, color: '#E6A23C' },
                { offset: 1, color: '#c97a1e' },
              ]),
            },
            label: {
              show: true,
              position: 'top',
              formatter: (params: any) => {
                if (params?.value != null && typeof params.value === 'number' && params.value > 0) {
                  return params.value.toFixed(1);
                }
                return '';
              },
            },
          },
        ],
        grid: {
          left: '10%',
          right: '10%',
          bottom: '20%',
          top: '15%',
          containLabel: true,
        },
      };
    } else {
      // 饼图
      const pieData = data.map(item => ({
        value: item.cost,
        name: `${item.year}年`,
      }));

      option = {
        title: {
          text: '按年份费用分布',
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
            return `${params.name || ''}<br/>费用: ${value}万元<br/>占比: ${percent}%`;
          },
        },
        legend: {
          orient: 'horizontal',
          left: 'center',
          top: 30,
          type: 'scroll',
        },
        series: [
          {
            name: '费用',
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
              formatter: '{b}: {c}万元 ({d}%)',
              position: 'outside',
              distanceToLabelLine: 5,
            },
            labelLine: {
              show: true,
              length: 15,
              length2: 10,
            },
            emphasis: {
              label: {
                show: true,
                fontSize: 16,
                fontWeight: 'bold',
              },
            },
            data: pieData,
          },
        ],
      };
    }

    costChart.setOption(option);
  };

  // 更新费用图表（切换类型时调用）
  const updateCostChart = () => {
    initCostChart();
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
      updateCostChart();
    });
  };

  // 刷新数据
  const handleRefresh = () => {
    updateCharts();
  };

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

  // 监听组件是否可见（通过 tab 切换触发，在 onMounted 中初始化）
  // 注意：active prop 的处理应该在 Vue 组件中完成，这里只处理初始化逻辑

  // 监听窗口大小变化（图表专用，不是表格高度）
  const handleResize = () => {
    if (isInitialized.value) {
      try {
        barChart?.resize();
        pieChart?.resize();
        developGroupChart?.resize();
        costChart?.resize();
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

  // 使用 ResizeObserver 监听图表容器尺寸变化
  let chartResizeObserver: ResizeObserver | null = null;

  // 初始化图表的辅助函数
  const tryInitCharts = () => {
    if (isInitialized.value) return;
    
    // 检查所有图表容器是否都有尺寸
    const hasSize = barChartRef.value && pieChartRef.value && developGroupChartRef.value &&
      costChartRef.value &&
      barChartRef.value.clientWidth > 0 && barChartRef.value.clientHeight > 0 &&
      pieChartRef.value.clientWidth > 0 && pieChartRef.value.clientHeight > 0 &&
      developGroupChartRef.value.clientWidth > 0 && developGroupChartRef.value.clientHeight > 0 &&
      costChartRef.value.clientWidth > 0 && costChartRef.value.clientHeight > 0;
    
    if (hasSize) {
      try {
        updateCharts();
        isInitialized.value = true;
      } catch (error) {
        console.error('组件挂载时图表初始化错误:', error);
      }
    }
  };

  // 监听费用数据变化
  watch(
    () => yearStatistics.value.map(item => item.outsourceCostWan),
    () => {
      if (isInitialized.value) {
        updateCostChart();
      }
    },
    { deep: true }
  );

  // 监听费用图表类型变化
  watch(costChartType, () => {
    if (isInitialized.value) {
      updateCostChart();
    }
  });

  onMounted(() => {
    // 首先尝试立即初始化（如果容器已经有尺寸）
    nextTick(() => {
      tryInitCharts();
      
        // 如果还没初始化，使用 ResizeObserver 监听容器尺寸变化
        if (!isInitialized.value) {
          const containers = [
            barChartRef.value, 
            pieChartRef.value, 
            developGroupChartRef.value,
            costChartRef.value
          ].filter(Boolean) as HTMLElement[];
          
          if (containers.length > 0 && window.ResizeObserver) {
            chartResizeObserver = new ResizeObserver(() => {
              tryInitCharts();
              // 初始化成功后，停止观察（避免重复初始化）
              if (isInitialized.value && chartResizeObserver) {
                chartResizeObserver.disconnect();
                chartResizeObserver = null;
              }
            });
            
            containers.forEach(container => {
              if (container) {
                chartResizeObserver?.observe(container);
              }
            });
          }
        
        // 备用方案：延迟初始化（如果 ResizeObserver 不可用或容器尺寸一直为 0）
        setTimeout(() => {
          if (!isInitialized.value) {
            tryInitCharts();
          }
        }, 500);
      }
    });

    window.addEventListener('resize', handleResize);
  });

  // 清理函数
  onUnmounted(() => {
    window.removeEventListener('resize', handleResize);
    
    // 清理 ResizeObserver
    if (chartResizeObserver) {
      chartResizeObserver.disconnect();
      chartResizeObserver = null;
    }
    
    // 销毁图表实例
    barChart?.dispose();
    pieChart?.dispose();
    developGroupChart?.dispose();
    costChart?.dispose();
    barChart = null;
    pieChart = null;
    developGroupChart = null;
    costChart = null;
  });

  return {
    // Refs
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

    // Computed
    yearStatistics,
    totalPersonMonths,
    functionCountWithData,
    yearCount,
    averagePerYear,
    availableYears,
    developGroupStatistics,

    // Methods
    formatPercentage,
    getDisplayTypeLabel,
    updateBarChart,
    updateDevelopGroupChart,
    updateCostChart,
    handleRefresh,
    updateCharts,
    // 暴露方法供父组件调用
    refresh: handleRefresh,
    initCharts: updateCharts,
  };
}
