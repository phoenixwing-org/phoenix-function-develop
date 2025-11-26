import { defineStore } from 'pinia';

// 计划数据模型
export interface PlanItem {
  id: number;
  name?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  functionId?: number;
  functionName?: string;
  targetYear?: number; // 目标年份
  developGroup?: string; // 开发分组
  status?: string;
  progress?: number;
  remark?: string;
  color?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const usePlanScheduleStore = defineStore('planSchedule', {
  state: () => ({
    plans: [] as PlanItem[],
    lastPlanId: 0,
    currentYear: 2026,
    leftColumnWidth: 200,
    viewMode: 'timeline' as 'timeline' | 'list',
    tableWidth: 1000,
  }),

  getters: {
    // 根据年份筛选计划
    getPlansByYear: (state) => (year: number) => {
      return state.plans.filter(plan => {
        const planYear = new Date(plan.startDate).getFullYear();
        return planYear === year;
      });
    },

    // 检查功能是否已有计划
    hasPlanForFunction: (state) => (functionId: number | undefined, year: number) => {
      if (!functionId) return false;
      return state.plans.some(plan => {
        const planYear = new Date(plan.startDate).getFullYear();
        return plan.functionId === functionId && planYear === year;
      });
    },
  },

  actions: {
    // 添加计划
    addPlan(plan: Omit<PlanItem, 'id'>): PlanItem {
      this.lastPlanId++;
      const newPlan: PlanItem = {
        ...plan,
        id: this.lastPlanId,
        createdAt: plan.createdAt || new Date().toISOString(),
        updatedAt: plan.updatedAt || new Date().toISOString(),
      };
      this.plans.push(newPlan);
      return newPlan;
    },

    // 更新计划
    updatePlan(id: number, updates: Partial<PlanItem>): PlanItem | null {
      const index = this.plans.findIndex(p => p.id === id);
      if (index === -1) return null;

      const existingPlan = this.plans[index];
      if (!existingPlan) return null;
      
      const updatedPlan: PlanItem = {
        ...existingPlan,
        ...updates,
        id: existingPlan.id, // 保持原有ID
        startDate: updates.startDate ?? existingPlan.startDate, // 确保必需字段存在
        endDate: updates.endDate ?? existingPlan.endDate, // 确保必需字段存在
        updatedAt: new Date().toISOString(),
      };
      this.plans[index] = updatedPlan;
      return updatedPlan;
    },

    // 删除计划
    deletePlan(id: number): boolean {
      const index = this.plans.findIndex(p => p.id === id);
      if (index === -1) return false;
      this.plans.splice(index, 1);
      return true;
    },

    // 批量导入计划
    importPlans(plans: Omit<PlanItem, 'id'>[]): PlanItem[] {
      const importedPlans: PlanItem[] = [];
      for (const plan of plans) {
        this.lastPlanId++;
        const newPlan: PlanItem = {
          ...plan,
          id: this.lastPlanId,
          createdAt: plan.createdAt || new Date().toISOString(),
          updatedAt: plan.updatedAt || new Date().toISOString(),
        };
        this.plans.push(newPlan);
        importedPlans.push(newPlan);
      }
      return importedPlans;
    },

    // 设置当前年份
    setCurrentYear(year: number) {
      this.currentYear = year;
    },

    // 设置左侧列宽度
    setLeftColumnWidth(width: number) {
      this.leftColumnWidth = width;
    },

    // 设置视图模式
    setViewMode(mode: 'timeline' | 'list') {
      this.viewMode = mode;
    },

    // 设置表格宽度
    setTableWidth(width: number) {
      this.tableWidth = width;
    },

    // 设置计划列表（用于从后台加载数据）
    setPlans(plans: PlanItem[]) {
      this.plans = plans;
    },

    // 设置最后计划ID（用于从后台加载数据）
    setLastPlanId(lastPlanId: number) {
      this.lastPlanId = lastPlanId;
    },

    // 初始化数据（从旧版 localStorage 迁移）
    initializeFromLegacyStorage() {
      try {
        const data = localStorage.getItem('planSchedule');
        if (data) {
          const parsed = JSON.parse(data);
          if (parsed.plans && Array.isArray(parsed.plans)) {
            this.plans = parsed.plans;
          }
          if (parsed.lastPlanId && typeof parsed.lastPlanId === 'number') {
            this.lastPlanId = parsed.lastPlanId;
          }
          if (parsed.currentYear && typeof parsed.currentYear === 'number') {
            this.currentYear = parsed.currentYear;
          }
          if (parsed.leftColumnWidth && typeof parsed.leftColumnWidth === 'number') {
            this.leftColumnWidth = parsed.leftColumnWidth;
          }
          if (parsed.viewMode && (parsed.viewMode === 'timeline' || parsed.viewMode === 'list')) {
            this.viewMode = parsed.viewMode;
          }
          if (parsed.tableWidth && typeof parsed.tableWidth === 'number') {
            this.tableWidth = parsed.tableWidth;
          }
          // 迁移成功后，可以删除旧数据（可选）
          // localStorage.removeItem('planSchedule');
        }
      } catch (error) {
        console.error('从旧版 localStorage 迁移数据失败:', error);
      }
    },
  },

  persist: {
    enabled: true,
    strategies: [
      {
        key: 'plan-schedule-store',
        storage: localStorage,
        paths: ['currentYear', 'leftColumnWidth', 'viewMode', 'tableWidth'], // 只持久化配置字段，不持久化 plans 和 lastPlanId
      },
    ],
  } as any,
});

