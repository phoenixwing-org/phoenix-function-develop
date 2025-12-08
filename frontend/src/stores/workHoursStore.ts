import { defineStore } from 'pinia';

/**
 * 工时记录数据类型
 */
export type WorkHoursRecord = {
  workDate: string; // 工作日期，格式：YYYY年M月D日 或 YYYY年M月
  userName: string; // 用户名
  hours: number; // 工时（小时）
  functionId: number; // 功能ID，0表示未指定
};

/**
 * 工时分析 Store
 * 用于存储和管理工时数据
 */
export const useWorkHoursStore = defineStore('workHours', {
  state: () => ({
    // 原始工时记录列表
    records: [] as WorkHoursRecord[],
    
    // 最后更新时间
    lastUpdateTime: null as string | null,
    
    // 主图表（多用户趋势图）的时间范围（dataZoom状态）
    mainChartTimeRange: {
      start: 0,
      end: 100,
    } as { start: number; end: number },
    
    // 单人图表的时间范围（dataZoom状态）
    detailChartTimeRange: {
      start: 0,
      end: 100,
    } as { start: number; end: number },
  }),

  getters: {
    // 获取所有不重复的用户名列表
    userNames: (state) => {
      const names = new Set<string>();
      state.records.forEach(record => {
        if (record.userName && record.userName.trim()) {
          names.add(record.userName.trim());
        }
      });
      return Array.from(names).sort();
    },

    // 获取所有不重复的功能ID列表（排除0）
    functionIds: (state) => {
      const ids = new Set<number>();
      state.records.forEach(record => {
        if (record.functionId && record.functionId !== 0) {
          ids.add(record.functionId);
        }
      });
      return Array.from(ids).sort((a, b) => a - b);
    },

    // 获取所有不重复的月份列表（按时间排序）
    months: (state) => {
      const monthSet = new Set<string>();
      state.records.forEach(record => {
        // 从日期中提取月份（格式：YYYY年M月）
        const monthMatch = record.workDate.match(/(\d{4}年\d{1,2}月)/);
        if (monthMatch && monthMatch[1]) {
          monthSet.add(monthMatch[1]);
        }
      });
      
      // 按时间倒序排序（先按年份，再按月份，从最新到最旧）
      return Array.from(monthSet).sort((a, b) => {
        const matchA = a.match(/(\d{4})年(\d{1,2})月/);
        const matchB = b.match(/(\d{4})年(\d{1,2})月/);
        
        if (!matchA || !matchB || !matchA[1] || !matchA[2] || !matchB[1] || !matchB[2]) return 0;
        
        const yearA = parseInt(matchA[1], 10);
        const monthA = parseInt(matchA[2], 10);
        const yearB = parseInt(matchB[1], 10);
        const monthB = parseInt(matchB[2], 10);
        
        if (yearA !== yearB) {
          return yearB - yearA; // 年份倒序
        }
        return monthB - monthA; // 月份倒序
      });
    },

    // 根据筛选条件获取记录
    filteredRecords: (state) => {
      return (filters: {
        userNames?: string[];
        functionIds?: number[];
        months?: string[];
      }) => {
        let filtered = [...state.records];
        
        if (filters.userNames && filters.userNames.length > 0) {
          filtered = filtered.filter(record => 
            filters.userNames!.includes(record.userName)
          );
        }
        
        if (filters.functionIds && filters.functionIds.length > 0) {
          filtered = filtered.filter(record => 
            filters.functionIds!.includes(record.functionId)
          );
        }
        
        if (filters.months && filters.months.length > 0) {
          filtered = filtered.filter(record => {
            const monthMatch = record.workDate.match(/(\d{4}年\d{1,2}月)/);
            if (!monthMatch || !monthMatch[1]) return false;
            return filters.months!.includes(monthMatch[1]);
          });
        }
        
        return filtered;
      };
    },
  },

  actions: {
    // 设置工时记录
    setRecords(records: WorkHoursRecord[]) {
      this.records = records;
      this.lastUpdateTime = new Date().toISOString();
    },

    // 添加工时记录
    addRecords(records: WorkHoursRecord[]) {
      this.records.push(...records);
      this.lastUpdateTime = new Date().toISOString();
    },

    // 清空记录
    clearRecords() {
      this.records = [];
      this.lastUpdateTime = null;
    },

    // 删除记录
    removeRecords(indices: number[]) {
      const sortedIndices = [...indices].sort((a, b) => b - a);
      sortedIndices.forEach(index => {
        this.records.splice(index, 1);
      });
      this.lastUpdateTime = new Date().toISOString();
    },
    
    // 更新主图表时间范围
    updateMainChartTimeRange(range: { start: number; end: number }) {
      this.mainChartTimeRange = range;
    },
    
    // 更新单人图表时间范围
    updateDetailChartTimeRange(range: { start: number; end: number }) {
      this.detailChartTimeRange = range;
    },
  },

  persist: {
    enabled: true,
    strategies: [
      {
        key: 'work-hours-store',
        storage: localStorage,
      },
    ],
  } as any,
});

