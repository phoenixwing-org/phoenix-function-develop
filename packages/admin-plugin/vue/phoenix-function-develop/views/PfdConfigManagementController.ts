// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { storage } from '/@/cool';
import {
  pfdFetchFunctionCatalog,
  type PfdFunctionCatalogItem,
} from '../api/PfdFunctionCatalogApi';
import { pfdFetchFunctionConfig, pfdUpdateFunctionConfig } from '../api/PfdFunctionConfigApi';
import {
  usePfdBusinessDictionary,
} from '../adapters/PfdBusinessDictionary';
import { pfdTagIconFromDictionaryTags } from '../domain/PfdBusinessDictionaryCatalog';
import type { PfdFunctionConfigColumn, PfdFunctionConfigSnapshot } from '../midway-types/PfdFunctionConfigTypes';
import {
  pfdBuildFunctionConfigBackup,
  pfdPreviewFunctionConfigTransfer,
} from '../domain/PfdFunctionConfigTransfer';

type PfdConfigListGroup = {
  title: string;
  column: string;
  typeKey: string;
  items: Array<{ value: string }>;
  source: string;
};

type PfdColumnPreview = {
  label: string;
  prop: string;
  width: number;
  visible: boolean;
  fixed: string;
};

type PfdConfigYearColorPreview = {
  year: string;
  label: string;
  color: string;
};

const PFD_LEGACY_YEAR_COLORS = [
  { year: '2024年及以前', label: '历史项目', color: '#909399' },
  { year: '2025年', label: '当前计划', color: '#409EFF' },
  { year: '2026年', label: '后续计划', color: '#67C23A' },
  { year: '2027年', label: '规划项目', color: '#E6A23C' },
  { year: '2028年', label: '远期规划', color: '#F56C6C' },
  { year: '2029年', label: '远期规划', color: '#9C27B0' },
  { year: '2030年及以后', label: '长期规划', color: '#303133' },
];

const PFD_DEFAULT_COLUMNS: PfdColumnPreview[] = [
  { label: '功能名称', prop: 'function', width: 200, visible: true, fixed: '左侧' },
  { label: 'ID', prop: 'id', width: 80, visible: true, fixed: '' },
  { label: '对标软件', prop: 'competitor', width: 150, visible: true, fixed: '' },
  { label: '多个竞争方', prop: 'competitorMore', width: 180, visible: true, fixed: '' },
  { label: '目标年份', prop: 'targetYear', width: 100, visible: true, fixed: '' },
  { label: '人月', prop: 'personMonths', width: 100, visible: true, fixed: '' },
  { label: '外包费用', prop: 'outsourceCost', width: 120, visible: true, fixed: '' },
  { label: '自定义分组', prop: 'clientGroup', width: 120, visible: true, fixed: '' },
  { label: '标签', prop: 'tag', width: 100, visible: true, fixed: '' },
  { label: '开发分组', prop: 'developGroup', width: 120, visible: true, fixed: '' },
  { label: '阶段', prop: 'phase', width: 100, visible: true, fixed: '' },
  { label: '父功能', prop: 'fatherFunction', width: 150, visible: false, fixed: '' },
  { label: '父功能ID', prop: 'fatherFunctionId', width: 100, visible: false, fixed: '' },
  { label: '更新时间', prop: 'updatedAt', width: 160, visible: true, fixed: '' },
  { label: '采纳评估ID', prop: 'adoptedEvaluationId', width: 120, visible: true, fixed: '' },
  { label: '扩展属性', prop: 'attributes', width: 120, visible: false, fixed: '' },
];

function pfdObservedValues(items: readonly PfdFunctionCatalogItem[], key: keyof PfdFunctionCatalogItem): string[] {
  return items
    .map(item => item[key])
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0);
}

function pfdMapConfigColumns(columns: readonly PfdFunctionConfigColumn[]): PfdColumnPreview[] {
  return columns.map(column => ({
    label: column.label,
    prop: column.prop,
    width: column.width,
    visible: column.visible,
    fixed: column.fixed === 'left' ? '左侧' : column.fixed === 'right' ? '右侧' : '',
  }));
}

