import { defineStore } from 'pinia';
import type { FunctionItem } from '../api/data';
import type { PfdPanoramaEvaluationSnapshot } from '../domain/PfdPanoramaBatchEvaluation';

// 使用 Record 而不是 Map，以便更好地支持持久化
export const useModificationStore = defineStore('modification', {
  state: () => ({
    // 记录被修改的记录ID和修改数据（使用 Record 而不是 Map）
    modifiedItems: {} as Record<number, Partial<FunctionItem>>,
    // 记录原始值（在第一次修改时保存）
    originalItems: {} as Record<number, FunctionItem>,
    // 记录已完成评估时的人月/费用快照；仅用于前端重试，不进入 Function API
    evaluationSnapshots: {} as Record<number, PfdPanoramaEvaluationSnapshot>,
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
    // 添加或更新修改记录（如果该ID还没有原始值，先保存原始值）
    // 注意：多次拖动时，只保存第一次拖动前的原始值
    addModification(id: number, updateData: Partial<FunctionItem>, originalItem?: FunctionItem) {
      // 如果该ID还没有原始值，且提供了原始值，则保存（只保存一次，即最早的值）
      // 这样可以确保多次拖动时，始终使用第一次拖动前的原始值进行比较
      if (!this.originalItems[id] && originalItem) {
        this.originalItems[id] = { ...originalItem };
      }
      
      // 合并修改数据（多次拖动会累积修改）
      const existingModification = this.modifiedItems[id] || {};
      const mergedUpdate = { ...existingModification, ...updateData };
      this.modifiedItems[id] = mergedUpdate;
    },

    // 清除指定ID的修改记录
    clearModification(id: number) {
      delete this.modifiedItems[id];
      delete this.originalItems[id];
      delete this.evaluationSnapshots[id];
    },

    // 清除所有修改记录
    clearAllModifications() {
      this.modifiedItems = {};
      this.originalItems = {};
      this.evaluationSnapshots = {};
    },

    // 获取指定ID的修改数据
    getModification(id: number): Partial<FunctionItem> | undefined {
      return this.modifiedItems[id];
    },

    // 获取指定ID的原始数据
    getOriginalItem(id: number): FunctionItem | undefined {
      return this.originalItems[id];
    },

    pfdMarkEvaluationSnapshot(
      id: number,
      snapshot: PfdPanoramaEvaluationSnapshot,
    ) {
      this.evaluationSnapshots[id] = { ...snapshot };
    },

    pfdGetEvaluationSnapshot(
      id: number,
    ): PfdPanoramaEvaluationSnapshot | undefined {
      return this.evaluationSnapshots[id];
    },

    pfdClearEvaluationSnapshot(id: number) {
      delete this.evaluationSnapshots[id];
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
  } as any,
});
