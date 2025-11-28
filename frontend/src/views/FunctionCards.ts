/**
 * FunctionCards 业务逻辑
 * 从 FunctionCards.vue 中提取的业务逻辑
 */

import { ref, computed, onMounted, watch } from 'vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useAuthStore } from '../stores/authStore';
import { useOutputStore } from '../stores/outputStore';
import { dataApi } from '../api/data';
import { formatOutsourceCost } from '../utils/format';
import { markdownToHtml } from '../utils/markdown';
import { hasPermission } from '../utils/permission';
import { message } from '../utils/message';
import type { FunctionItem } from '../api/data';
import FunctionDetailView from './FunctionDetailView.vue';

export function useFunctionCards() {
  const attributesExpanded = ref(true);

// 每个卡片的需求详情查看模式（源码/预览）
  const requirementDetailViewModes = ref<Record<number, 'source' | 'preview'>>({});

  const functionStore = useFunctionStore();
  const configStore = useConfigStore();
  const tabStore = useTabStore();
  const authStore = useAuthStore();
  const loading = ref(false);

// 权限检查 computed（避免在循环中重复调用函数）
  const canFunctionView = computed(() => hasPermission('function.view'));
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
  evaluators: [] as string[], // 评估人筛选（多选，属性面板）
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

// 格式化外包费用显示（元转万元，保留1位小数）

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

  // 评估人筛选（属性面板多选）
  if (filters.value.evaluators.length > 0) {
    data = data.filter((item: FunctionItem) => item.adoptedEvaluator && filters.value.evaluators.includes(item.adoptedEvaluator));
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

// 获取所有筛选后的数据（不受分页限制，用于导出）
  const allFilteredData = computed(() => {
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

  // 评估人筛选（属性面板多选）
  if (filters.value.evaluators.length > 0) {
    data = data.filter((item: FunctionItem) => item.adoptedEvaluator && filters.value.evaluators.includes(item.adoptedEvaluator));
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

  return data;
});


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

// 评估人选项（自动从数据中提取）
  const evaluatorOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.adoptedEvaluator).filter((x): x is string => Boolean(x)))].sort();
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
    filters.value.developGroups.length > 0 ||
    filters.value.evaluators.length > 0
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
    if (drawerIsNew.value) {
      // 新建功能
      res = await dataApi.createFunction(data, authStore.user?.username || undefined);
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

        res = await dataApi.updateFunction(currentFunction.value.id, data, authStore.user?.username || undefined);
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


// 对话框表单提交（保留兼容性）
  const handleSubmit = async () => {
  try {
    // 验证必填字段
    if (!formData.value.function) {
      message.warning('请输入功能名称');
      return;
    }

    let res;
    const isNew = !formData.value.id;

    if (isNew) {
      // 新建功能
      res = await dataApi.createFunction(formData.value, authStore.user?.username || undefined);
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
      res = await dataApi.updateFunction(formData.value.id, formData.value, authStore.user?.username || undefined);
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
    dialogVisible,
    dialogTitle,
    drawerVisible,
    drawerEditMode,
    drawerIsNew,
    currentFunction,
    drawerSize,
    sortField,
    sortOrder,
    filters,
    pagination,
    formData,

    // Computed
    canFunctionView,
    sortConfig,
    tagIconMap,
    configOptions,
    formDataOutsourceCostWan,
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
    handleDrawerBeforeClose,
    handleDetailSave,
    handleDetailCancel,
    handleDetailClose,
    handleAdd,
    handleSubmit,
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
