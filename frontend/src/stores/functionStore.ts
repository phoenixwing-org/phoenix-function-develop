import { defineStore } from 'pinia';
import type { FunctionItem } from '../api/data';
import { dataApi } from '../api/data';

export const useFunctionStore = defineStore('function', {
  state: () => ({
    functionList: [] as FunctionItem[], // 包含所有数据（包括已删除的）
    lastLoadTime: null as number | null, // 最后加载时间戳
  }),
  
  getters: {
    // 获取未删除的数据列表（默认显示）
    activeFunctionList: (state) => {
      return state.functionList.filter(item => !item.deletedAt);
    },
    
    getFunctionById: (state) => (id: number) => {
      return state.functionList.find(item => item.id === id);
    },
  },
  
  actions: {
    /**
     * 从后端加载数据并缓存到 store
     */
    async loadFromBackend(): Promise<void> {
      try {
        const res = await dataApi.getJsonData();
        if (res.data.code === 200 && res.data.data) {
          this.functionList = res.data.data;
          this.lastLoadTime = Date.now();
          console.log(`✅ 从后端加载 ${this.functionList.length} 条数据`);
        } else {
          console.warn('从后端加载数据返回异常:', res.data);
          throw new Error(res.data.message || '加载数据失败');
        }
      } catch (error: any) {
        console.error('从后端加载数据失败:', error);
        // 输出更详细的错误信息
        let errorMessage = '加载数据失败';
        if (error.response) {
          console.error('响应状态:', error.response.status);
          console.error('响应数据:', error.response.data);
          errorMessage = `请求失败 (${error.response.status}): ${error.response.data?.message || error.message}`;
        } else if (error.request) {
          console.error('请求已发出但没有收到响应:', error.request);
          errorMessage = '无法连接到后端服务，请检查后端是否运行在 http://localhost:9201';
        } else {
          console.error('请求配置错误:', error.message);
          errorMessage = `请求配置错误: ${error.message}`;
        }
        
        // 如果有缓存数据，不抛出错误，只记录警告
        if (this.functionList.length > 0) {
          console.warn('使用缓存的数据，后端服务可能不可用');
          return; // 使用缓存数据，不抛出错误
        }
        
        // 如果没有缓存数据，抛出错误
        throw new Error(errorMessage);
      }
    },
    
    /**
     * 设置数据列表（用于缓存）
     */
    setFunctionList(list: FunctionItem[]) {
      this.functionList = list;
      this.lastLoadTime = Date.now();
    },
    
    /**
     * 更新单个功能数据（更新缓存）
     */
    updateFunctionInCache(updatedItem: FunctionItem) {
      if (!updatedItem || !updatedItem.id) {
        console.warn('更新缓存失败：数据无效或缺少 ID', updatedItem);
        return;
      }
      
      const index = this.functionList.findIndex(item => item.id === updatedItem.id);
      if (index !== -1) {
        // 更新现有数据
        this.functionList[index] = updatedItem;
        // console.log(`✅ 已更新缓存中的功能 ID ${updatedItem.id}`);
      } else {
        // 如果不存在，添加到列表（按 ID 排序）
        this.functionList.push(updatedItem);
        // 按 ID 排序，保持数据有序
        this.functionList.sort((a, b) => (a.id || 0) - (b.id || 0));
        console.log(`✅ 已添加新功能到缓存 ID ${updatedItem.id}，当前总数: ${this.functionList.length}`);
      }
      
      // 更新最后加载时间
      this.lastLoadTime = Date.now();
    },
    
    /**
     * 从后端重新加载单个功能数据
     */
    async reloadFunctionById(id: number): Promise<void> {
      try {
        // 重新加载所有数据（简单方式）
        await this.loadFromBackend();
      } catch (error) {
        console.error(`重新加载功能 ${id} 失败:`, error);
        throw error;
      }
    },
    
    /**
     * 清空数据
     */
    clearAll() {
      this.functionList = [];
      this.lastLoadTime = null;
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

