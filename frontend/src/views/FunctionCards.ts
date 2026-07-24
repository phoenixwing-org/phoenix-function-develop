/**
 * FunctionCards 业务逻辑
 * 从 FunctionCards.vue 中提取的业务逻辑
 */

import { ref, computed, onMounted, watch } from 'vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { pfdUseFunctionEditorController } from '../composables/PfdFunctionEditorController';
import { formatOutsourceCost } from '../utils/format';
import { markdownToHtml, adjustHeadingLevels } from '../utils/markdown';
import { hasPermission } from '../utils/permission';
import { message } from '../utils/message';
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

export function useFunctionCards() {
  const attributesExpanded = ref(true);

// 每个卡片的需求详情查看模式（源码/预览）
  const requirementDetailViewModes = ref<Record<number, 'source' | 'preview'>>({});

  const functionStore = useFunctionStore();
  const configStore = useConfigStore();
  const tabStore = useTabStore();
  const loading = ref(false);

// 权限检查 computed（避免在循环中重复调用函数）
  const canFunctionView = computed(() => hasPermission('function.view'));
  const searchKeyword = ref('');
  const selectedIds = ref<number[]>([]);

// 排序状态（从 tabStore 恢复）
  const sortConfig = computed(() => tabStore.functionListSort);

// 排序字段和排序方式（用于UI控制）
  const sortField = ref<string | null>(null);
  const sortOrder = ref<'ascending' | 'descending' | null>(null);

// 初始化排序UI状态
watch(() => sortConfig.value, (newVal) => {
  if (newVal && newVal.prop && newVal.order) {
    sortField.value = newVal.prop;
    sortOrder.value = newVal.order;
  } else {
    sortField.value = null;
    sortOrder.value = null;
  }
}, { immediate: true });

// 获取排序字段标签
  const getSortFieldLabel = (prop: string): string => {
  const labels: Record<string, string> = {
    function: '功能名称',
    id: 'ID',
    targetYear: '目标年份',
    personMonths: '人月数',
    outsourceCost: '外包费用',
    clientGroup: '自定义分组',
    competitor: '对标软件',
    tag: '类型',
    developGroup: '开发分组',
    phase: '阶段',
    updatedAt: '更新时间',
    adoptedEvaluationId: '评估ID',
  };
  return labels[prop] || prop;
};

// 排序字段变化处理
  const handleSortFieldChange = (value: string | null) => {
  if (value) {
    // 如果之前没有排序方式，默认使用升序
    if (!sortOrder.value) {
      sortOrder.value = 'ascending';
    }
    (tabStore as any).setFunctionListSort(value, sortOrder.value);
  } else {
    // 清除排序
    (tabStore as any).setFunctionListSort(null, null);
    sortOrder.value = null;
  }
  pagination.value.page = 1;
};

// 排序方式变化处理
  const handleSortOrderChange = (value: 'ascending' | 'descending' | null) => {
  if (sortField.value && value) {
    (tabStore as any).setFunctionListSort(sortField.value, value);
  } else if (value === null) {
    // 清除排序
    (tabStore as any).setFunctionListSort(null, null);
    sortField.value = null;
  }
  pagination.value.page = 1;
};


// 从Pinia store获取配置选项（确保响应式）
  const configOptions = computed(() => ({
    clientGroups: configStore.config.clientGroups || [],
    competitors: configStore.config.competitors || [],
    tags: configStore.config.tags || [],
    developGroups: configStore.config.developGroups || [],
    phases: configStore.config.phases || [],
  }));

// 将 tagIcons 转换为 Map，方便快速查找
  const tagIconMap = computed(() => {
    const map = new Map<string, string>();
    if (configStore.config.tagIcons) {
    configStore.config.tagIcons.forEach(item => {
      if (item.tag && item.icon) {
        map.set(item.tag, item.icon);
      }
    });
  }
  return map;
});

// 获取标签图标
  const getTagIcon = (tag: string | string[] | undefined): string | undefined => {
  if (!tag) return undefined;

  // 处理多标签情况（数组或逗号分隔的字符串）
  let tags: string[] = [];
  if (Array.isArray(tag)) {
    tags = tag;
  } else if (typeof tag === 'string') {
    tags = tag.split(',').map(t => t.trim()).filter(t => t);
  }

  // 从 Map 中查找第一个匹配的标签图标
  for (const t of tags) {
    const icon = tagIconMap.value.get(t);
    if (icon) {
      return icon;
    }
  }

  return undefined;
};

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

  // 导出使用同一查询结果，不受分页限制。
  const allFilteredData = computed(() => pfdQueryResult.value.allItems);

  const pfdFilterOptions = computed(() =>
    pfdCollectFunctionFilterOptions(functionStore.activeFunctionList),
  );
  const clientGroupOptions = computed(() => pfdFilterOptions.value.clientGroups);
  const competitorOptions = computed(() => pfdFilterOptions.value.competitors);
  const yearOptions = computed(() => pfdFilterOptions.value.years);
  const tagOptions = computed(() => pfdFilterOptions.value.tags);
  const phaseOptions = computed(() => pfdFilterOptions.value.phases);
  const developGroupOptions = computed(() => pfdFilterOptions.value.developGroups);
  const evaluatorOptions = computed(() => pfdFilterOptions.value.evaluators);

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

// 导出为Markdown文档
  const handleExportMD = () => {
  const data = allFilteredData.value;

  if (data.length === 0) {
    message.warning('没有可导出的数据');
    return;
  }

  // 生成Markdown内容
  let mdContent = '# 需求文档\n\n';

  data.forEach((item, index) => {
    // 二级标题：序号. 功能名称（序号使用功能ID）
    const functionName = item.function || `功能${item.id}`;
    mdContent += `## ${item.id}. ${functionName}\n\n`;

    // 基本信息 - 使用4列表格格式（标题 | 值 | 标题 | 值）
    mdContent += '### 基本信息\n\n';

    // 收集所有基本信息字段，按4列组织（标题 | 值 | 标题 | 值）
    const infoData: Array<Array<string>> = [];

    // 第一行：ID | 值 | 目标年份 | 值
    const row1: string[] = [];
    row1.push('ID');
    row1.push(item.id ? String(item.id) : '-');
    row1.push('目标年份');
    row1.push(item.targetYear ? `${item.targetYear}年` : '-');
    infoData.push(row1);

    // 第二行：开发分组 | 值 | 类型 | 值
    const row2: string[] = [];
    row2.push('开发分组');
    row2.push(item.developGroup || '-');
    row2.push('类型');
    row2.push(item.tag || '-');
    infoData.push(row2);

    // 第三行：对标软件 | 值 | 自定义分组 | 值
    const row3: string[] = [];
    row3.push('对标软件');
    row3.push(item.competitor || '-');
    row3.push('自定义分组');
    row3.push(item.clientGroup || '-');
    infoData.push(row3);

    // 第四行：阶段 | 值 | 评估人 | 值
    const row4: string[] = [];
    row4.push('阶段');
    row4.push(item.phase || '-');
    row4.push('评估人');
    if (item.adoptedEvaluator) {
      row4.push(item.adoptedEvaluator);
    } else if (item.adoptedEvaluationId && item.adoptedEvaluationId > 0) {
      row4.push(`评估ID: ${item.adoptedEvaluationId}`);
    } else {
      row4.push('-');
    }
    infoData.push(row4);

    // 第五行：人月数 | 值 | 外包费用 | 值
    const row5: string[] = [];
    row5.push('人月数');
    row5.push(item.personMonths ? `${item.personMonths}人月` : '-');
    row5.push('外包费用');
    if (item.outsourceCost && item.outsourceCost > 0) {
      const wan = (item.outsourceCost / 10000).toFixed(1);
      row5.push(`${wan}万元`);
    } else {
      row5.push('-');
    }
    infoData.push(row5);

    // 生成4列表格
    mdContent += '| 字段 | 值 | 字段 | 值 |\n';
    mdContent += '|------|-----|------|-----|\n';
    infoData.forEach(row => {
      // 确保每行都有4列
      while (row.length < 4) {
        row.push('-');
      }
      mdContent += `| ${row.join(' | ')} |\n`;
    });
    mdContent += '\n';

    // 备注（如果有）
    if (item.remark && item.remark.trim()) {
      mdContent += '### 备注\n\n';
      mdContent += `${item.remark}\n\n`;
    }

    // 需求详情（如果有）
    if (item.requirementDetail && item.requirementDetail.trim()) {
      mdContent += '### 需求详情\n\n';
      // 调整需求详情中的标题级别
      const adjustedDetail = adjustHeadingLevels(item.requirementDetail);
      mdContent += `${adjustedDetail}\n\n`;
    }

    // 功能之间添加分隔线
    if (index < data.length - 1) {
      mdContent += '---\n\n';
    }
  });

  // 创建Blob并下载
  const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;

  // 生成文件名（包含时间戳）
  const now = new Date();
  const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
  link.download = `需求文档_${timestamp}.md`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  message.success(`已导出 ${data.length} 个功能的需求文档`);
};

onMounted(async () => {
  // 如果 store 中没有数据，从后端加载
  if (functionStore.functionList.length === 0) {
    await loadData();
  }
});

  return {
    // Refs
    attributesExpanded,
    requirementDetailViewModes,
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
    sortField,
    sortOrder,
    filters,
    pagination,

    // Computed
    canFunctionView,
    sortConfig,
    tagIconMap,
    configOptions,
    tableData,
    allFilteredData,
    clientGroupOptions,
    competitorOptions,
    yearOptions,
    tagOptions,
    phaseOptions,
    developGroupOptions,
    evaluatorOptions,
    hasActiveFilters,

    // Stores
    functionStore,

    // Methods
    getTagIcon,
    getSortFieldLabel,
    handleSortFieldChange,
    handleSortOrderChange,
    loadData,
    handleRefresh,
    handleExportMD,
    handleViewDetail,
    handleDrawerCloseGuard,
    handleDetailSave,
    handleDetailClose,
    handleDetailDirtyChange,
    handleAdd,
    handleFilterChange,
    handleOutsourceFilterChange,
    handleEvaluatedFilterChange,
    handleRequirementFilterChange,
    formatOutsourceCost,
    markdownToHtml,
    hasPermission,
    // 暴露方法供父组件调用
    refresh,
  };
}
