/**
 * PermissionManagementView 业务逻辑
 * 从 PermissionManagementView.vue 中提取的业务逻辑
 */

import { ref, computed, onMounted } from 'vue';
import { message } from '../utils/message';
import { systemApi, type PermissionItem } from '../api/system';

export function usePermissionManagement() {
  const permissions = ref<PermissionItem[]>([]);
  const loading = ref(false);
  const syncing = ref(false);

  // 属性栏展开的区块
  const activeAttributeSections = ref<string[]>(['stats', 'modules', 'actions']);

  // 统计信息
  const enabledCount = computed(() =>
    permissions.value.filter(p => p.enabled).length
  );

  const disabledCount = computed(() =>
    permissions.value.filter(p => !p.enabled).length
  );

  const moduleCount = computed(() => {
    const modules = new Set(permissions.value.map(p => p.module));
    return modules.size;
  });

  const actionTypeCount = computed(() => {
    const actions = new Set(permissions.value.map(p => p.action));
    return actions.size;
  });

  // 按模块统计
  const moduleStats = computed(() => {
    const stats: Record<string, number> = {};
    permissions.value.forEach(p => {
      stats[p.module] = (stats[p.module] || 0) + 1;
    });
    // 按数量降序排序
    return Object.fromEntries(
      Object.entries(stats).sort((a, b) => b[1] - a[1])
    );
  });

  // 按动作统计
  const actionStats = computed(() => {
    const stats: Record<string, number> = {};
    permissions.value.forEach(p => {
      stats[p.action] = (stats[p.action] || 0) + 1;
    });
    // 按数量降序排序
    return Object.fromEntries(
      Object.entries(stats).sort((a, b) => b[1] - a[1])
    );
  });

  // 加载权限点列表
  const loadPermissions = async () => {
    loading.value = true;
    try {
      const res = await systemApi.getPermissions();
      if (res.data.code === 200 && Array.isArray(res.data.data)) {
        permissions.value = res.data.data;
      } else {
        message.error(res.data.message || '获取权限点列表失败');
      }
    } catch (error: any) {
      message.error(error.response?.data?.message || '获取权限点列表失败');
    } finally {
      loading.value = false;
    }
  };

  // 同步权限点
  const handleSync = async () => {
    syncing.value = true;
    try {
      const res = await systemApi.syncPermissions();
      if (res.data.code === 200) {
        message.success(res.data.message || '同步权限点成功');
        await loadPermissions();
      } else {
        message.error(res.data.message || '同步权限点失败');
      }
    } catch (error: any) {
      message.error(error.response?.data?.message || '同步权限点失败');
    } finally {
      syncing.value = false;
    }
  };

  // 格式化日期
  const formatDate = (date: string) => {
    if (!date) return '-';
    return new Date(date).toLocaleString('zh-CN');
  };

  // 初始化加载
  onMounted(() => {
    loadPermissions();
  });

  return {
    // 状态
    permissions,
    loading,
    syncing,
    activeAttributeSections,
    // 计算属性
    enabledCount,
    disabledCount,
    moduleCount,
    actionTypeCount,
    moduleStats,
    actionStats,
    // 方法
    loadPermissions,
    handleSync,
    formatDate,
  };
}