/**
 * FunctionList 业务逻辑
 * 从 FunctionList.vue 中提取的业务逻辑
 */

import { ref, computed, onMounted, watch } from 'vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useTableList } from '../composables/useTableList';
import { pfdUseFunctionEditorController } from '../composables/PfdFunctionEditorController';
import { formatOutsourceCost, formatDateTime } from '../utils/format';
import { hasPermission } from '../utils/permission';
import { message } from '../utils/message';
import type { FunctionItem } from '../api/data';
import type { ColumnConfig } from '../stores/configStore';
import { DEFAULT_FUNCTION_LIST_COLUMNS } from '../config/columnConfig';
import {
  pfdCollectFunctionFilterOptions,
  pfdCreateFunctionFilters,
  pfdHasActiveFunctionFilters,
  pfdNormalizeBooleanSelection,
  pfdQueryFunctions,
} from '../domain/PfdFunctionQuery';
import {
  pfdDescribeFunctionLoadError,
  type PfdFunctionLoadMode,
} from '../domain/PfdFunctionLoad';

export function useFunctionList() {
  const attributesExpanded = ref(true);

  const functionStore = useFunctionStore();
  const configStore = useConfigStore();
  const tabStore = useTabStore();
  const loading = ref(false);

// 权限检查 computed（避免在循环中重复调用函数）
  const canFunctionView = computed(() => hasPermission('function.view'));
  const canFunctionUpdate = computed(() => hasPermission('function.update'));
  const searchKeyword = ref('');
  const selectedIds = ref<number[]>([]);

// 使用通用的表格列表 composable
  const { tableHeight } = useTableList({
  subtractHeight: 48 + 80 + 40, // 标题栏(48px) + 分页栏(约80px) + 内边距(40px)
});

// 排序状态（从 tabStore 恢复）
  const sortConfig = computed(() => tabStore.functionListSort);

// 初始化列配置
  const initColumnConfigs = () => {
  const saved = configStore.config?.functionListColumns;
  let configs: ColumnConfig[] = [];

  if (saved && saved.length > 0) {
    // 过滤掉无效的列配置（null、undefined 或缺少 prop）
    const validSaved = saved.filter((col: ColumnConfig | null | undefined) => col && col.prop);
    if (validSaved.length > 0) {
      // 确保功能名称在第一列
      const functionCol = validSaved.find((col: ColumnConfig) => col.prop === 'function');
      const otherCols = validSaved.filter((col: ColumnConfig) => col.prop !== 'function');
      configs = functionCol ? [functionCol, ...otherCols] : [...DEFAULT_FUNCTION_LIST_COLUMNS];
    } else {
      configs = [...DEFAULT_FUNCTION_LIST_COLUMNS];
    }
  } else {
    configs = [...DEFAULT_FUNCTION_LIST_COLUMNS];
  }

  // 检查数据中是否有配置中缺失的字段，自动添加
  const existingProps = new Set<string>(configs.map((col: ColumnConfig) => col.prop));
  const allPossibleProps = [
    'function', 'id', 'competitor', 'competitorMore', 'targetYear',
    'personMonths', 'outsourceCost', 'clientGroup', 'tag',
    'developGroup', 'phase', 'fatherFunction', 'fatherFunctionId',
    'updatedAt', 'adoptedEvaluationId', 'attributes',
  ];

  // 添加缺失的字段（使用默认配置）
  allPossibleProps.forEach((prop: string) => {
    if (!existingProps.has(prop)) {
      const defaultCol = DEFAULT_FUNCTION_LIST_COLUMNS.find((col: ColumnConfig) => col.prop === prop);
      if (defaultCol) {
        // 插入到合适的位置（outsourceCost 在人月后面）
        if (prop === 'outsourceCost') {
          const personMonthsIndex = configs.findIndex((col: ColumnConfig) => col.prop === 'personMonths');
          if (personMonthsIndex >= 0) {
            configs.splice(personMonthsIndex + 1, 0, defaultCol);
          } else {
            configs.push(defaultCol);
          }
        } else {
          configs.push(defaultCol);
        }
      }
    }
  });

  // 确保所有列都有 sortable 属性（如果没有，默认为 true），并过滤掉无效的列
  configs = configs.filter((col: ColumnConfig | null | undefined) => col && col.prop).map((col: ColumnConfig) => {
    if (col.sortable === undefined) {
      col.sortable = true;
    }
    return col;
  });

  columnConfigs.value = configs;
};

// 列配置（从config加载或使用默认值）
  const columnConfigs = ref<ColumnConfig[]>([]);

// 立即初始化列配置
initColumnConfigs();

// 安全获取可见列配置（计算属性，确保始终返回有效数据）
  const visibleColumnConfigs = computed(() => {
  return columnConfigs.value.filter((c): c is ColumnConfig =>
    !!c && !!c.prop && c.visible !== false
  );
});

// 列配置的保存已移至配置管理页面，这里不再需要保存功能

// 列标题拖拽排序相关
  const draggedColumnIndex = ref<number | null>(null);
  const dragOverColumnIndex = ref<number | null>(null);

// 获取可见列的索引（在 columnConfigs 中的实际索引）
  const getVisibleColumnIndex = (visibleIndex: number): number | null => {
  const visibleColumns = columnConfigs.value.filter((c: ColumnConfig | null | undefined) => c && c.prop && c.visible !== false);
  const visibleCol = visibleColumns[visibleIndex];
  if (!visibleCol || !visibleCol.prop) return null;
  const index = columnConfigs.value.findIndex((c: ColumnConfig | null | undefined) => c && c.prop === visibleCol.prop);
  return index >= 0 ? index : null;
};

// 判断列是否正在被拖拽
  const isColumnDragging = (visibleIndex: number): boolean => {
  if (draggedColumnIndex.value === null) return false;
  const actualIndex = getVisibleColumnIndex(visibleIndex);
  return actualIndex !== null && actualIndex === draggedColumnIndex.value;
};

// 列标题拖拽开始
  const handleColumnDragStart = (visibleIndex: number, event: DragEvent) => {
  const actualIndex = getVisibleColumnIndex(visibleIndex);
  if (actualIndex === null) {
    event.preventDefault();
    return;
  }

  const col = columnConfigs.value[actualIndex];
  if (!col) {
    event.preventDefault();
    return;
  }

  // 不允许拖拽功能名称列
  if (col.prop === 'function') {
    event.preventDefault();
    return;
  }

  draggedColumnIndex.value = actualIndex;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(actualIndex));
  }
};