function pfdMapConfigYearColors(colors: readonly PfdFunctionConfigSnapshot['yearColors'][number][]): PfdConfigYearColorPreview[] {
  return colors.map(color => ({
    year: color.year === 'before' ? '2024年及以前' : color.year === 'after' ? '2030年及以后' : `${color.year}年`,
    label: color.label,
    color: color.color,
  }));
}

function pfdSnapshotFromPreview(
  company: { name: string; author: string; owner: string },
  panorama: { title: string; subtitle: string; width: number; contrastThreshold: number },
  yearColors: readonly PfdConfigYearColorPreview[],
  columns: readonly PfdColumnPreview[],
): PfdFunctionConfigSnapshot {
  return {
    company: { ...company },
    panorama: { ...panorama },
    yearColors: yearColors.map(item => ({
      year: item.year === '2024年及以前' ? 'before' : item.year === '2030年及以后' ? 'after' : Number(item.year.replace('年', '')),
      label: item.label,
      color: item.color,
    })),
    functionListColumns: columns.map(item => ({
      prop: item.prop,
      label: item.label,
      width: Number(item.width),
      visible: item.visible,
      ...(item.fixed === '左侧' ? { fixed: 'left' as const } : item.fixed === '右侧' ? { fixed: 'right' as const } : {}),
    })),
  };
}

/**
 * 只读合并 Function 自有配置、现有功能资料和 Host 业务字典。
 * 仅允许编辑四个 Function 自有配置键；业务字典仍由 Host 的全局 store 提供。
 */
