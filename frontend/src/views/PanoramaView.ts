import { ref, computed, onMounted, onUpdated, nextTick, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { message } from '../utils/message';
import html2canvas from 'html2canvas';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore, type ConfigData } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useModificationStore } from '../stores/modificationStore';
import { useAuthStore } from '../stores/authStore';
import { getYearColor, getPanoramaConfig } from '../config/year-color.config';
import { getContrastColor } from '../utils/color';
import { calculateModifiedFields, calculateChanges } from '../utils/modification';
import { formatOutsourceCost, formatPersonMonths } from '../utils/format';
import { hasPermission } from '../utils/permission';
import { evaluationApi } from '../api/evaluation';
import { dataApi } from '../api/data';
import type { FunctionItem } from '../api/data';
import { pfdDescribeFunctionLoadError } from '../domain/PfdFunctionLoad';
import {
  pfdAnalyzePanoramaEvaluationChange,
  pfdMatchesPanoramaEvaluationResponse,
  pfdMatchesPanoramaFunctionResponse,
  pfdPlanPanoramaBatchSave,
  pfdResolvePanoramaEvaluationValues,
  type PfdPanoramaEvaluationResult,
} from '../domain/PfdPanoramaBatchEvaluation';

type PfdPanoramaFunctionSaveResult =
  | { id: number; success: true }
  | { id: number; success: false; error: string };

