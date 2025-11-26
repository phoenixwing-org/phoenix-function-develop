import { defineStore } from 'pinia';

/**
 * 分析页面图表设置 Store
 * 用于持久化保存分析页面的图表配置
 * 按图表分类存储，便于管理和扩展
 */
export const useAnalysisStore = defineStore('analysis', {
  state: () => ({
    // 按年份统计柱状图设置
    yearBarChart: {
      unit: 'personYears' as 'personMonths' | 'personYears',
      mode: 'stack' as 'stack' | 'group',
      showLabel: true,
      selectedDevelopGroups: [] as string[], // 选中的开发分组（多选字符串数组）
    },

    // 开发类型分析图表设置
    developGroupChart: {
      selectedYear: 'all' as string,
      displayType: 'both' as 'personYears' | 'functionCount' | 'both',
    },

    // 饼图设置（如果有需要持久化的设置，可以在这里添加）
    pieChart: {
      // 未来可以添加饼图相关设置
    },
  }),

  actions: {
    // 更新按年份统计柱状图设置
    updateYearBarChartSettings(settings: {
      unit?: 'personMonths' | 'personYears';
      mode?: 'stack' | 'group';
      showLabel?: boolean;
      selectedDevelopGroups?: string[];
    }) {
      if (settings.unit !== undefined) {
        this.yearBarChart.unit = settings.unit;
      }
      if (settings.mode !== undefined) {
        this.yearBarChart.mode = settings.mode;
      }
      if (settings.showLabel !== undefined) {
        this.yearBarChart.showLabel = settings.showLabel;
      }
      if (settings.selectedDevelopGroups !== undefined) {
        this.yearBarChart.selectedDevelopGroups = settings.selectedDevelopGroups;
      }
    },

    // 更新开发类型分析图表设置
    updateDevelopGroupChartSettings(settings: {
      selectedYear?: string;
      displayType?: 'personYears' | 'functionCount' | 'both';
    }) {
      if (settings.selectedYear !== undefined) {
        this.developGroupChart.selectedYear = settings.selectedYear;
      }
      if (settings.displayType !== undefined) {
        this.developGroupChart.displayType = settings.displayType;
      }
    },
  },

  persist: {
    enabled: true,
    strategies: [
      {
        key: 'analysis-store',
        storage: localStorage,
      },
    ],
  } as any,
});

