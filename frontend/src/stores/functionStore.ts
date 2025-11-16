import { defineStore } from 'pinia';
import type { FunctionItem } from '../api/data';

export const useFunctionStore = defineStore('function', {
  state: () => ({
    functionList: [] as FunctionItem[],
  }),
  
  getters: {
    getFunctionById: (state) => (id: number) => {
      return state.functionList.find(item => item.id === id);
    },
  },
  
  actions: {
    setFunctionList(list: FunctionItem[]) {
      this.functionList = list;
    },
    
    addFunction(item: FunctionItem) {
      const newId = this.functionList.length > 0 
        ? Math.max(...this.functionList.map(i => i.id || 0)) + 1 
        : 1;
      this.functionList.push({ ...item, id: newId });
    },
    
    updateFunction(id: number, item: Partial<FunctionItem>) {
      const index = this.functionList.findIndex(i => i.id === id);
      if (index !== -1) {
        this.functionList[index] = { ...this.functionList[index], ...item } as FunctionItem;
      }
    },
    
    deleteFunction(id: number) {
      const index = this.functionList.findIndex(i => i.id === id);
      if (index !== -1) {
        this.functionList.splice(index, 1);
      }
    },
    
    deleteFunctions(ids: number[]) {
      this.functionList = this.functionList.filter(item => !ids.includes(item.id || 0));
    },
    
    clearAll() {
      this.functionList = [];
    },
  },
  
  persist: {
    enabled: true,
    strategies: [
      {
        key: 'function-store',
        storage: localStorage,
      },
    ],
  } as any,
});

