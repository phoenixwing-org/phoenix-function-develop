import { defineStore } from 'pinia';

type GroupByType = 'clientGroup' | 'targetYear' | 'competitor' | 'tag' | 'developGroup' | 'personMonths';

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
    // 功能列表排序状态
    functionListSort: {
      prop: null as string | null,
      order: null as 'ascending' | 'descending' | null,
    },
    // 人月分类：是否显示全部人月（包括没有记录的人月）
    showAllPersonMonths: false,
    // Tab显示/隐藏状态（默认都隐藏）
    visibleTabs: [] as string[], // 存储可见的tab名称列表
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
    setFunctionListSort(prop: string | null, order: 'ascending' | 'descending' | null) {
      this.functionListSort.prop = prop;
      this.functionListSort.order = order;
    },
    setShowAllPersonMonths(show: boolean) {
      this.showAllPersonMonths = show;
    },
    // 显示tab（如果不存在则添加）
    showTab(tabName: string) {
      if (!this.visibleTabs.includes(tabName)) {
        this.visibleTabs.push(tabName);
      }
      this.activeTab = tabName;
    },
    // 隐藏tab
    hideTab(tabName: string) {
      const index = this.visibleTabs.indexOf(tabName);
      if (index > -1) {
        this.visibleTabs.splice(index, 1);
        // 如果关闭的是当前激活的tab，切换到其他可见的tab
        if (this.activeTab === tabName && this.visibleTabs.length > 0) {
          this.activeTab = this.visibleTabs[this.visibleTabs.length - 1];
        }
      }
    },
    // 检查tab是否可见
    isTabVisible(tabName: string): boolean {
      return this.visibleTabs.includes(tabName);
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

