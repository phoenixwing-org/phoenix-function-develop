/**
 * FunctionList 业务逻辑
 * 从 FunctionList.vue 中提取的业务逻辑
 */

import { ref, computed, onMounted, watch } from 'vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useAuthStore } from '../stores/authStore';
import { useOutputStore } from '../stores/outputStore';
import { useTableList } from '../composables/useTableList';
import { dataApi } from '../api/data';
import { formatOutsourceCost, formatDateTime } from '../utils/format';
import { hasPermission } from '../utils/permission';
import { message } from '../utils/message';
import type { FunctionItem } from '../api/data';
import type { ColumnConfig } from '../stores/configStore';
import { DEFAULT_FUNCTION_LIST_COLUMNS } from '../config/columnConfig';
import FunctionDetailView from './FunctionDetailView.vue';
import SortableTableHeader from '../components/SortableTableHeader.vue';

export function useFunctionList() {
  const attributesExpanded = ref(true);

  const functionStore = useFunctionStore();
  const configStore = useConfigStore();
  const tabStore = useTabStore();
  const authStore = useAuthStore();
  const loading = ref(false);

// 权限检查 computed（避免在循环中重复调用函数）
  const canFunctionView = computed(() => hasPermission('function.view'));
  const canFunctionUpdate = computed(() => hasPermission('function.update'));
  const searchKeyword = ref('');
  const selectedIds = ref<number[]>([]);
  const dialogVisible = ref(false);
  const dialogTitle = ref('添加功能');

// 抽屉相关状态
  const drawerVisible = ref(false);
  const drawerEditMode = ref(false);
  const drawerIsNew = ref(false);
  const currentFunction = ref<FunctionItem | null>(null);
  const drawerSize = computed(() => {
  return window.innerWidth * 0.85 + 'px';
});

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

  const filters = ref({
  clientGroup: '',
  competitor: '',
  hasOutsource: [] as boolean[], // 有外包筛选：[true] 有外包, [false] 无外包, [] 全部
  hasEvaluated: [] as boolean[], // 评估筛选：[true] 已评估, [false] 未评估, [] 全部
  hasRequirement: [] as boolean[], // 需求筛选：[true] 有需求, [false] 无需求, [] 全部
  targetYears: [] as number[], // 年份筛选
  tags: [] as string[], // 类型筛选
  phases: [] as string[], // 阶段筛选
  developGroups: [] as string[], // 开发分组筛选
});

  const pagination = ref({
  page: 1,
  pageSize: 20,
  total: 0,
});

  const formData = ref<Partial<FunctionItem>>({
  function: '',
  competitor: '',
  competitorMore: '',
  targetYear: new Date().getFullYear(),
  clientGroup: '',
  tag: '',
  developGroup: '',
  phase: '',
  fatherFunctionId: undefined,
  fatherFunction: '',
  personMonths: undefined,
  outsourceCost: 0,
});


// 外包费用万元输入的计算属性（用于编辑对话框）
  const formDataOutsourceCostWan = computed({
  get: () => {
    const cost = formData.value.outsourceCost ?? 0;
    return cost / 10000;
  },
  set: (value: number) => {
    formData.value.outsourceCost = value * 10000;
  }
});

  const tableData = computed(() => {
  // 使用未删除的数据列表（默认显示）
  let data = functionStore.activeFunctionList;

  // 搜索
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    data = data.filter((item: FunctionItem) => item.function?.toLowerCase().includes(keyword));
  }

  // 筛选
  if (filters.value.clientGroup) {
    data = data.filter((item: FunctionItem) => item.clientGroup === filters.value.clientGroup);
  }
  if (filters.value.competitor) {
    data = data.filter((item: FunctionItem) => item.competitor === filters.value.competitor);
  }

  // 有外包筛选
  if (filters.value.hasOutsource.length > 0) {
    data = data.filter((item: FunctionItem) => {
      const hasOutsource = (item.outsourceCost ?? 0) > 0;
      return filters.value.hasOutsource.includes(hasOutsource);
    });
  }

  // 评估筛选
  if (filters.value.hasEvaluated.length > 0) {
    data = data.filter((item: FunctionItem) => {
      const hasEvaluated = (item.adoptedEvaluationId ?? 0) > 0;
      return filters.value.hasEvaluated.includes(hasEvaluated);
    });
  }

  // 需求筛选
  if (filters.value.hasRequirement.length > 0) {
    data = data.filter((item: FunctionItem) => {
      // 判断是否有需求：requirementDetail 存在且 trim 后不为空
      // 统一处理 null、undefined、空字符串：都视为无需求
      const requirementDetail = item.requirementDetail;
      let hasRequirement = false;
      if (requirementDetail != null && typeof requirementDetail === 'string') {
        hasRequirement = requirementDetail.trim() !== '';
      }
      return filters.value.hasRequirement.includes(hasRequirement);
    });
  }

  // 年份筛选
  if (filters.value.targetYears.length > 0) {
    data = data.filter((item: FunctionItem) => filters.value.targetYears.includes(item.targetYear));
  }

  // 类型筛选
  if (filters.value.tags.length > 0) {
    data = data.filter((item: FunctionItem) => item.tag && filters.value.tags.includes(item.tag));
  }

  // 阶段筛选
  if (filters.value.phases.length > 0) {
    data = data.filter((item: FunctionItem) => item.phase && filters.value.phases.includes(item.phase));
  }

  // 开发分组筛选
  if (filters.value.developGroups.length > 0) {
    data = data.filter((item: FunctionItem) => item.developGroup && filters.value.developGroups.includes(item.developGroup));
  }

  // 排序
  if (sortConfig.value.prop && sortConfig.value.order) {
    const prop = sortConfig.value.prop;
    const order = sortConfig.value.order;

    data = [...data].sort((a, b) => {
      let aVal: any = (a as any)[prop];
      let bVal: any = (b as any)[prop];

      // 处理 null/undefined
      if (aVal == null) aVal = '';
      if (bVal == null) bVal = '';

      // 处理数字类型
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return order === 'ascending' ? aVal - bVal : bVal - aVal;
      }

      // 处理字符串类型
      const aStr = String(aVal);
      const bStr = String(bVal);

      if (order === 'ascending') {
        return aStr.localeCompare(bStr, 'zh-CN', { numeric: true });
      } else {
        return bStr.localeCompare(aStr, 'zh-CN', { numeric: true });
      }
    });
  }

  // 分页
  pagination.value.total = data.length;
  const start = (pagination.value.page - 1) * pagination.value.pageSize;
  const end = start + pagination.value.pageSize;
  return data.slice(start, end);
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

  const clientGroupOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.clientGroup).filter((x): x is string => Boolean(x)))];
});

  const competitorOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.competitor).filter((x): x is string => Boolean(x)))];
});

