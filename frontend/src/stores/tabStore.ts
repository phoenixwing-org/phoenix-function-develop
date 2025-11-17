import { defineStore } from 'pinia';

type GroupByType = 'clientGroup' | 'targetYear' | 'competitor' | 'tag' | 'developGroup';

export const useTabStore = defineStore('tab', {
  state: () => ({
    activeTab: 'list', // 默认显示功能列表
    rowGroupBy: 'clientGroup' as GroupByType, // 行分类方式（默认：自定义分组）
    colGroupBy: 'competitor' as GroupByType, // 列分类方式
    // 年份可见性控制
    visibleYears: {} as Record<string, boolean>,
    // 显示人月
    showPersonMonths: false,
    // 只显示有外包的条目（全景图）
    showOnlyOutsource: false,
    // 全景图宽度
    panoramaWidth: 0, // 0表示未设置，将从config读取默认值
  }),
  
  actions: {
    setActiveTab(tab: string) {
      this.activeTab = tab;
    },
    setRowGroupBy(groupBy: GroupByType) {
      this.rowGroupBy = groupBy;
    },
    setColGroupBy(groupBy: GroupByType) {
      this.colGroupBy = groupBy;
    },
    setVisibleYears(years: Record<string, boolean>) {
      this.visibleYears = years;
    },
    setShowPersonMonths(show: boolean) {
      this.showPersonMonths = show;
    },
    setShowOnlyOutsource(show: boolean) {
      this.showOnlyOutsource = show;
    },
    setPanoramaWidth(width: number) {
      this.panoramaWidth = width;
    },
  },
  
  persist: {
    enabled: true,
    strategies: [
      {
        key: 'tab-store',
        storage: localStorage,
      },
    ],
  },
});