export function usePanoramaView() {
  const functionStore = useFunctionStore();
  const configStore = useConfigStore();
  const tabStore = useTabStore();
  const modificationStore = useModificationStore();
  const attributesExpanded = ref(true);
  const loading = ref(false);
  const showLegend = ref(true);
const showPersonMonths = computed({
  get: () => tabStore.showPersonMonths,
  set: (value: boolean) => {
    (tabStore as any).setShowPersonMonths(value);
  }
});
const showOnlyOutsource = computed({
  get: () => tabStore.showOnlyOutsource,
  set: (value: boolean) => {
    (tabStore as any).setShowOnlyOutsource(value);
    refreshKey.value++; // 触发重新渲染
  }
});
const showAllPersonMonths = computed({
  get: () => tabStore.showAllPersonMonths,
  set: (value: boolean) => {
    (tabStore as any).setShowAllPersonMonths(value);
    refreshKey.value++; // 触发重新渲染
  }
});
// 全景图宽度：优先从缓存读取，如果没有则从config读取默认值
const getInitialPanoramaWidth = (): number => {
  // 如果tabStore中有缓存的宽度且不为0，使用缓存值
  if (tabStore.panoramaWidth && tabStore.panoramaWidth > 0) {
    return tabStore.panoramaWidth;
  }
  // 否则从config读取默认值
  const panorama = (configStore.config as ConfigData).panorama;
  return (panorama && panorama.width) || getPanoramaConfig().width;
};
const panoramaWidth = ref(getInitialPanoramaWidth());
const refreshKey = ref(0); // 用于强制重新渲染
const screenshotLoading = ref(false);

// 年份可见性控制（从 store 恢复）
const visibleYears = ref<Record<string, boolean>>(tabStore.visibleYears || {});

// 初始化年份可见性
const initVisibleYears = () => {
  // 如果 store 中已有数据，使用 store 中的数据
  if (Object.keys(tabStore.visibleYears).length > 0) {
    visibleYears.value = { ...tabStore.visibleYears };
    return;
  }

  // 否则初始化默认值（默认2024年不勾选，其他年份勾选）
  const years: Record<string, boolean> = {};
  yearColorConfig.value.forEach(config => {
    const key = getYearKey(config.year);
    if (config.year === 'before' || (typeof config.year === 'number' && config.year <= 2024)) {
      years[key] = false;
    } else {
      years[key] = true;
    }
  });
  visibleYears.value = years;
  // 保存到 store
  (tabStore as any).setVisibleYears(years);
};

// 获取年份的 key
const getYearKey = (year: number | 'before' | 'after'): string => {
  if (year === 'before') return 'before';
  if (year === 'after') return 'after';
  return String(year);
};

// 检查年份是否可见
const isYearVisible = (year: number): boolean => {
  // 找到年份对应的配置
  const config = yearColorConfig.value.find(c => {
    if (c.year === 'before' && year <= 2024) return true;
    if (c.year === 'after' && year >= 2030) return true;
    if (typeof c.year === 'number' && c.year === year) return true;
    return false;
  });

  if (!config) return true; // 如果没有配置，默认显示

  const key = getYearKey(config.year);
  return visibleYears.value[key] !== false; // 默认显示
};

// 年份可见性变化处理
const handleYearVisibilityChange = () => {
  // 保存到 store
  (tabStore as any).setVisibleYears(visibleYears.value);
  refreshKey.value++; // 触发重新渲染
};
const tableCardRef = ref<any>();
type GroupByType = 'clientGroup' | 'targetYear' | 'competitor' | 'tag' | 'developGroup' | 'personMonths';

// 从 tabStore 恢复行列分组设置
const rowGroupBy = ref<GroupByType>(tabStore.rowGroupBy);
const colGroupBy = ref<GroupByType>(tabStore.colGroupBy);

// 拖拽相关
const draggedItem = ref<FunctionItem | null>(null);
const dragOverCell = ref<string | null>(null);

// 编辑对话框相关
const dialogVisible = ref(false);
const dialogTitle = ref('编辑功能');
const editingId = ref<number | null>(null);
const formData = ref<Partial<FunctionItem>>({});
const authStore = useAuthStore();

// 批量评估相关
const batchEvaluationDialogVisible = ref(false);
const evaluationModifications = ref<Array<{
  id: number;
  functionName: string;
  personMonthsChange: boolean;
  oldPersonMonths?: number | null;
  newPersonMonths?: number | null;
  outsourceCostChange: boolean;
  oldOutsourceCost?: number | null;
  newOutsourceCost?: number | null;
}>>([]);
const batchEvaluationForm = ref({
  reason: '',
  autoAdopt: true, // 默认自动采纳
});

// 从Pinia store获取配置选项
const configOptions = computed(() => ({
  clientGroups: configStore.config.clientGroups || [],
  competitors: configStore.config.competitors || [],
  tags: configStore.config.tags || [],
  developGroups: configStore.config.developGroups || [],
  phases: configStore.config.phases || [],
}));

// 年份颜色配置（从 configStore 读取）
const yearColorConfig = computed(() => {
  const colors = configStore.config.yearColors || [];
  // 如果配置为空，返回空数组（getYearColor 会使用默认颜色）
  return colors;
});

// 将 tagIcons 转换为 Map，方便快速查找（computed 自动响应式更新）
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

// 简单的获取标签图标函数（直接从 Map 查找，无需查询）
const getTagIconForItem = (tag: string | string[] | undefined): string | undefined => {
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

// 全景图标题和副标题
const panoramaTitle = computed(() => {
  const panorama = (configStore.config as ConfigData).panorama;
  return (panorama && panorama.title) || '';
});

const panoramaSubtitle = computed(() => {
  const panorama = (configStore.config as ConfigData).panorama;
  return (panorama && panorama.subtitle) || '';
});

// 获取所有唯一的行分类（根据 rowGroupBy 选择）
const rows = computed(() => {
  refreshKey.value; // 依赖 refreshKey 来触发重新计算
  rowGroupBy.value; // 依赖 rowGroupBy 来触发重新计算
  showOnlyOutsource.value; // 依赖只显示有外包的选项来触发重新计算
  showAllPersonMonths.value; // 依赖显示全部人月选项来触发重新计算

  return getGroupValues(rowGroupBy.value);
});

// 获取所有唯一的列分类（根据 colGroupBy 选择）
const columns = computed(() => {
  refreshKey.value; // 依赖 refreshKey 来触发重新计算
  colGroupBy.value; // 依赖 colGroupBy 来触发重新计算
  showOnlyOutsource.value; // 依赖只显示有外包的选项来触发重新计算
  showAllPersonMonths.value; // 依赖显示全部人月选项来触发重新计算

  const values = getGroupValues(colGroupBy.value);

  return values;
});

// 根据分组类型获取值列表
const getGroupValues = (groupBy: GroupByType): (string | number)[] => {
  // 基础过滤函数：年份可见性和外包费用过滤
  const baseFilter = (item: FunctionItem) => {
    // 年份可见性过滤
    if (item.targetYear && !isYearVisible(item.targetYear)) {
      return false;
    }
    // 如果勾选了"只显示有外包的条目"，过滤掉没有外包费用的数据
    if (showOnlyOutsource.value && !hasOutsourceCost(item)) {
      return false;
    }
    return true;
  };

  if (groupBy === 'targetYear') {
    const years = [...new Set(functionStore.activeFunctionList
      .filter(item => item.targetYear && baseFilter(item))
      .map(item => item.targetYear)
      .filter(Boolean))];
    return years.sort((a, b) => (a || 0) - (b || 0));
  } else if (groupBy === 'clientGroup') {
    const groups = [...new Set(functionStore.activeFunctionList
      .filter(baseFilter)
      .map(item => item.clientGroup)
      .filter(Boolean))];
    return groups.sort();
  } else if (groupBy === 'competitor') {
    const competitors = [...new Set(functionStore.activeFunctionList
      .filter(baseFilter)
      .map(item => item.competitor)
      .filter(Boolean))];
    return competitors.sort();
  } else if (groupBy === 'tag') {
    const tags = [...new Set(functionStore.activeFunctionList
      .filter(baseFilter)
      .map(item => item.tag)
      .filter(Boolean))];
    return tags.sort();
  } else if (groupBy === 'developGroup') {
    const groups = [...new Set(functionStore.activeFunctionList
      .filter(baseFilter)
      .map(item => item.developGroup)
      .filter(Boolean))];
    return groups.sort();
  } else if (groupBy === 'personMonths') {
    if (showAllPersonMonths.value) {
      // 显示全部人月：1-12人月 + 多于12人月（包括没有记录的人月）
      const allCategories: string[] = [];
      for (let i = 1; i <= 12; i++) {
        allCategories.push(`${i}人月`);
      }
      allCategories.push('多于12人月');
      return allCategories;
    } else {
      // 只显示存在的人月分类
      const personMonthCategories = new Set<string>();
      functionStore.activeFunctionList
        .filter(baseFilter)
        .forEach(item => {
          const pm = item.personMonths;
          if (pm != null && pm !== undefined) {
            const num = typeof pm === 'string' ? parseFloat(pm) : pm;
            if (!isNaN(num) && num > 0) {
              if (num <= 12) {
                personMonthCategories.add(`${Math.ceil(num)}人月`);
              } else {
                personMonthCategories.add('多于12人月');
              }
            }
          }
        });
      // 排序：1人月到12人月，然后是多于12人月
      const sorted = Array.from(personMonthCategories).sort((a, b) => {
        if (a === '多于12人月') return 1;
        if (b === '多于12人月') return -1;
        const aNum = parseInt(a);
        const bNum = parseInt(b);
        return aNum - bNum;
      });
      return sorted;
    }
  }
  return [];
};


// 创建单元格数据的 computed map，确保响应式
const cellDataMap = computed(() => {
  refreshKey.value; // 依赖 refreshKey 来触发重新计算
  rowGroupBy.value; // 依赖 rowGroupBy 来触发重新计算
  colGroupBy.value; // 依赖 colGroupBy 来触发重新计算
  visibleYears.value; // 依赖年份可见性来触发重新计算
  showOnlyOutsource.value; // 依赖只显示有外包的选项来触发重新计算
  showAllPersonMonths.value; // 依赖显示全部人月选项来触发重新计算

  const map = new Map<string, FunctionItem[]>();
  functionStore.activeFunctionList.forEach(item => {
    // 过滤掉未勾选年份的数据
    if (item.targetYear && !isYearVisible(item.targetYear)) {
      return;
    }

    // 如果勾选了"只显示有外包的条目"，过滤掉没有外包费用的数据
    if (showOnlyOutsource.value && !hasOutsourceCost(item)) {
      return;
    }

    const rowValue = getItemValue(item, rowGroupBy.value);
    const colValue = getItemValue(item, colGroupBy.value);
    const key = `${rowValue}-${colValue}`;
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key)!.push(item);
  });
  return map;
});

// 将人月值转换为分类字符串
const convertPersonMonthsToCategory = (personMonths: number | string | null | undefined): string => {
  if (personMonths == null || personMonths === undefined) return '';
  const num = typeof personMonths === 'string' ? parseFloat(personMonths) : personMonths;
  if (isNaN(num) || num <= 0) return '';
  if (num <= 12) {
    return `${Math.ceil(num)}人月`;
  } else {
    return '多于12人月';
  }
};

// 获取数据项中指定字段的值
const getItemValue = (item: FunctionItem, groupBy: GroupByType): string | number => {
  if (groupBy === 'targetYear') return item.targetYear || '';
  if (groupBy === 'clientGroup') return item.clientGroup || '';
  if (groupBy === 'competitor') return item.competitor || '';
  if (groupBy === 'tag') return item.tag || '';
  if (groupBy === 'developGroup') return item.developGroup || '';
  if (groupBy === 'personMonths') return convertPersonMonthsToCategory(item.personMonths);
  return '';
};

// 获取单元格数据
const getCellData = (row: string | number, col: string | number): FunctionItem[] => {
  const key = `${row}-${col}`;
  return cellDataMap.value.get(key) || [];
};

// 获取行标签显示文本
const getRowLabel = (row: string | number): string => {
  if (rowGroupBy.value === 'targetYear') {
    return `${row}年`;
  } else {
    return String(row);
  }
};

// 获取列标签显示文本
const getColumnLabel = (col: string | number): string => {
  if (colGroupBy.value === 'targetYear') {
    return `${col}年`;
  } else {
    return String(col);
  }
};

// 获取分组标签文本（用于属性面板显示）
const getGroupLabel = (groupBy: GroupByType): string => {
  const labelMap: Record<GroupByType, string> = {
    'clientGroup': '自定义分组',
    'targetYear': '目标年份',
    'competitor': '对标软件',
    'tag': '标签',
    'developGroup': '开发分组',
    'personMonths': '人月',
  };
  return labelMap[groupBy] || String(groupBy);
};

// 行分类改变时的处理
const handleRowGroupChange = () => {
  // 如果行和列选择了相同的分类，自动调整列分类
  if (rowGroupBy.value === colGroupBy.value) {
    // 默认切换到 competitor
    if (rowGroupBy.value !== 'competitor') {
      colGroupBy.value = 'competitor';
    } else {
      colGroupBy.value = 'clientGroup';
    }
  }
  // 保存到 tabStore
  (tabStore as any).setRowGroupBy(rowGroupBy.value);
  (tabStore as any).setColGroupBy(colGroupBy.value);
};

// 列分类改变时的处理
const handleColGroupChange = () => {
  // 如果行和列选择了相同的分类，自动调整行分类
  if (rowGroupBy.value === colGroupBy.value) {
    // 默认切换到 clientGroup
    if (colGroupBy.value !== 'clientGroup') {
      rowGroupBy.value = 'clientGroup';
    } else {
      rowGroupBy.value = 'targetYear';
    }
  }
  // 保存到 tabStore
  (tabStore as any).setRowGroupBy(rowGroupBy.value);
  (tabStore as any).setColGroupBy(colGroupBy.value);
};


// 判断是否有外包费用
const hasOutsourceCost = (item: FunctionItem): boolean => {
  return (item.outsourceCost ?? 0) > 0;
};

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

const pfdReloadPanoramaFromBackend = async () => {
  loading.value = true;
  try {
    await functionStore.loadFromBackend('require-backend');
    refreshKey.value++;
  } finally {
    loading.value = false;
  }
};

const pfdNotifyPanoramaRefreshFailure = (error: unknown) => {
  message.error(`刷新失败：${pfdDescribeFunctionLoadError(error)}`);
};

// 刷新视图并以后台数据校准缓存
const handleRefresh = async () => {
  if (loading.value) {
    message.info('正在处理，请稍候');
    return;
  }
  // 如果有未保存的修改，提示用户
  if ((modificationStore as any).hasUnsavedChanges) {
    try {
      await ElMessageBox.confirm(
        `您有 ${(modificationStore as any).modificationCount} 条未保存的修改，刷新后这些修改将丢失。是否先保存修改？`,
        '提示',
        {
          type: 'warning',
          confirmButtonText: '先保存',
          cancelButtonText: '直接刷新',
          distinguishCancelAndClose: true,
        }
      );
      // 用户选择先保存
      await handleSaveAllChanges();
      if ((modificationStore as any).hasUnsavedChanges) return;
      await pfdReloadPanoramaFromBackend();
      message.success('视图已刷新');
    } catch (error: unknown) {
      // 用户选择直接刷新或取消
      if (error === 'cancel') {
        try {
          // 后台恢复成功后再清除修改，失败时保留完整编辑现场
          await pfdReloadPanoramaFromBackend();
          (modificationStore as any).clearAllModifications();
          message.success('视图已刷新');
        } catch (loadError) {
          pfdNotifyPanoramaRefreshFailure(loadError);
        }
      } else if (error !== 'close') {
        pfdNotifyPanoramaRefreshFailure(error);
      }
      // 如果是关闭对话框，不做任何操作
    }
  } else {
    try {
      await pfdReloadPanoramaFromBackend();
      message.success('视图已刷新');
    } catch (error) {
      pfdNotifyPanoramaRefreshFailure(error);
    }
  }
};

// 截图功能
const handleScreenshot = async () => {
  screenshotLoading.value = true;
  try {
    let cardElement: HTMLElement | null = null;

    // 尝试多种方式获取 el-card 元素
    if (tableCardRef.value) {
      // Element Plus 组件引用方式
      if ((tableCardRef.value as any).$el) {
        cardElement = (tableCardRef.value as any).$el;
      } else if (tableCardRef.value instanceof HTMLElement) {
        cardElement = tableCardRef.value;
      }
    }

    // 如果 ref 方式失败，尝试通过类名查找
    if (!cardElement) {
      const cardElements = document.querySelectorAll('.table-card');
      if (cardElements.length > 0) {
        cardElement = cardElements[0] as HTMLElement;
      }
    }

    if (!cardElement) {
      console.error('无法找到卡片元素');
      message.error('无法找到表格元素，请刷新页面重试');
      return;
    }

    // 获取表格元素以确定完整尺寸
    const tableElement = cardElement.querySelector('.group-table') as HTMLElement;

    // 获取完整内容的尺寸
    let fullWidth = cardElement.scrollWidth || cardElement.offsetWidth;
    let fullHeight = cardElement.scrollHeight || cardElement.offsetHeight;

    if (tableElement) {
      // 使用表格的实际尺寸
      const tableWidth = tableElement.scrollWidth || tableElement.offsetWidth;
      const tableHeight = tableElement.scrollHeight || tableElement.offsetHeight;
      fullWidth = Math.max(fullWidth, tableWidth);
      fullHeight = Math.max(fullHeight, tableHeight);
    }

    // 直接使用 html2canvas 截图整个元素
    // 使用 onclone 回调来临时移除滚动限制，让 html2canvas 能看到完整内容
    const canvas = await html2canvas(cardElement, {
      backgroundColor: '#ffffff',
      scale: 2, // 2倍清晰度
      useCORS: true,
      logging: false,
      allowTaint: true,
      width: fullWidth,
      height: fullHeight,
      windowWidth: fullWidth,
      windowHeight: fullHeight,
      scrollX: 0,
      scrollY: 0,
      onclone: (clonedDoc) => {
        // 在克隆的文档中，临时移除滚动限制，让 html2canvas 能看到完整内容
        const clonedCard = clonedDoc.querySelector('.table-card') as HTMLElement;
        if (clonedCard) {
          const clonedBody = clonedCard.querySelector('.el-card__body') as HTMLElement;
          const clonedWrapper = clonedCard.querySelector('.table-wrapper') as HTMLElement;

          // 移除所有滚动限制
          if (clonedBody) {
            clonedBody.style.overflow = 'visible';
            clonedBody.style.maxHeight = 'none';
            clonedBody.style.height = 'auto';
          }
          if (clonedWrapper) {
            clonedWrapper.style.overflow = 'visible';
            clonedWrapper.style.maxHeight = 'none';
            clonedWrapper.style.height = 'auto';
          }
          clonedCard.style.overflow = 'visible';
          clonedCard.style.maxHeight = 'none';
          clonedCard.style.height = 'auto';

          // 确保表格也能完整显示
          const clonedTable = clonedCard.querySelector('.group-table') as HTMLElement;
          if (clonedTable) {
            clonedTable.style.height = 'auto';
          }
        }
      },
    });

    // 转换为图片并下载
    const dataURL = canvas.toDataURL('image/png');

    const link = document.createElement('a');
    const now = new Date();
    const dateStr = now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');
    link.download = `全景图_${dateStr}.png`;
    link.href = dataURL;
    link.click();

    message.success('截图已保存');
  } catch (error) {
    console.error('截图失败:', error);
    message.error('截图失败，请重试');
  } finally {
    screenshotLoading.value = false;
  }
};

// defineExpose 将在所有函数定义后调用（见文件末尾）

// 拖拽开始
const handleDragStart = (item: FunctionItem, event: DragEvent) => {
  draggedItem.value = item;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(item.id || ''));
  }
};