// 筛选选项
  const yearOptions = computed(() => {
  return [...new Set<number>(functionStore.activeFunctionList.map((item: FunctionItem) => item.targetYear).filter((x): x is number => Boolean(x)))].sort((a: number, b: number) => a - b);
});

  const tagOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.tag).filter((x): x is string => Boolean(x)))];
});

  const phaseOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.phase).filter((x): x is string => Boolean(x)))];
});

  const developGroupOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.developGroup).filter((x): x is string => Boolean(x)))];
});

// 判断是否有激活的筛选条件
  const hasActiveFilters = computed(() => {
  return !!(
    searchKeyword.value ||
    filters.value.clientGroup ||
    filters.value.competitor ||
    filters.value.hasOutsource.length > 0 ||
    filters.value.hasEvaluated.length > 0 ||
    filters.value.hasRequirement.length > 0 ||
    filters.value.targetYears.length > 0 ||
    filters.value.tags.length > 0 ||
    filters.value.phases.length > 0 ||
    filters.value.developGroups.length > 0
  );
});

// 筛选条件变化时重置分页
  const handleFilterChange = () => {
  pagination.value.page = 1;
};

// 外包筛选变化处理（互斥）
  const handleOutsourceFilterChange = (values: boolean[]) => {
  // 如果选中了一个选项，清空另一个选项
  if (values.length > 1) {
    // 保留最后选中的选项
    const lastValue = values[values.length - 1];
    if (lastValue !== undefined) {
      filters.value.hasOutsource = [lastValue];
    }
  }
  handleFilterChange();
};

// 评估筛选变化处理（互斥）
  const handleEvaluatedFilterChange = (values: boolean[]) => {
  // 如果选中了一个选项，清空另一个选项
  if (values.length > 1) {
    // 保留最后选中的选项
    const lastValue = values[values.length - 1];
    if (lastValue !== undefined) {
      filters.value.hasEvaluated = [lastValue];
    }
  }
  handleFilterChange();
};

// 需求筛选变化处理（互斥）
  const handleRequirementFilterChange = (values: boolean[]) => {
  // 如果选中了一个选项，清空另一个选项
  if (values.length > 1) {
    // 保留最后选中的选项
    const lastValue = values[values.length - 1];
    if (lastValue !== undefined) {
      filters.value.hasRequirement = [lastValue];
    }
  }
  handleFilterChange();
};

