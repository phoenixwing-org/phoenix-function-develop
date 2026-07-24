import { defineStore } from 'pinia';
import {
  pfdCloseAllWorkbenchTabs,
  pfdCloseWorkbenchTab,
  pfdOpenWorkbenchTab,
  pfdRestrictWorkbenchTabs,
} from './PfdWorkbenchState';

type GroupByType = 'clientGroup' | 'targetYear' | 'competitor' | 'tag' | 'developGroup' | 'personMonths';

export const useTabStore = defineStore('tab', {
  state: () => ({
    activeTab: '', // 当前工作台页面；无已打开页面时保持为空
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
      const nextState = pfdOpenWorkbenchTab(this, tabName);
      this.visibleTabs = nextState.visibleTabs;
      this.activeTab = nextState.activeTab;
    },
    // 隐藏tab
    hideTab(tabName: string) {
      const nextState = pfdCloseWorkbenchTab(this, tabName);
      this.visibleTabs = nextState.visibleTabs;
      this.activeTab = nextState.activeTab;
    },
    pfdRestrictVisibleTabs(tabNames: string[]) {
      const nextState = pfdRestrictWorkbenchTabs(this, tabNames);
      this.visibleTabs = nextState.visibleTabs;
      this.activeTab = nextState.activeTab;
    },
    pfdCloseAllTabs() {
      const nextState = pfdCloseAllWorkbenchTabs();
      this.visibleTabs = nextState.visibleTabs;
      this.activeTab = nextState.activeTab;
    },
  },
  
  persist: {
    key: 'tab-store',
    storage: localStorage,
  },
});