// 拖拽悬停
const handleDragOver = (row: string | number, col: string | number) => {
  dragOverCell.value = `${row}-${col}`;
};

// 拖拽离开
const handleDragLeave = () => {
  dragOverCell.value = null;
};

// 拖拽结束
const handleDragEnd = () => {
  // 如果拖拽没有成功放下，清理状态
  if (dragOverCell.value === null) {
    draggedItem.value = null;
  }
};

// 拖拽放下
const handleDrop = (targetRow: string | number, targetCol: string | number) => {
  dragOverCell.value = null;

  if (!draggedItem.value) {
    return;
  }

  const item = draggedItem.value;

  // 根据当前行和列分类方式确定源值和目标值
  const sourceRow = getItemValue(item, rowGroupBy.value);
  const sourceCol = getItemValue(item, colGroupBy.value);
  const targetRowValue = targetRow;
  const targetColValue = targetCol;

  // 如果拖拽到同一个单元格，不处理
  if (sourceRow === targetRowValue && sourceCol === targetColValue) {
    draggedItem.value = null;
    return;
  }

  // 构建更新对象
  const updateData: Partial<FunctionItem> = {};

  // 将人月分类字符串转换为数字值
  const convertPersonMonthsCategoryToValue = (category: string | number): number | undefined => {
    if (typeof category === 'number') return category;
    const str = String(category);
    if (str === '多于12人月') {
      return 13; // 设置为13，表示多于12
    }
    const match = str.match(/^(\d+)人月$/);
    if (match && match[1]) {
      return parseInt(match[1]);
    }
    return undefined;
  };

  // 更新行对应的字段
  if (rowGroupBy.value === 'targetYear') {
    updateData.targetYear = targetRowValue as number;
  } else if (rowGroupBy.value === 'clientGroup') {
    updateData.clientGroup = String(targetRowValue);
  } else if (rowGroupBy.value === 'competitor') {
    updateData.competitor = String(targetRowValue);
  } else if (rowGroupBy.value === 'tag') {
    updateData.tag = String(targetRowValue);
  } else if (rowGroupBy.value === 'developGroup') {
    updateData.developGroup = String(targetRowValue);
  } else if (rowGroupBy.value === 'personMonths') {
    const pmValue = convertPersonMonthsCategoryToValue(targetRowValue);
    if (pmValue !== undefined) {
      updateData.personMonths = pmValue;
    }
  }

  // 更新列对应的字段
  if (colGroupBy.value === 'targetYear') {
    updateData.targetYear = targetColValue as number;
  } else if (colGroupBy.value === 'clientGroup') {
    updateData.clientGroup = String(targetColValue);
  } else if (colGroupBy.value === 'competitor') {
    updateData.competitor = String(targetColValue);
  } else if (colGroupBy.value === 'tag') {
    updateData.tag = String(targetColValue);
  } else if (colGroupBy.value === 'developGroup') {
    updateData.developGroup = String(targetColValue);
  } else if (colGroupBy.value === 'personMonths') {
    const pmValue = convertPersonMonthsCategoryToValue(targetColValue);
    if (pmValue !== undefined) {
      updateData.personMonths = pmValue;
    }
  }

  // 前端修改数据：更新前端缓存并记录修改
  if (item.id) {
    // 优先从 modificationStore 中获取原始值（第一次拖动前的值）
    // 如果还没有记录过，才从 functionStore 中获取（此时还没有更新缓存）
    // 这样可以确保多次拖动时，始终使用第一次拖动前的原始值
    let originalItem = (modificationStore as any).getOriginalItem(item.id);
    if (!originalItem) {
      originalItem = functionStore.functionList.find(f => f.id === item.id);
    }

    // 使用 modificationStore 记录修改，同时保存原始值（只在第一次时保存）
    (modificationStore as any).addModification(item.id, updateData, originalItem);

    // 更新前端缓存
    const updatedItem = { ...item, ...updateData };
    (functionStore as any).updateFunctionInCache(updatedItem);

    // 立即触发刷新（因为 updateFunctionInCache 直接修改数组元素，不会触发响应式）
    refreshKey.value++;

    message.success('已移动，请记得保存');
  }

  draggedItem.value = null;
};

