import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

/**
 * 表格列表通用 composable
 * 提供表格高度计算、窗口监听、分页等通用功能
 */
export function useTableList(options?: {
  /** 减去的高度（默认200，用于搜索栏、分页栏等） */
  subtractHeight?: number;
  /** 默认分页大小 */
  defaultPageSize?: number;
}) {
  const subtractHeight = options?.subtractHeight ?? 200;
  const defaultPageSize = options?.defaultPageSize ?? 20;

  // 窗口高度
  const windowHeight = ref(window.innerHeight);
  
  // 表格高度（响应式计算）
  const tableHeight = computed(() => {
    return windowHeight.value - subtractHeight;
  });

  // 窗口大小变化处理
  const handleResize = () => {
    windowHeight.value = window.innerHeight;
  };

  // 分页状态
  const pagination = ref({
    page: 1,
    pageSize: defaultPageSize,
    total: 0,
  });

  // 监听窗口大小变化
  onMounted(() => {
    window.addEventListener('resize', handleResize);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('resize', handleResize);
  });

  // 重置分页到第一页
  const resetPagination = () => {
    pagination.value.page = 1;
  };

  // 应用分页到数据
  const applyPagination = <T>(data: T[]): T[] => {
    pagination.value.total = data.length;
    const start = (pagination.value.page - 1) * pagination.value.pageSize;
    const end = start + pagination.value.pageSize;
    return data.slice(start, end);
  };

  return {
    windowHeight,
    tableHeight,
    pagination,
    resetPagination,
    applyPagination,
  };
}

