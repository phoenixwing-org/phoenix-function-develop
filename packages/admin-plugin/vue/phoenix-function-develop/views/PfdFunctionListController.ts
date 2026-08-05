import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  pfdCollectFunctionFilterOptions,
  pfdCreateFunctionFilters,
  pfdHasActiveFunctionFilters,
  pfdNormalizeBooleanSelection,
  pfdQueryFunctions,
  type PfdFunctionSortConfig,
} from '../domain/PfdFunctionQuery';
import {
  pfdCreateFunctionCreateRequest,
  pfdCreateFunctionUpdateRequest,
  pfdExecuteFunctionEditorSave,
  pfdOpenFunctionCreate,
  pfdOpenFunctionEdit,
  type PfdFunctionEditorState,
} from '../domain/PfdFunctionEditor';
import { storage } from '/@/cool';
import {
  pfdCreateFunction,
  pfdDeleteFunctions,
  pfdFetchFunctionCatalog,
  pfdUpdateFunction,
  type PfdFunctionCatalogItem,
  type PfdFunctionMutationInput,
} from '../api/PfdFunctionCatalogApi';
import {
  usePfdBusinessDictionary,
  type PfdBusinessDictionaryGroup,
  type PfdBusinessDictionaryItem,
} from '../adapters/PfdBusinessDictionary';
import { pfdFormatBusinessDictionaryValue, pfdTagIconFromDictionaryTags } from '../domain/PfdBusinessDictionaryCatalog';
import { pfdBuildFunctionCardsMarkdown } from '../domain/PfdFunctionCardsMarkdownExport';

type PfdColumnConfig = {
  prop: string;
  label: string;
  width?: number;
  fixed?: 'left' | 'right';
  visible?: boolean;
  sortable?: boolean;
};

const PFD_DEFAULT_FUNCTION_COLUMNS: PfdColumnConfig[] = [
  { prop: 'function', label: '功能名称', width: 200, fixed: 'left', visible: true, sortable: true },
  { prop: 'id', label: 'ID', width: 80, visible: true, sortable: true },
  { prop: 'competitor', label: '对标软件', width: 150, visible: true, sortable: true },
  { prop: 'competitorMore', label: '多个竞争方', width: 180, visible: true, sortable: true },
  { prop: 'targetYear', label: '目标年份', width: 100, visible: true, sortable: true },
  { prop: 'personMonths', label: '人月', width: 100, visible: true, sortable: true },
  { prop: 'outsourceCost', label: '外包费用', width: 120, visible: true, sortable: true },
  { prop: 'clientGroup', label: '自定义分组', width: 120, visible: true, sortable: true },
  { prop: 'tag', label: '标签', width: 100, visible: true, sortable: true },
  { prop: 'developGroup', label: '开发分组', width: 120, visible: true, sortable: true },
  { prop: 'phase', label: '阶段', width: 100, visible: true, sortable: true },
  { prop: 'fatherFunction', label: '父功能', width: 150, visible: false, sortable: true },
  { prop: 'fatherFunctionId', label: '父功能ID', width: 100, visible: false, sortable: true },
  { prop: 'updatedAt', label: '更新时间', width: 160, visible: true, sortable: true },
  { prop: 'adoptedEvaluationId', label: '采纳评估ID', width: 120, visible: true, sortable: true },
  { prop: 'attributes', label: '扩展属性', width: 120, visible: false, sortable: false },
];

const pfdFormatOutsourceCost = (value: number | null | undefined) =>
  value === null || value === undefined ? '-' : value.toLocaleString('zh-CN');

const pfdFormatDateTime = (value: string | null | undefined) => value || '-';

/**
 * Host API 适配仅在此文件发生：View template/style 与 PfdFunctionQuery 保持 Legacy 语义。
 */