// 标签点击事件（双击）- 打开编辑对话框
const handleTagClick = (item: FunctionItem) => {
  if (!hasPermission('function.update')) {
    message.warning('您没有编辑功能的权限');
    return;
  }
  dialogTitle.value = '编辑功能';
  editingId.value = item.id || null;
  formData.value = {
    ...item,
    outsourceCost: item.outsourceCost ?? 0,
  };
  dialogVisible.value = true;
};

// 提交编辑 - 只记录到 modificationStore，不直接保存到数据库（和拖动一样）
const handleSubmit = async () => {
  if (!formData.value.function) {
    message.warning('功能名称不能为空');
    return;
  }

  if (!editingId.value) {
    message.error('无法获取功能ID');
    return;
  }

  // 优先从 modificationStore 中获取原始值（第一次编辑前的值）
  // 如果还没有记录过，才从 functionStore 中获取
  let originalItem = (modificationStore as any).getOriginalItem(editingId.value);
  if (!originalItem) {
    originalItem = functionStore.functionList.find(item => item.id === editingId.value);
  }

  if (!originalItem) {
    message.error('无法获取原始数据');
    return;
  }

  // 使用工具函数计算实际修改的字段（只包含真正变化的字段）
  const updateData = calculateModifiedFields(originalItem, formData.value);

  // 如果没有实际修改，提示用户
  if (Object.keys(updateData).length === 0) {
    message.info('没有检测到任何修改');
    dialogVisible.value = false;
    return;
  }

  // 使用 modificationStore 记录修改，同时保存原始值（只在第一次时保存）
  (modificationStore as any).addModification(editingId.value, updateData, originalItem);

  // 更新前端缓存
  const updatedItem = { ...originalItem, ...updateData };
  (functionStore as any).updateFunctionInCache(updatedItem);

  // 立即触发刷新（不调用 handleRefresh，避免触发保存提示）
  refreshKey.value++;

  // 关闭编辑对话框
  dialogVisible.value = false;

  // 提示用户记得保存（编辑时不弹出评估对话框，统一在保存时处理）
  message.success('已记录修改，请记得保存');
};