export function usePfdConfigManagement() {
  const router = useRouter();
  const loading = ref(false);
  const loadError = ref('');
  const functions = ref<PfdFunctionCatalogItem[]>([]);
  const columns = ref<PfdColumnPreview[]>(PFD_DEFAULT_COLUMNS);
  const company = ref({ name: 'Phoenix', author: '', owner: '' });
  const panorama = ref({ title: '软件开发评估', subtitle: '没有银弹 - 《人月神话》', width: 1400, contrastThreshold: 0.4 });
  const yearColors = ref(PFD_LEGACY_YEAR_COLORS);
  const configSource = ref<'host' | 'legacy-fallback'>('legacy-fallback');
  const hasLoaded = ref(false);
  const editing = ref(false);
  const saving = ref(false);
  const baseline = ref<PfdFunctionConfigSnapshot>();
  const importInput = ref<HTMLInputElement>();
  const businessDictionary = usePfdBusinessDictionary();
  const tagItems = businessDictionary.items('tag', () => pfdObservedValues(functions.value, 'tag'));
  const competitorItems = businessDictionary.items('competitor', () => [
    ...pfdObservedValues(functions.value, 'competitor'),
    ...pfdObservedValues(functions.value, 'competitorMore'),
  ]);
  const clientGroupItems = businessDictionary.items('clientGroup', () => pfdObservedValues(functions.value, 'clientGroup'));
  const developGroupItems = businessDictionary.items('developGroup', () => pfdObservedValues(functions.value, 'developGroup'));
  const phaseItems = businessDictionary.items('phase', () => pfdObservedValues(functions.value, 'phase'));
  const dictionarySources = {
    tag: businessDictionary.source('tag', tagItems),
    competitor: businessDictionary.source('competitor', competitorItems),
    clientGroup: businessDictionary.source('clientGroup', clientGroupItems),
    developGroup: businessDictionary.source('developGroup', developGroupItems),
    phase: businessDictionary.source('phase', phaseItems),
  };

  const listGroups = computed<PfdConfigListGroup[]>(() => [
    {
      title: '标签图标',
      column: '标签 / 图标',
      typeKey: 'phoenix-function-develop.tag',
      items: tagItems.value.map(item => ({ value: `${item.label} / ${pfdTagIconFromDictionaryTags(item.tags)}` })),
      source: dictionarySources.tag.value,
    },
    { title: '标签', column: '标签名', typeKey: 'phoenix-function-develop.tag', items: tagItems.value, source: dictionarySources.tag.value },
    { title: '对标软件', column: '软件名称', typeKey: 'phoenix-function-develop.competitor', items: competitorItems.value, source: dictionarySources.competitor.value },
    { title: '自定义分组', column: '分组名称', typeKey: 'phoenix-function-develop.client-group', items: clientGroupItems.value, source: dictionarySources.clientGroup.value },
    { title: '开发分组', column: '分组名称', typeKey: 'phoenix-function-develop.develop-group', items: developGroupItems.value, source: dictionarySources.developGroup.value },
    { title: '阶段', column: '阶段名称', typeKey: 'phoenix-function-develop.phase', items: phaseItems.value, source: dictionarySources.phase.value },
  ]);

  const sourceSummary = computed(() => hasLoaded.value
    ? `已读取 ${functions.value.length} 条功能资料；${configSource.value === 'host' ? '公司、全景图、年份颜色和列显示来自 Function 配置。' : 'Function 配置不可读，当前显示 Legacy fallback。'}`
    : '尚未读取功能资料；显示 Legacy fallback。');
  const configSourceSummary = computed(() => configSource.value === 'host'
    ? '来自 Function 自有 `config:read`；不使用当前登录用户或 Host 资料冒充业务配置。'
    : '业务配置当前不可读，显示 Legacy fallback；不会把默认值声明为已保存配置。');
  const dictionarySummary = computed(() => Object.values(dictionarySources)
    .map(source => source.value)
    .some(source => source.startsWith('Host 业务字典'))
    ? 'Function 业务字典已由 Host 全局 store 提供；历史未知值仍按原 value 显示。'
    : 'Function 业务字典尚未物化或当前无读取结果；显示 Legacy fallback，并保留当前资料中的历史值。');
  const canConfigUpdate = computed(() => {
    const permissions = storage.get('base.menuPerms');
    return Array.isArray(permissions) && permissions.some(item => String(item).replace(/:/g, '/').includes('phoenix-function-develop/config/update'));
  });
  const currentSnapshot = computed(() => pfdSnapshotFromPreview(company.value, panorama.value, yearColors.value, columns.value));
  const hasChanges = computed(() => Boolean(baseline.value) && JSON.stringify(currentSnapshot.value) !== JSON.stringify(baseline.value));

  function applySnapshot(snapshot: PfdFunctionConfigSnapshot) {
    company.value = { ...snapshot.company };
    panorama.value = { ...snapshot.panorama };
    yearColors.value = pfdMapConfigYearColors(snapshot.yearColors);
    columns.value = pfdMapConfigColumns(snapshot.functionListColumns);
  }

  async function refreshPreview() {
    loading.value = true;
    loadError.value = '';
    // Host 登录/启动已会刷新全局字典；手动刷新只补刷 Function 的五个 typeKey。
    const [dictionaryResult, catalogResult, configResult] = await Promise.allSettled([
      businessDictionary.refresh(),
      pfdFetchFunctionCatalog(),
      pfdFetchFunctionConfig(),
    ]);
    const errors: string[] = [];
    if (dictionaryResult.status === 'rejected') errors.push('业务字典刷新失败');
    if (catalogResult.status === 'fulfilled') {
      functions.value = catalogResult.value.functions;
    } else {
      functions.value = [];
      errors.push('功能资料读取失败');
    }
    if (configResult.status === 'fulfilled') {
      applySnapshot(configResult.value);
      baseline.value = structuredClone(configResult.value);
      configSource.value = 'host';
    } else {
      company.value = { name: 'Phoenix', author: '', owner: '' };
      panorama.value = { title: '软件开发评估', subtitle: '没有银弹 - 《人月神话》', width: 1400, contrastThreshold: 0.4 };
      yearColors.value = PFD_LEGACY_YEAR_COLORS;
      columns.value = PFD_DEFAULT_COLUMNS;
      configSource.value = 'legacy-fallback';
      baseline.value = undefined;
      errors.push('业务配置读取失败');
    }
    hasLoaded.value = catalogResult.status === 'fulfilled' || configResult.status === 'fulfilled';
    loadError.value = errors.join('；');
    loading.value = false;
  }

  async function startEdit() {
    if (!canConfigUpdate.value) {
      ElMessage.warning('当前账号没有保存 Function 业务配置的权限');
      return;
    }
    if (!baseline.value) {
      ElMessage.warning('请先成功读取配置，再进行编辑');
      return;
    }
    editing.value = true;
  }

  async function cancelEdit() {
    if (hasChanges.value) {
      try {
        await ElMessageBox.confirm('当前配置尚未保存，确定放弃修改吗？', '放弃修改', {
          type: 'warning',
          confirmButtonText: '放弃修改',
          cancelButtonText: '继续编辑',
        });
      } catch {
        return;
      }
    }
    if (baseline.value) applySnapshot(baseline.value);
    editing.value = false;
  }

  async function saveConfig() {
    if (!editing.value || !canConfigUpdate.value || !hasChanges.value) return;
    saving.value = true;
    try {
      const saved = await pfdUpdateFunctionConfig(currentSnapshot.value);
      applySnapshot(saved);
      baseline.value = structuredClone(saved);
      editing.value = false;
      ElMessage.success('Function 业务配置已保存');
    } catch (error) {
      ElMessage.error(error instanceof Error && error.message ? error.message : '配置保存失败');
    } finally {
      saving.value = false;
    }
  }

  function backupConfig() {
    if (!baseline.value) {
      ElMessage.warning('请先成功读取 Function 配置，再导出备份');
      return;
    }
    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-');
    const blob = new Blob([pfdBuildFunctionConfigBackup(currentSnapshot.value, now.toISOString())], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `function-config-backup-${timestamp}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    ElMessage.success('已导出 Function 自有配置；系统字典未包含在文件中');
  }

  function chooseConfigImport() {
    if (!canConfigUpdate.value) {
      ElMessage.warning('当前账号没有导入并保存 Function 配置的权限');
      return;
    }
    importInput.value?.click();
  }

  async function importConfigFile(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    target.value = '';
    if (!file) return;
    if (file.size > 1024 * 1024) {
      ElMessage.error('配置文件不能超过 1 MB');
      return;
    }
    try {
      const payload = JSON.parse(await file.text()) as unknown;
      const transfer = pfdPreviewFunctionConfigTransfer(payload);
      if (hasChanges.value) {
        await ElMessageBox.confirm('当前配置尚未保存，导入将覆盖当前编辑草稿。是否继续？', '确认导入配置', {
          type: 'warning', confirmButtonText: '继续导入', cancelButtonText: '取消',
        });
      }
      applySnapshot(transfer.snapshot);
      editing.value = true;
      const excluded = transfer.excludedKeys.length ? `；已排除 ${transfer.excludedKeys.join('、')}，这些内容由系统字典或其他模块管理` : '';
      ElMessage.success(`已载入${transfer.source === 'versioned-package' ? '版本化' : 'Legacy'}配置草稿，请确认后保存${excluded}`);
    } catch (error) {
      if (error instanceof Error && error.message) ElMessage.error(error.message);
      else ElMessage.error('配置文件导入失败');
    }
  }

  function addYearColor() {
    const nextYear = 2025 + yearColors.value.filter(item => /^20\d{2}年$/.test(item.year)).length;
    yearColors.value.push({ year: `${nextYear}年`, label: '新年份', color: '#409EFF' });
  }

  function removeYearColor(index: number) {
    yearColors.value.splice(index, 1);
  }

  function resetColumns() {
    columns.value = PFD_DEFAULT_COLUMNS.map(item => ({ ...item }));
  }

  function removeColumn(index: number) {
    if (columns.value[index]?.prop === 'function') {
      ElMessage.warning('功能名称列不能删除');
      return;
    }
    columns.value.splice(index, 1);
  }

  /** 跳转到 Cool/Pah 的唯一系统字典维护入口；Function 不复制 reconcile 或字典写操作。 */
  function openSystemDictionary() {
    void router.push('/dict/list');
  }

  onMounted(() => { void refreshPreview(); });

  return {
    loading,
    loadError,
    company,
    panorama,
    listGroups,
    columns,
    yearColors,
    sourceSummary,
    configSourceSummary,
    dictionarySummary,
    editing,
    saving,
    hasChanges,
    canConfigUpdate,
    startEdit,
    cancelEdit,
    saveConfig,
    backupConfig,
    chooseConfigImport,
    importConfigFile,
    importInput,
    addYearColor,
    removeYearColor,
    resetColumns,
    removeColumn,
    openSystemDictionary,
    refreshPreview,
  };
}