export function useFunctionList() {
  // Primary 展开状态归消费者持有，并按真实插件 route ID 隔离；Wing 不保存业务页状态。
  const pfdPrimaryStateByView = reactive({
    'phoenix-function-develop-catalog': {
      filters: true,
      stats: true,
      columns: true,
    },
  });
  const primarySections = pfdPrimaryStateByView['phoenix-function-develop-catalog'];
  const loading = ref(false);
  const searchKeyword = ref('');
  const selectedIds = ref<number[]>([]);
  const drawerVisible = ref(false);
  const drawerEditMode = ref(false);
  const drawerIsNew = ref(false);
  const drawerDirty = ref(false);
  const drawerBusy = ref(false);
  const currentFunction = ref<PfdFunctionCatalogItem>();
  // 编辑字段为两列信息密度布局；限制桌面抽屉宽度，窄屏仍随视口收缩。
  const drawerSize = ref('min(92vw, 880px)');
  // Element Plus 当前泛型把 CheckboxGroup 收窄为 string | number；运行时仍保留 Legacy boolean 语义。
  const filters = ref<any>(pfdCreateFunctionFilters());
  const pagination = reactive({ page: 1, pageSize: 20, total: 0 });
  const sortConfig = ref<PfdFunctionSortConfig>({ prop: null, order: null });
  const draggedColumnIndex = ref<number | null>(null);
  const dragOverColumnIndex = ref<number | null>(null);
  const columns = ref<PfdColumnConfig[]>([...PFD_DEFAULT_FUNCTION_COLUMNS]);
  const functionStore = reactive({
    functionList: [] as PfdFunctionCatalogItem[],
    activeFunctionList: [] as PfdFunctionCatalogItem[],
  });
  const pfdCapabilityByLegacyCode: Record<string, string> = {
    'function.view': 'phoenix-function-develop:function:read',
    'function.create': 'phoenix-function-develop:function:create',
    'function.update': 'phoenix-function-develop:function:update',
    'function.delete': 'phoenix-function-develop:function:delete',
  };
  function hasPermission(code: string) {
    const capability = pfdCapabilityByLegacyCode[code] || code;
    const expected = capability.replace(/:/g, '/');
    const permissions = storage.get('base.menuPerms');
    return Array.isArray(permissions)
      && permissions.some(permission => String(permission).replace(/:/g, '/').includes(expected));
  }
  const canFunctionView = computed(() => hasPermission('function.view'));
  const canFunctionCreate = computed(() => hasPermission('function.create'));
  const canFunctionUpdate = computed(() => hasPermission('function.update'));
  const canFunctionDelete = computed(() => hasPermission('function.delete'));

  const pfdQueryResult = computed(() => pfdQueryFunctions(functionStore.activeFunctionList, {
    keyword: searchKeyword.value,
    filters: filters.value,
    sort: sortConfig.value,
    pagination,
  }));
  const tableData = computed(() => {
    pagination.total = pfdQueryResult.value.total;
    return pfdQueryResult.value.pageItems;
  });
  const allFilteredData = computed(() => pfdQueryResult.value.allItems);
  const pfdFilterOptions = computed(() => pfdCollectFunctionFilterOptions(functionStore.activeFunctionList));
  const businessDictionary = usePfdBusinessDictionary();
  const clientGroupDictionaryItems = businessDictionary.items('clientGroup', () => pfdFilterOptions.value.clientGroups);
  const competitorDictionaryItems = businessDictionary.items('competitor', () => pfdFilterOptions.value.competitors);
  const tagDictionaryItems = businessDictionary.items('tag', () => pfdFilterOptions.value.tags);
  const phaseDictionaryItems = businessDictionary.items('phase', () => pfdFilterOptions.value.phases);
  const developGroupDictionaryItems = businessDictionary.items('developGroup', () => pfdFilterOptions.value.developGroups);
  const visibleColumnConfigs = computed(() => columns.value.filter(column => column.visible !== false));
  const hasActiveFilters = computed(() => pfdHasActiveFunctionFilters(searchKeyword.value, filters.value));
  const tableHeight = computed(() => Math.max(280, (typeof window === 'undefined' ? 800 : window.innerHeight) - 270));

  const clientGroupOptions = computed<PfdBusinessDictionaryItem[]>(() => clientGroupDictionaryItems.value);
  const competitorOptions = computed<PfdBusinessDictionaryItem[]>(() => competitorDictionaryItems.value);
  const yearOptions = computed(() => pfdFilterOptions.value.years);
  const tagOptions = computed<PfdBusinessDictionaryItem[]>(() => tagDictionaryItems.value);
  const phaseOptions = computed<PfdBusinessDictionaryItem[]>(() => phaseDictionaryItems.value);
  const developGroupOptions = computed<PfdBusinessDictionaryItem[]>(() => developGroupDictionaryItems.value);
  const evaluatorOptions = computed(() => pfdFilterOptions.value.evaluators);
  const businessDictionaryOptions = computed<Record<PfdBusinessDictionaryGroup, PfdBusinessDictionaryItem[]>>(() => ({
    competitor: competitorDictionaryItems.value,
    clientGroup: clientGroupDictionaryItems.value,
    developGroup: developGroupDictionaryItems.value,
    phase: phaseDictionaryItems.value,
    tag: tagDictionaryItems.value,
  }));
  function isBusinessDictionaryColumn(prop: string): prop is PfdBusinessDictionaryGroup {
    return prop in businessDictionaryOptions.value;
  }
  function formatBusinessDictionaryValue(group: string, value: string | number | null | undefined): string {
    return pfdFormatBusinessDictionaryValue(
      businessDictionaryOptions.value[group as PfdBusinessDictionaryGroup] || [],
      value,
    );
  }
  function getTagIcon(tag: string | null | undefined): string {
    if (!tag) return '';
    const matched = tagDictionaryItems.value.find(item => item.value === tag);
    return matched ? pfdTagIconFromDictionaryTags(matched.tags) : '';
  }

  async function loadData() {
    loading.value = true;
    try {
      const catalog = await pfdFetchFunctionCatalog();
      functionStore.functionList = catalog.functions;
      functionStore.activeFunctionList = catalog.functions.filter(item => !item.deletedAt);
      if (catalog.functionListColumns?.length) columns.value = catalog.functionListColumns;
      pagination.page = 1;
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '功能列表加载失败');
      throw error;
    } finally {
      loading.value = false;
    }
  }

  async function refresh() { await loadData(); }
  async function handleRefresh() { await refresh(); ElMessage.success('已刷新'); }
  function handleExportCardsMarkdown() {
    if (!allFilteredData.value.length) {
      ElMessage.warning('没有可导出的数据');
      return;
    }
    const blob = new Blob([pfdBuildFunctionCardsMarkdown(allFilteredData.value)], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const now = new Date();
    const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
    link.href = url;
    link.download = `需求文档_${timestamp}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    ElMessage.success(`已导出 ${allFilteredData.value.length} 个功能的需求文档`);
  }
  function pfdApplyEditorState(state: PfdFunctionEditorState<PfdFunctionCatalogItem>) {
    drawerVisible.value = state.visible;
    drawerEditMode.value = state.editMode;
    drawerIsNew.value = state.isNew;
    drawerDirty.value = state.dirty;
    drawerBusy.value = state.busy;
    currentFunction.value = state.currentItem || undefined;
  }
  function handleAdd() {
    if (!canFunctionCreate.value) return;
    pfdApplyEditorState(pfdOpenFunctionCreate<PfdFunctionCatalogItem>());
  }
  function handleEdit(item?: PfdFunctionCatalogItem) {
    if (!canFunctionUpdate.value || !item) return;
    pfdApplyEditorState(pfdOpenFunctionEdit(item));
  }
  function handleViewDetail(item: PfdFunctionCatalogItem) { currentFunction.value = item; drawerEditMode.value = false; drawerIsNew.value = false; drawerDirty.value = false; drawerVisible.value = true; }
  function handleSelectionChange(selection: PfdFunctionCatalogItem[]) { selectedIds.value = selection.map(item => item.id).filter((id): id is number => id !== undefined); }
  async function handleDelete(items: readonly PfdFunctionCatalogItem[]) {
    const ids = [...new Set(items.map(item => item.id).filter((id): id is number => typeof id === 'number' && id > 0))];
    if (!canFunctionDelete.value || !ids.length) return;
    const label = ids.length === 1 ? `“${items[0]?.function || `功能 ${ids[0]}`}”` : `选中的 ${ids.length} 条功能资料`;
    try {
      await ElMessageBox.confirm(`确定归档${label}吗？归档后不会出现在功能列表中。`, '归档功能资料', { type: 'warning', confirmButtonText: '归档', cancelButtonText: '取消' });
    } catch { return; }
    drawerBusy.value = true;
    try {
      const result = await pfdDeleteFunctions(ids);
      const removed = new Set(result.ids);
      functionStore.functionList = functionStore.functionList.map(item => removed.has(item.id || 0) ? { ...item, deletedAt: result.deletedAt } : item);
      functionStore.activeFunctionList = functionStore.functionList.filter(item => !item.deletedAt);
      selectedIds.value = [];
      if (currentFunction.value?.id && removed.has(currentFunction.value.id)) drawerVisible.value = false;
      ElMessage.success(`已归档 ${result.deleted} 条功能资料`);
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '归档功能资料失败');
    } finally {
      drawerBusy.value = false;
    }
  }
  function handleColumnSort(prop: string, order: 'ascending' | 'descending' | null) { sortConfig.value = { prop, order }; }
  function handleColumnDragStart(index: number, event: DragEvent) { draggedColumnIndex.value = index; event.dataTransfer?.setData('text/plain', String(index)); }
  function handleColumnDragOver(event: DragEvent, index: number) { event.preventDefault(); dragOverColumnIndex.value = index; }
  function handleColumnDrop(event: DragEvent, index: number) { event.preventDefault(); const source = draggedColumnIndex.value; if (source === null || source === index) return; const next = [...columns.value]; const [moved] = next.splice(source, 1); next.splice(index, 0, moved); columns.value = next; }
  function handleColumnDragEnd() { draggedColumnIndex.value = null; dragOverColumnIndex.value = null; }
  function handleColumnDragLeave() { dragOverColumnIndex.value = null; }
  function isColumnDragging(index: number) { return draggedColumnIndex.value === index; }
  function handleFilterChange() { pagination.page = 1; }
  function handleOutsourceFilterChange(values: Array<boolean | string | number>) { filters.value.hasOutsource = pfdNormalizeBooleanSelection(values as boolean[]); handleFilterChange(); }
  function handleEvaluatedFilterChange(values: Array<boolean | string | number>) { filters.value.hasEvaluated = pfdNormalizeBooleanSelection(values as boolean[]); handleFilterChange(); }
  function handleRequirementFilterChange(values: Array<boolean | string | number>) { filters.value.hasRequirement = pfdNormalizeBooleanSelection(values as boolean[]); handleFilterChange(); }
  function handleSortFieldChange(prop: string | null) { sortConfig.value = { ...sortConfig.value, prop: prop || null }; handleFilterChange(); }
  function handleSortOrderChange(order: PfdFunctionSortConfig['order']) { sortConfig.value = { ...sortConfig.value, order }; handleFilterChange(); }
  async function handleDrawerCloseGuard() {
    if (!drawerDirty.value) return true;
    try {
      await ElMessageBox.confirm('当前修改尚未保存，确定关闭吗？', '放弃修改', { type: 'warning' });
      return true;
    } catch {
      return false;
    }
  }
  async function handleDetailSave(patch: PfdFunctionMutationInput) {
    const editorState: PfdFunctionEditorState<PfdFunctionCatalogItem> = {
      visible: drawerVisible.value,
      editMode: drawerEditMode.value,
      isNew: drawerIsNew.value,
      dirty: drawerDirty.value,
      busy: true,
      currentItem: currentFunction.value || null,
    };
    const request = drawerIsNew.value
      ? pfdCreateFunctionCreateRequest<PfdFunctionCatalogItem, PfdFunctionMutationInput>(patch)
      : currentFunction.value?.id
        ? pfdCreateFunctionUpdateRequest<PfdFunctionCatalogItem, PfdFunctionMutationInput>(currentFunction.value.id, patch)
        : undefined;
    if (!request) {
      ElMessage.error('当前功能没有可更新的 ID');
      return;
    }
    pfdApplyEditorState(editorState);
    const result = await pfdExecuteFunctionEditorSave(editorState, request, {
      create: async data => ({ code: 200, data: await pfdCreateFunction(data) }),
      update: async (id, data) => ({ code: 200, data: await pfdUpdateFunction(id, data) }),
    });
    if (result.kind === 'failed') {
      ElMessage.error(result.error instanceof Error ? result.error.message : '保存失败');
      pfdApplyEditorState(result.state);
      return;
    }
    if (result.kind === 'rejected') {
      ElMessage.warning(result.message);
      pfdApplyEditorState(result.state);
      return;
    }
    pfdApplyEditorState(result.state);
    if (result.kind === 'no-change') {
      ElMessage.info(result.message || '数据与数据库一致，无需更新');
      return;
    }
    const nextList = [...functionStore.functionList];
    const index = nextList.findIndex(item => item.id === result.item.id);
    if (index >= 0) nextList.splice(index, 1, result.item);
    else nextList.push(result.item);
    functionStore.functionList = nextList;
    functionStore.activeFunctionList = nextList.filter(item => !item.deletedAt);
    currentFunction.value = result.item;
    ElMessage.success(result.kind === 'created' ? `创建成功，ID: ${result.item.id}` : '更新成功');
    await refresh();
  }
  async function handleDetailClose() {
    if (!await handleDrawerCloseGuard()) return;
    drawerVisible.value = false;
  }
  /** 评估采纳由独立接口原子完成；这里仅同步已打开详情与本地列表快照。 */
  function handleEvaluationAdopted(patch: { id: number; personMonths: number; outsourceCost: number; adoptedEvaluationId: number }) {
    const apply = (item: PfdFunctionCatalogItem) => item.id === patch.id ? { ...item, ...patch } : item;
    functionStore.functionList = functionStore.functionList.map(apply);
    functionStore.activeFunctionList = functionStore.functionList.filter(item => !item.deletedAt);
    if (currentFunction.value?.id === patch.id) currentFunction.value = { ...currentFunction.value, ...patch };
  }
  function handleDetailDirtyChange(value: boolean) { drawerDirty.value = value; }
  onMounted(() => { void loadData(); });
  return {
    primarySections, loading, searchKeyword, selectedIds, drawerVisible, drawerEditMode, drawerIsNew,
    drawerDirty, drawerBusy, currentFunction, drawerSize, filters, pagination, draggedColumnIndex,
    dragOverColumnIndex, canFunctionView, canFunctionCreate, canFunctionUpdate, canFunctionDelete,
    tableHeight, sortConfig, visibleColumnConfigs, tableData, allFilteredData, clientGroupOptions, competitorOptions,
    yearOptions, tagOptions, phaseOptions, developGroupOptions, evaluatorOptions, hasActiveFilters, functionStore,
    businessDictionaryOptions, isBusinessDictionaryColumn, formatBusinessDictionaryValue,
    getTagIcon,
    loadData, handleRefresh, handleExportCardsMarkdown, handleAdd, handleEdit, handleViewDetail, handleSelectionChange, handleDelete,
    handleColumnSort, handleColumnDragStart, handleColumnDragOver, handleColumnDrop, handleColumnDragEnd,
    handleColumnDragLeave, isColumnDragging, handleFilterChange, handleOutsourceFilterChange,
    handleEvaluatedFilterChange, handleRequirementFilterChange, handleSortFieldChange, handleSortOrderChange, handleDrawerCloseGuard, handleDetailSave,
    handleDetailClose, handleEvaluationAdopted, handleDetailDirtyChange, formatOutsourceCost: pfdFormatOutsourceCost,
    formatDateTime: pfdFormatDateTime, hasPermission, refresh,
  };
}