// 保存所有拖拽修改
const handleSaveAllChanges = async () => {
  if (loading.value) {
    message.info('正在处理，请稍候');
    return;
  }
  if (!hasPermission('function.update')) {
    message.warning('您没有保存功能的权限');
    return;
  }
  if (!(modificationStore as any).hasUnsavedChanges) {
    message.info('没有需要保存的修改');
    return;
  }

  // 检查是否有 personMonths 或 outsourceCost 的修改
  const modifications = (modificationStore as any).modifiedItemsArray as Array<[number, Partial<FunctionItem>]>;
  const evaluationItems: Array<{
    id: number;
    functionName: string;
    personMonthsChange: boolean;
    oldPersonMonths?: number | null;
    newPersonMonths?: number | null;
    outsourceCostChange: boolean;
    oldOutsourceCost?: number | null;
    newOutsourceCost?: number | null;
  }> = [];
  const missingOriginalIds: number[] = [];

  for (const [id, updateData] of modifications) {
    // 优先从 modificationStore 中获取原始值（这是拖拽前的值）
    const originalItem = (modificationStore as any).getOriginalItem(id) ||
      functionStore.functionList.find(item => item.id === id);
    if (!originalItem) {
      missingOriginalIds.push(id);
      continue;
    }

    const evaluationSnapshot = modificationStore.pfdGetEvaluationSnapshot(id);
    const evaluationChange = pfdAnalyzePanoramaEvaluationChange(
      originalItem,
      updateData,
      evaluationSnapshot,
    );

    if (evaluationChange.invalidatesEvaluationSnapshot) {
      modificationStore.pfdClearEvaluationSnapshot(id);
      if (
        evaluationSnapshot?.autoAdopt
        && updateData.adoptedEvaluationId === evaluationSnapshot.evaluationId
      ) {
        // 旧评估不再对应当前敏感值，恢复保存前的采纳关系。
        modificationStore.addModification(id, {
          adoptedEvaluationId: originalItem.adoptedEvaluationId ?? 0,
        });
      }
    }

    if (evaluationChange.requiresEvaluation) {
      const evaluationValues = pfdResolvePanoramaEvaluationValues(
        originalItem,
        updateData,
      );
      evaluationItems.push({
        id,
        functionName: originalItem.function || `功能 ${id}`,
        personMonthsChange: evaluationChange.personMonthsChange,
        oldPersonMonths: originalItem.personMonths ?? null,
        newPersonMonths: evaluationValues.personMonths,
        outsourceCostChange: evaluationChange.outsourceCostChange,
        oldOutsourceCost: originalItem.outsourceCost ?? null,
        newOutsourceCost: evaluationValues.outsourceCost,
      });
    }
  }

  if (missingOriginalIds.length > 0) {
    message.error(
      `无法校验 ${missingOriginalIds.length} 条修改的原始数据，请撤销这些修改后重试`,
    );
    return;
  }

  // 如果有评估相关的修改，先弹出评估对话框
  if (evaluationItems.length > 0) {
    evaluationModifications.value = evaluationItems;
    batchEvaluationForm.value = {
      reason: '',
      autoAdopt: true,
    };
    batchEvaluationDialogVisible.value = true;
    return;
  }

  // 没有评估相关的修改，直接保存
  await saveAllModifications();
};