// 列标题拖拽悬停
  const handleColumnDragOver = (event: DragEvent, visibleIndex: number) => {
  event.preventDefault();
  if (draggedColumnIndex.value === null) return;

  const actualIndex = getVisibleColumnIndex(visibleIndex);
  if (actualIndex === null) return;

  const targetCol = columnConfigs.value[actualIndex];
  if (!targetCol) return;

  // 不允许移动到功能名称列
  if (targetCol.prop === 'function') {
    dragOverColumnIndex.value = null;
    return;
  }

  dragOverColumnIndex.value = visibleIndex;

  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
};

// 列标题拖拽放下
  const handleColumnDrop = (event: DragEvent, visibleIndex: number) => {
  event.preventDefault();
  event.stopPropagation();

  if (draggedColumnIndex.value === null) {
    dragOverColumnIndex.value = null;
    return;
  }

  const draggedActualIndex = draggedColumnIndex.value;
  const targetActualIndex = getVisibleColumnIndex(visibleIndex);

  if (targetActualIndex === null) {
    draggedColumnIndex.value = null;
    dragOverColumnIndex.value = null;
    return;
  }

  // 如果拖拽到同一位置，不处理
  if (draggedActualIndex === targetActualIndex) {
    draggedColumnIndex.value = null;
    dragOverColumnIndex.value = null;
    return;
  }

  const dragged = columnConfigs.value[draggedActualIndex];
  const target = columnConfigs.value[targetActualIndex];

  if (!dragged || !target) {
    draggedColumnIndex.value = null;
    dragOverColumnIndex.value = null;
    return;
  }

  // 不允许移动功能名称列
  if (dragged.prop === 'function' || target.prop === 'function') {
    draggedColumnIndex.value = null;
    dragOverColumnIndex.value = null;
    return;
  }

  // 交换位置
  const newConfigs = [...columnConfigs.value];
  newConfigs.splice(draggedActualIndex, 1);
  newConfigs.splice(targetActualIndex, 0, dragged);
  columnConfigs.value = newConfigs;

  // 列配置的保存已移至配置管理页面，这里只更新本地显示
  // 如需持久化，请到"配置管理"页面保存

  draggedColumnIndex.value = null;
  dragOverColumnIndex.value = null;
};

