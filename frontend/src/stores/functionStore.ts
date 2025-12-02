import { defineStore } from 'pinia';
import type { FunctionItem } from '../api/data';
import { dataApi } from '../api/data';
import { evaluationApi } from '../api/evaluation';
import { useOutputStore } from './outputStore';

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
          
          // 批量加载评估人信息（前端缓存）
          await this.loadEvaluatorsForFunctions();
          
          const outputStore = useOutputStore();
          outputStore.addOutput(`从后端加载 ${this.functionList.length} 条数据`, 'success');
        } else {
          const outputStore = useOutputStore();
          outputStore.addOutput(`从后端加载数据返回异常: ${res.data.message || '未知错误'}`, 'warning');
          throw new Error(res.data.message || '加载数据失败');
        }
      } catch (error: any) {
        // 如果有缓存数据，静默处理网络错误，不记录错误日志
        if (this.functionList.length > 0) {
          // 只在开发环境记录警告
          if (import.meta.env.DEV) {
            console.warn('使用缓存的数据，后端服务可能不可用');
          }
          return; // 使用缓存数据，不抛出错误
        }
        
        // 如果没有缓存数据，记录错误信息
        let errorMessage = '加载数据失败';
        if (error.response) {
          errorMessage = `请求失败 (${error.response.status}): ${error.response.data?.message || error.message}`;
        } else if (error.request) {
          errorMessage = '无法连接到后端服务，请检查后端是否运行在 http://localhost:9201';
        } else {
          errorMessage = `请求配置错误: ${error.message}`;
        }
        
        console.error('从后端加载数据失败:', errorMessage);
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
        const outputStore = useOutputStore();
        outputStore.addOutput(`已添加新功能到缓存 ID ${updatedItem.id}，当前总数: ${this.functionList.length}`, 'success');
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
     * 批量加载评估人信息并缓存到function记录中
     */
    async loadEvaluatorsForFunctions(): Promise<void> {
      // 收集所有需要加载评估人信息的function ID
      const functionIdsWithEvaluation = this.functionList
        .filter(item => item.adoptedEvaluationId && item.adoptedEvaluationId > 0)
        .map(item => item.adoptedEvaluationId!);
      
      if (functionIdsWithEvaluation.length === 0) {
        return;
      }
      
      // 去重
      const uniqueEvaluationIds = [...new Set(functionIdsWithEvaluation)];
      
      // 批量获取评估信息
      try {
        const evaluationPromises = uniqueEvaluationIds.map(id => 
          evaluationApi.getEvaluationById(id).catch(() => null)
        );
        
        const evaluationResults = await Promise.all(evaluationPromises);
        
        // 建立评估ID到评估人的映射（使用真实姓名）
        const evaluatorMap = new Map<number, string>();
        evaluationResults.forEach((res, index) => {
          if (res && res.data.code === 200 && res.data.data) {
            const evaluation = res.data.data;
            // 优先使用 evaluatorRealName，如果没有则使用 evaluator
            const evaluatorName = evaluation.evaluatorRealName || evaluation.evaluator || '未知';
            evaluatorMap.set(uniqueEvaluationIds[index], evaluatorName);
          }
        });
        
        // 更新function记录中的评估人信息
        this.functionList.forEach(item => {
          if (item.adoptedEvaluationId && item.adoptedEvaluationId > 0) {
            const evaluator = evaluatorMap.get(item.adoptedEvaluationId);
            if (evaluator) {
              item.adoptedEvaluator = evaluator;
            }
          }
        });
      } catch (error) {
        // 静默处理错误，不影响主流程
        if (import.meta.env.DEV) {
          console.warn('加载评估人信息失败:', error);
        }
      }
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