// 执行批量评估并保存
const handleBatchEvaluation = async () => {
  if (loading.value) {
    message.info('正在处理，请稍候');
    return;
  }
  if (!batchEvaluationForm.value.reason?.trim()) {
    message.warning('请填写评估理由');
    return;
  }

  if (!authStore.user?.username) {
    message.error('请先登录');
    return;
  }

  if (!hasPermission('evaluation.create')) {
    message.warning('您没有创建评估的权限');
    return;
  }

  if (!hasPermission('function.update')) {
    message.warning('您没有保存功能的权限');
    return;
  }

  if (
    batchEvaluationForm.value.autoAdopt
    && !hasPermission('evaluation.update')
  ) {
    message.warning('自动采纳需要更新评估的权限');
    return;
  }

  let loadingMessage: { close: () => void } | null = null;
  try {
    const evaluator = authStore.user.username;
    const reason = batchEvaluationForm.value.reason.trim();
    const autoAdopt = batchEvaluationForm.value.autoAdopt;
    batchEvaluationDialogVisible.value = false;
    loading.value = true;
    loadingMessage = ElMessage({
      message: '正在创建评估记录...',
      type: 'info',
      duration: 0,
    });

    const evaluationPromises: Promise<PfdPanoramaEvaluationResult>[] = [];
    const evaluationTargetIds = evaluationModifications.value.map(item => item.id);
    const modificationIds = ((modificationStore as any).modifiedItemsArray as Array<[
      number,
      Partial<FunctionItem>,
    ]>).map(([id]) => id);

    // 为每条修改创建评估记录
    for (const item of evaluationModifications.value) {
      const modification = modificationStore.getModification(item.id);
      const originalItem = modificationStore.getOriginalItem(item.id)
        || functionStore.functionList.find(candidate => candidate.id === item.id);
      if (!modification || !originalItem) {
        evaluationPromises.push(Promise.resolve({
          success: false,
          id: item.id,
          error: new Error('评估所需的原始数据已失效'),
        }));
        continue;
      }
      const evaluationValues = pfdResolvePanoramaEvaluationValues(
        originalItem,
        modification,
      );

      // 创建评估记录
      const evaluationPromise = evaluationApi.createEvaluation({
        functionId: item.id,
        evaluator,
        personMonths: evaluationValues.personMonths,
        outsourceCost: evaluationValues.outsourceCost,
        reason,
      }).then(async (res): Promise<PfdPanoramaEvaluationResult> => {
        if (
          res.data.code === 200
          && pfdMatchesPanoramaEvaluationResponse(item.id, res.data.data)
        ) {
          const evaluation = res.data.data;

          // 如果自动采纳，更新功能的 adoptedEvaluationId
          if (autoAdopt) {
            // 先确认归档成功，再把采纳 ID 合并到待保存修改
            const archiveResponse = await evaluationApi.updateEvaluation(evaluation.id, {
              status: 'archived',
            });
            if (archiveResponse.data.code !== 200) {
              throw new Error(archiveResponse.data.message || '评估归档失败');
            }
            if (!pfdMatchesPanoramaEvaluationResponse(
                item.id,
                archiveResponse.data.data,
                evaluation.id,
              )) {
              throw new Error('评估归档响应与请求记录不一致');
            }
            modificationStore.addModification(item.id, {
              adoptedEvaluationId: evaluation.id,
            });
          } else {
            // 本轮不自动采纳时，显式恢复保存前的采纳关系。
            modificationStore.addModification(item.id, {
              adoptedEvaluationId: originalItem.adoptedEvaluationId ?? 0,
            });
          }

          modificationStore.pfdMarkEvaluationSnapshot(item.id, {
            personMonths: evaluationValues.personMonths,
            outsourceCost: evaluationValues.outsourceCost,
            evaluationId: evaluation.id,
            autoAdopt,
          });

          return { success: true, id: item.id, evaluationId: evaluation.id };
        } else {
          return {
            success: false,
            id: item.id,
            error: new Error(
              res.data.code === 200
                ? '评估响应与请求功能不一致'
                : res.data.message || '创建评估记录失败',
            ),
          };
        }
      }).catch((error: unknown): PfdPanoramaEvaluationResult => {
        return { success: false, id: item.id, error };
      });

      evaluationPromises.push(evaluationPromise);
    }

    const evaluationResults = await Promise.all(evaluationPromises);
    const savePlan = pfdPlanPanoramaBatchSave(
      modificationIds,
      evaluationTargetIds,
      evaluationResults,
    );
    const evaluationSuccessCount = savePlan.successfulEvaluationIds.length;
    const evaluationFailureCount = savePlan.failedEvaluationIds.length;

    if (evaluationSuccessCount === 0) {
      message.error('评估处理失败，请重试');
    } else if (evaluationFailureCount > 0) {
      message.warning(`成功创建 ${evaluationSuccessCount} 条评估记录，${evaluationFailureCount} 条失败`);
    } else {
      message.success(`成功创建 ${evaluationSuccessCount} 条评估记录`);
    }

    // 只保存评估成功项和无需评估的普通修改；失败项保留待重试
    if (savePlan.saveIds.length > 0) {
      await saveAllModifications(new Set(savePlan.saveIds));
    }
  } catch (error: any) {
    message.error('批量评估失败：' + (error.message || '未知错误'));
    console.error('批量评估失败:', error);
  } finally {
    loadingMessage?.close();
    loading.value = false;
  }
};