// 列标题拖拽离开
  const handleColumnDragLeave = () => {
  // 不清除 dragOverColumnIndex，保持悬停效果
};

// 列标题拖拽结束
  const handleColumnDragEnd = () => {
    draggedColumnIndex.value = null;
    dragOverColumnIndex.value = null;
  };

// 从Pinia store获取配置选项（确保响应式）
  const configOptions = computed(() => ({
  clientGroups: configStore.config.clientGroups || [],
  competitors: configStore.config.competitors || [],
  tags: configStore.config.tags || [],
  developGroups: configStore.config.developGroups || [],
  phases: configStore.config.phases || [],
}));

  const filters = ref(pfdCreateFunctionFilters());

  const pagination = ref({
  page: 1,
  pageSize: 20,
  total: 0,
});

  const pfdQueryResult = computed(() => pfdQueryFunctions(
    functionStore.activeFunctionList,
    {
      keyword: searchKeyword.value,
      filters: filters.value,
      sort: sortConfig.value,
      pagination: pagination.value,
    },
  ));

  const tableData = computed(() => {
    const result = pfdQueryResult.value;
    pagination.value.total = result.total;
    return result.pageItems;
  });

// 列排序处理
  const handleColumnSort = (prop: string, order: 'ascending' | 'descending' | null) => {
  // 使用 tabStore 保存排序状态
  // 当 order 为 null 时，只有当 prop 与当前排序的 prop 相同时，才清除排序状态
  // 这样可以正确识别当前列的排序状态，实现循环切换：null -> ascending -> descending -> null
  if (order === null && sortConfig.value.prop === prop) {
    // 清除排序状态（同一列的第三次点击）
    (tabStore as any).setFunctionListSort(null, null);
  } else {
    // 设置新的排序状态
    (tabStore as any).setFunctionListSort(prop, order);
  }

  // 排序后重置到第一页
  pagination.value.page = 1;
};

  const pfdFilterOptions = computed(() =>
    pfdCollectFunctionFilterOptions(functionStore.activeFunctionList),
  );
  const clientGroupOptions = computed(() => pfdFilterOptions.value.clientGroups);
  const competitorOptions = computed(() => pfdFilterOptions.value.competitors);
  const yearOptions = computed(() => pfdFilterOptions.value.years);
  const tagOptions = computed(() => pfdFilterOptions.value.tags);
  const phaseOptions = computed(() => pfdFilterOptions.value.phases);
  const developGroupOptions = computed(() => pfdFilterOptions.value.developGroups);

// 判断是否有激活的筛选条件
  const hasActiveFilters = computed(() =>
    pfdHasActiveFunctionFilters(searchKeyword.value, filters.value),
  );

// 筛选条件变化时重置分页
  const handleFilterChange = () => {
  pagination.value.page = 1;
};