// 加载数据（从后端）
  const loadData = async () => {
  loading.value = true;
  try {
    await (functionStore as any).loadFromBackend();
  } catch (error) {
    console.error('加载数据失败', error);
  } finally {
    loading.value = false;
  }
};

// 刷新视图（重新渲染）
  const refresh = async () => {
  // 重新从后端加载数据
  await loadData();
};

// 处理刷新按钮点击
  const handleRefresh = () => {
  refresh();
  message.success('已刷新');
};

// 查看详情
  const handleViewDetail = (row: FunctionItem) => {
  currentFunction.value = { ...row };
  drawerEditMode.value = false;
  drawerIsNew.value = false;
  drawerVisible.value = true;
};

// 抽屉关闭前确认
  const handleDrawerBeforeClose = (done: () => void) => {
  if (drawerEditMode.value) {
    ElMessageBox.confirm('编辑内容未保存，确定要关闭吗？', '提示', {
      type: 'warning',
    }).then(() => {
      drawerEditMode.value = false;
      done();
    }).catch(() => {
      // 用户取消
    });
  } else {
    done();
  }
};

// 详情保存（调用后端API创建或更新）
  const handleDetailSave = async (data: FunctionItem | Partial<FunctionItem>) => {
  try {
    let res;
    const username = authStore.user?.username || undefined;

    if (drawerIsNew.value) {
      // 新建功能
      res = await dataApi.createFunction(data, username);
      if (res.data.code === 200 && res.data.data) {
        const newItem = res.data.data;
        // 输出新建功能信息到 output
        const outputStore = useOutputStore();
        outputStore.addOutput(`新建功能成功: ID ${newItem.id}, 名称: ${newItem.function}`, 'success');
        // 添加到前端缓存
        (functionStore as any).updateFunctionInCache(newItem);
        // 更新当前功能引用
        currentFunction.value = newItem;
        message.success(`创建成功，ID: ${newItem.id}`);
        drawerVisible.value = false;
        drawerEditMode.value = false;
        drawerIsNew.value = false;
        // 触发视图刷新
        refresh();
      } else {
        message.error(res.data.message || '创建失败');
      }
    } else {
      // 更新功能（可能是采纳操作，data 可能是完整的功能数据）
      if (!currentFunction.value?.id) {
        message.error('无法获取功能ID');
        return;
      }

      // 如果 data 是完整的功能数据（有 id），直接使用；否则调用 API 更新
      if ((data as FunctionItem).id && Object.keys(data).length > 3) {
        // 这是完整的功能数据（来自采纳操作）
        // 注意：采纳操作已经在 FunctionDetailView 中通过 dataApi.updateFunction 走后端并记录 Action
        // 这里只是同步前端缓存，用于更新 UI 显示
        const updatedItem = data as FunctionItem;
        // 更新前端缓存
        (functionStore as any).updateFunctionInCache(updatedItem);
        // 更新当前功能引用
        currentFunction.value = updatedItem;
        // 不关闭抽屉，保持查看状态
        drawerEditMode.value = false;
        // 触发视图刷新
        refresh();
      } else {
        // 这是部分更新数据，调用 API
        // 输出更新数据信息到 output
        const outputStore = useOutputStore();
        const updateFields = Object.keys(data).join(', ');
        outputStore.addOutput(`发送更新数据: ${updateFields}`, 'info');

        res = await dataApi.updateFunction(currentFunction.value.id, data, username);
        if (res.data.code === 200 && res.data.data) {
          const updatedItem = res.data.data;

          // 检查后端返回的 _noChange 标记（前后端双保险）
          if ((updatedItem as any)?._noChange) {
            outputStore.addOutput(`数据与数据库一致，无需更新`, 'info');
            message.info(res.data.message || '数据与数据库一致，无需更新');
            // 退出编辑模式，保持在详情视图（不关闭抽屉）
            drawerEditMode.value = false;
            drawerIsNew.value = false;
            return;
          }

          outputStore.addOutput(`更新功能成功: ID ${updatedItem.id}, 名称: ${updatedItem.function}`, 'success');
          // 更新前端缓存
          (functionStore as any).updateFunctionInCache(updatedItem);
          // 更新当前功能引用
          currentFunction.value = updatedItem;
          message.success(res.data.message || '更新成功');
          // 退出编辑模式，保持在详情视图（不关闭抽屉）
          drawerEditMode.value = false;
          drawerIsNew.value = false;
          // 触发视图刷新
          refresh();
        } else {
          message.error(res.data.message || '更新失败');
        }
      }
    }
  } catch (error: any) {
    const outputStore = useOutputStore();
    const errorMessage = error.response?.data?.message || error.message || (drawerIsNew.value ? '创建失败' : '更新失败');
    outputStore.addOutput(`❌ [功能列表编辑] ${drawerIsNew.value ? '创建' : '更新'}失败: ${errorMessage}`, 'error');
    message.error(errorMessage);
    console.error(`${drawerIsNew.value ? '创建' : '更新'}功能失败:`, error);
  }
};

