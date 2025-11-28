/**
 * 功能操作记录相关逻辑 Composable
 * 从 FunctionDetailView.vue 中提取
 */

import { ref, watch, type MaybeRefOrGetter } from 'vue';
import { toValue, computed } from 'vue';
import { actionApi, type Action } from '../api/action';

export function useFunctionActions(functionId: MaybeRefOrGetter<number | undefined>) {
  const actions = ref<Action[]>([]);

  // 响应式的 functionId
  const currentFunctionId = computed(() => toValue(functionId));

  // 加载操作记录
  const loadActions = async () => {
    const id = currentFunctionId.value;
    if (!id) {
      actions.value = []; // 清空操作记录
      return;
    }
    try {
      const res = await actionApi.getActions({
        module: 'function',
        targetId: id,
      });
      if (res.data.code === 200) {
        actions.value = res.data.data;
      }
    } catch (error) {
      console.error('加载操作记录失败:', error);
      actions.value = []; // 出错时也清空
    }
  };

  // 监听 functionId 变化，自动重新加载操作记录
  watch(currentFunctionId, (newId, oldId) => {
    // 当 functionId 变化时，清空旧数据并重新加载
    if (newId !== oldId) {
      actions.value = []; // 先清空，避免显示错误的操作记录
      if (newId) {
        loadActions();
      }
    } else if (newId && oldId === undefined) {
      // 初始化时，如果 functionId 有值，也要加载
      loadActions();
    }
  }, { immediate: true }); // 立即执行，确保初始化时也能加载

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