// 保存所有修改（不包含评估逻辑）
const saveAllModifications = async (allowedIds?: ReadonlySet<number>) => {
  const managesLoading = !loading.value;
  if (managesLoading) loading.value = true;
  try {
    const savePromises: Promise<PfdPanoramaFunctionSaveResult>[] = [];
    const errors: string[] = [];
    const modifications = ((modificationStore as any).modifiedItemsArray as Array<[
      number,
      Partial<FunctionItem>,
    ]>).filter(([id]) => !allowedIds || allowedIds.has(id));

    if (modifications.length === 0) return;

    // 批量保存所有修改（会记录 action）
    for (const [id, updateData] of modifications) {
      const promise = dataApi.updateFunction(id, updateData, authStore.user?.username || undefined)
        .then((res: any) => {
          if (
            res.data.code === 200
            && pfdMatchesPanoramaFunctionResponse(id, res.data.data)
          ) {
            // 更新前端缓存
            (functionStore as any).updateFunctionInCache(res.data.data);
            return { success: true, id } as const;
          } else {
            const errorMessage = res.data.code === 200
              ? '更新响应与请求功能不一致'
              : res.data.message || '更新失败';
            errors.push(`ID ${id}: ${errorMessage}`);
            return { success: false, id, error: errorMessage } as const;
          }
        })
        .catch((error: any) => {
          const errorMessage = error.response?.data?.message || error.message || '更新失败';
          errors.push(`ID ${id}: ${errorMessage}`);
          return { success: false, id, error: errorMessage } as const;
        });

      savePromises.push(promise);
    }

    const results = await Promise.all(savePromises);
    const successCount = results.filter(result => result.success).length;
    const failCount = results.length - successCount;

    if (successCount > 0) {
      results.forEach((result) => {
        if (result.success) {
          (modificationStore as any).clearModification(result.id);
        }
      });
      refreshKey.value++;
    }

    if (failCount === 0) {
      // 全部成功
      message.success(`成功保存 ${successCount} 条修改`);
    } else {
      // 部分失败
      message.warning(`保存完成：成功 ${successCount} 条，失败 ${failCount} 条`);
      console.error('保存失败的项目:', errors);
    }
  } catch (error: any) {
    message.error('保存失败：' + (error.message || '未知错误'));
    console.error('保存所有修改失败:', error);
  } finally {
    if (managesLoading) loading.value = false;
  }
};

// 获取字段变更列表（只显示实际修改的字段）
const getFieldChanges = (id: number, updateData: Partial<FunctionItem>) => {
  const originalItem = (modificationStore as any).getOriginalItem(id);
  return calculateChanges(originalItem, updateData);
};

// 获取功能名称（优先从原始值获取，如果没有则从当前列表获取）
const getFunctionName = (id: number): string => {
  // 优先从原始值获取（因为可能已经修改了功能名称）
  const originalItem = (modificationStore as any).getOriginalItem(id);
  if (originalItem?.function) {
    return originalItem.function;
  }

  // 如果原始值中没有，从当前列表获取
  const currentItem = functionStore.functionList.find(item => item.id === id);
  return currentItem?.function || '';
};