// 详情取消
  const handleDetailCancel = () => {
  // 先切换到查看模式
  drawerEditMode.value = false;
  // 延迟关闭抽屉，让用户看到切换到查看模式的效果
  setTimeout(() => {
    drawerVisible.value = false;
    drawerEditMode.value = false;
    drawerIsNew.value = false;
    currentFunction.value = null;
  }, 300); // 300ms 延迟，让切换动画完成
};

// 详情关闭
  const handleDetailClose = () => {
  drawerVisible.value = false;
  drawerEditMode.value = false;
  drawerIsNew.value = false;
  currentFunction.value = null;
};

  const handleAdd = () => {
  // 使用抽屉模式
  currentFunction.value = null;
  drawerEditMode.value = true;
  drawerIsNew.value = true;
  drawerVisible.value = true;
};

  const handleEdit = (row: FunctionItem) => {
  // 使用抽屉模式
  currentFunction.value = { ...row };
  drawerEditMode.value = true;
  drawerIsNew.value = false;
  drawerVisible.value = true;

  // 兼容旧对话框模式：如果对话框还在使用，也设置formData
  // 注意：这里保留兼容性，但推荐使用抽屉模式
  formData.value = {
    ...row,
  };
  dialogTitle.value = '编辑功能';
  dialogVisible.value = false; // 默认使用抽屉，不打开对话框
};

// 对话框打开时的处理（兼容性）
  const handleDialogOpened = () => {
  // 如果对话框打开时formData没有id，说明是新建模式
  // 如果formData有id，说明是编辑模式，数据应该已经在handleEdit中设置了
  console.log('对话框打开，formData:', formData.value);
};

// 对话框表单提交（保留兼容性）
  const handleSubmit = async () => {
  try {
    // 验证必填字段
    if (!formData.value.function) {
      message.warning('请输入功能名称');
      return;
    }

    // 准备提交数据
    const submitData: Partial<FunctionItem> = { ...formData.value };

    let res;
    const isNew = !formData.value.id;

    const username = authStore.user?.username || undefined;

    if (isNew) {
      // 新建功能
      res = await dataApi.createFunction(submitData, username);
      if (res.data.code === 200 && res.data.data) {
        const newItem = res.data.data;
        // 添加到前端缓存
        (functionStore as any).updateFunctionInCache(newItem);
        message.success(`创建成功，ID: ${newItem.id}`);
        dialogVisible.value = false;
        // 重置表单
        formData.value = {
          function: '',
          competitor: '',
          competitorMore: '',
          targetYear: new Date().getFullYear(),
          clientGroup: '',
          tag: '',
          developGroup: '',
          phase: '',
          fatherFunctionId: undefined,
          fatherFunction: '',
          personMonths: undefined,
          outsourceCost: 0,
        };
        // 触发视图刷新
        refresh();
      } else {
        message.error(res.data.message || '创建失败');
      }
    } else {
      // 更新功能
      if (!formData.value.id) {
        message.error('无法获取功能ID');
        return;
      }
      res = await dataApi.updateFunction(formData.value.id, submitData, username);
      if (res.data.code === 200 && res.data.data) {
        const updatedItem = res.data.data;
        // 更新前端缓存
        (functionStore as any).updateFunctionInCache(updatedItem);
        message.success('更新成功');
        dialogVisible.value = false;
        // 触发视图刷新
        refresh();
      } else {
        message.error(res.data.message || '更新失败');
      }
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '操作失败';
    message.error(errorMessage);
    console.error('提交功能失败:', error);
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
    dialogVisible,
    dialogTitle,
    drawerVisible,
    drawerEditMode,
    drawerIsNew,
    currentFunction,
    drawerSize,
    filters,
    pagination,
    formData,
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
    formDataOutsourceCostWan,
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
    handleDrawerBeforeClose,
    handleDetailSave,
    handleDetailCancel,
    handleDetailClose,
    handleDialogOpened,
    handleSubmit,
    formatOutsourceCost,
    formatDateTime,
    hasPermission,
    // 暴露方法供父组件调用
    refresh,
  };
}