// 外包筛选变化处理（互斥）
  const handleOutsourceFilterChange = (values: boolean[]) => {
  filters.value.hasOutsource = pfdNormalizeBooleanSelection(values);
  handleFilterChange();
};

// 评估筛选变化处理（互斥）
  const handleEvaluatedFilterChange = (values: boolean[]) => {
  filters.value.hasEvaluated = pfdNormalizeBooleanSelection(values);
  handleFilterChange();
};

// 需求筛选变化处理（互斥）
  const handleRequirementFilterChange = (values: boolean[]) => {
  filters.value.hasRequirement = pfdNormalizeBooleanSelection(values);
  handleFilterChange();
};

// 加载数据（从后端）
  const pfdLoadDataFromBackend = async (mode: PfdFunctionLoadMode) => {
  loading.value = true;
  try {
    return await functionStore.loadFromBackend(mode);
  } catch (error) {
    console.error('加载数据失败', error);
    if (mode === 'require-backend') throw error;
  } finally {
    loading.value = false;
  }
};

  const loadData = async () => pfdLoadDataFromBackend('prefer-backend');

// 刷新视图（重新渲染）
  const refresh = async () => {
  // 重新从后端加载数据
  await pfdLoadDataFromBackend('require-backend');
};

  const {
    drawerVisible,
    drawerEditMode,
    drawerIsNew,
    drawerDirty,
    drawerBusy,
    currentFunction,
    drawerSize,
    handleViewDetail,
    handleEdit,
    handleAdd,
    handleDrawerCloseGuard,
    handleDetailSave,
    handleDetailClose,
    handleDetailDirtyChange,
  } = pfdUseFunctionEditorController(refresh);

// 处理刷新按钮点击
  const handleRefresh = async () => {
  try {
    await refresh();
    message.success('已刷新');
  } catch (error) {
    message.error(`刷新失败：${pfdDescribeFunctionLoadError(error)}`);
  }
};

  const handleSelectionChange = (selection: FunctionItem[]) => {
  selectedIds.value = selection.map(item => item.id!).filter(Boolean);
};

onMounted(async () => {
  // 配置已从HomeView的onMounted中加载到Pinia，这里重新初始化列配置以确保使用最新配置
  initColumnConfigs();

  // 如果 store 中没有数据，从后端加载
  if (functionStore.functionList.length === 0) {
    await loadData();
  }
});

// 监听config变化，更新列配置
watch(() => configStore.config?.functionListColumns, () => {
  initColumnConfigs();
}, { deep: true });

  return {
    // Refs
    attributesExpanded,
    loading,
    searchKeyword,
    selectedIds,
    drawerVisible,
    drawerEditMode,
    drawerIsNew,
    drawerDirty,
    drawerBusy,
    currentFunction,
    drawerSize,
    filters,
    pagination,
    draggedColumnIndex,
    dragOverColumnIndex,

    // Computed
    canFunctionView,
    canFunctionUpdate,
    tableHeight,
    sortConfig,
    visibleColumnConfigs,
    tableData,
    configOptions,
    clientGroupOptions,
    competitorOptions,
    yearOptions,
    tagOptions,
    phaseOptions,
    developGroupOptions,
    hasActiveFilters,

    // Stores
    functionStore,

    // Methods
    loadData,
    handleRefresh,
    handleAdd,
    handleEdit,
    handleViewDetail,
    handleSelectionChange,
    handleColumnSort,
    handleColumnDragStart,
    handleColumnDragOver,
    handleColumnDrop,
    handleColumnDragEnd,
    handleColumnDragLeave,
    isColumnDragging,
    handleFilterChange,
    handleOutsourceFilterChange,
    handleEvaluatedFilterChange,
    handleRequirementFilterChange,
    handleDrawerCloseGuard,
    handleDetailSave,
    handleDetailClose,
    handleDetailDirtyChange,
    formatOutsourceCost,
    formatDateTime,
    hasPermission,
    // 暴露方法供父组件调用
    refresh,
  };
}