// 撤销所有修改
const handleRevertAllChanges = async () => {
  if (loading.value) {
    message.info('正在处理，请稍候');
    return;
  }
  if (!hasPermission('function.update')) {
    message.warning('您没有撤销修改的权限');
    return;
  }
  if (!(modificationStore as any).hasUnsavedChanges) {
    message.info('没有需要撤销的修改');
    return;
  }

  loading.value = true;
  try {
    await ElMessageBox.confirm(
      `确定要撤销所有 ${(modificationStore as any).modificationCount} 条未保存的修改吗？撤销后将恢复为原始数据。`,
      '确认撤销',
      {
        confirmButtonText: '确定撤销',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    // 重新从后端加载数据，恢复原始数据
    await functionStore.loadFromBackend('require-backend');

    // 清除所有修改记录
    (modificationStore as any).clearAllModifications();

    // 后台数据已经恢复，只需触发视图重算
    refreshKey.value++;

    message.success('已撤销所有修改，数据已恢复为原始状态');
  } catch (error: any) {
    // 用户取消操作
    if (error === 'cancel') {
      return;
    }
    // 其他错误
    message.error('撤销失败：' + (error.message || '未知错误'));
    console.error('撤销所有修改失败:', error);
  } finally {
    loading.value = false;
  }
};

// 监听 store 数据变化，自动刷新视图（使用防抖避免频繁刷新）
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
const triggerRefresh = () => {
  // 清除之前的定时器
  if (refreshTimer) {
    clearTimeout(refreshTimer);
  }
  // 延迟刷新，避免频繁更新
  refreshTimer = setTimeout(() => {
    refreshKey.value++;
    refreshTimer = null;
  }, 50); // 50ms 防抖，减少延迟感
};

// 监听数据长度变化（新增/删除时）
watch(
  () => functionStore.activeFunctionList.length,
  () => {
    triggerRefresh();
  }
);

// 监听数据引用变化（当数据被替换时，比如从后端重新加载）
watch(
  () => functionStore.functionList,
  () => {
    triggerRefresh();
  },
  { immediate: false }
);

// 监听全景图宽度变化，保存到 tabStore
watch(
  panoramaWidth,
  (newWidth) => {
    if (newWidth > 0) {
      (tabStore as any).setPanoramaWidth(newWidth);
    }
  }
);

// 监听配置加载，如果缓存中没有宽度，使用config中的默认值
watch(
  () => {
    const panorama = (configStore.config as ConfigData).panorama;
    return panorama && panorama.width;
  },
  (configWidth) => {
    // 如果tabStore中没有缓存的宽度（为0），且config中有宽度值，则使用config的值
    if (configWidth && configWidth > 0 && (!tabStore.panoramaWidth || tabStore.panoramaWidth === 0)) {
      panoramaWidth.value = configWidth;
      (tabStore as any).setPanoramaWidth(configWidth);
    }
  },
  { immediate: true }
);

// 监听年份颜色配置变化，初始化年份可见性
watch(
  () => yearColorConfig.value,
  (newConfig) => {
    if (newConfig && newConfig.length > 0 && Object.keys(visibleYears.value).length === 0) {
      initVisibleYears();
    }
  },
  { immediate: true }
);

// 监听全景图宽度变化，更新单元格列数
watch(
  () => panoramaWidth.value,
  () => {
    updateCellColumns();
  }
);

// 监听行和列数据变化，更新单元格列数
watch(
  () => [rows.value, columns.value],
  () => {
    updateCellColumns();
  }
);

// 更新单元格的列数类名（根据宽度动态调整）
const updateCellColumns = () => {
  nextTick(() => {
    const cells = document.querySelectorAll('.cell');
    cells.forEach((cell) => {
      const cellContent = cell.querySelector('.cell-content') as HTMLElement;
      if (cellContent) {
        const cellWidth = cell.getBoundingClientRect().width;
        if (cellWidth >= 300) {
          cellContent.classList.add('two-columns');
        } else {
          cellContent.classList.remove('two-columns');
        }
      }
    });
  });
};

// ResizeObserver 用于监听单元格宽度变化
let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  // 如果 tagIcons 或 yearColors 为空，强制重新加载（可能是旧缓存）
  if (!configStore.config.tagIcons || configStore.config.tagIcons.length === 0 ||
    !configStore.config.yearColors || configStore.config.yearColors.length === 0) {
    (configStore as any).forceReloadConfig();
  } else if (!configStore.loaded) {
    (configStore as any).loadConfig();
  }

  // 初始化年份可见性
  if (yearColorConfig.value && yearColorConfig.value.length > 0) {
    initVisibleYears();
  }

  // 初始化单元格列数
  updateCellColumns();

  // 使用 ResizeObserver 监听单元格宽度变化
  resizeObserver = new ResizeObserver(() => {
    updateCellColumns();
  });

  nextTick(() => {
    const cells = document.querySelectorAll('.cell');
    cells.forEach((cell) => {
      resizeObserver?.observe(cell);
    });
  });
});

onUpdated(() => {
  // 当数据更新时，重新更新单元格列数
  updateCellColumns();

  // 重新观察新的单元格
  nextTick(() => {
    const cells = document.querySelectorAll('.cell');
    cells.forEach((cell) => {
      resizeObserver?.observe(cell);
    });
  });
});

  return {
    // Refs
    attributesExpanded,
    loading,
    showLegend,
    showPersonMonths,
    showOnlyOutsource,
    showAllPersonMonths,
    panoramaWidth,
    screenshotLoading,
    visibleYears,
    rowGroupBy,
    colGroupBy,
    draggedItem,
    dragOverCell,
    dialogVisible,
    dialogTitle,
    editingId,
    formData,
    batchEvaluationDialogVisible,
    evaluationModifications,
    batchEvaluationForm,
    tableCardRef,

    // Computed
    panoramaTitle,
    panoramaSubtitle,
    rows,
    columns,
    configOptions,
    yearColorConfig,
    formDataOutsourceCostWan,

    // Stores
    functionStore,
    configStore,
    modificationStore,

    // Methods
    handleYearVisibilityChange,
    getYearKey,
    getTagIconForItem,
    getCellData,
    getRowLabel,
    getColumnLabel,
    getGroupLabel,
    handleRowGroupChange,
    handleColGroupChange,
    hasOutsourceCost,
    formatOutsourceCost,
    formatPersonMonths,
    handleRefresh,
    handleScreenshot,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDragEnd,
    handleDrop,
    handleTagClick,
    handleSubmit,
    handleSaveAllChanges,
    handleRevertAllChanges,
    handleBatchEvaluation,
    getFieldChanges,
    getFunctionName,
    getYearColor,
    getContrastColor,
    hasPermission,
  };
}
