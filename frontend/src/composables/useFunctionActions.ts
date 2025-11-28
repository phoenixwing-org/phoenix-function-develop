/**
 * 功能操作记录相关逻辑 Composable
 * 从 FunctionDetailView.vue 中提取
 */

import { ref } from 'vue';
import { actionApi, type Action } from '../api/action';

export function useFunctionActions(functionId: number | undefined) {
  const actions = ref<Action[]>([]);

  // 加载操作记录
  const loadActions = async () => {
    if (!functionId) return;
    try {
      const res = await actionApi.getActions({
        module: 'function',
        targetId: functionId,
      });
      if (res.data.code === 200) {
        actions.value = res.data.data;
      }
    } catch (error) {
      console.error('加载操作记录失败:', error);
    }
  };

  // 获取操作类型标签
  const getActionTypeLabel = (actionType: string): string => {
    const labels: Record<string, string> = {
      create: '创建',
      edit: '编辑',
      delete: '删除',
      archive: '归档',
    };
    return labels[actionType] || actionType;
  };

  // 获取操作类型标签颜色
  const getActionTypeTag = (actionType: string): string => {
    const tags: Record<string, string> = {
      create: 'success',
      edit: 'primary',
      delete: 'danger',
      archive: 'warning',
    };
    return tags[actionType] || '';
  };

  // 格式化变更值
  const formatChangeValue = (value: any): string => {
    if (value === null || value === undefined) return '空';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  };

  return {
    actions,
    loadActions,
    getActionTypeLabel,
    getActionTypeTag,
    formatChangeValue,
  };
}

