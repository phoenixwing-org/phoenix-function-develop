import { defineStore } from 'pinia';
import type { FunctionItem } from '../api/data';

// 使用 Record 而不是 Map，以便更好地支持持久化
export const useModificationStore = defineStore('modification', {
  state: () => ({
    // 记录被修改的记录ID和修改数据（使用 Record 而不是 Map）
    modifiedItems: {} as Record<number, Partial<FunctionItem>>,
  }),

  getters: {
    // 是否有未保存的修改
    hasUnsavedChanges: (state) => Object.keys(state.modifiedItems).length > 0,
    
    // 修改数量
    modificationCount: (state) => Object.keys(state.modifiedItems).length,
    
    // 将修改项转换为数组用于显示
    modifiedItemsArray: (state) => {
      return Object.entries(state.modifiedItems).map(([id, updateData]) => [
        Number(id),
        updateData,
      ]) as Array<[number, Partial<FunctionItem>]>;
    },
  },

  actions: {
    // 添加或更新修改记录
    addModification(id: number, updateData: Partial<FunctionItem>) {
      const existingModification = this.modifiedItems[id] || {};
      const mergedUpdate = { ...existingModification, ...updateData };
      this.modifiedItems[id] = mergedUpdate;
    },

    // 清除指定ID的修改记录
    clearModification(id: number) {
      delete this.modifiedItems[id];
    },

    // 清除所有修改记录
    clearAllModifications() {
      this.modifiedItems = {};
    },

    // 获取指定ID的修改数据
    getModification(id: number): Partial<FunctionItem> | undefined {
      return this.modifiedItems[id];
    },
  },

  persist: {
    enabled: true,
    strategies: [
      {
        key: 'modification-store',
        storage: localStorage,
      },
    ],
  },
});

