/**
 * ConfigManagement 业务逻辑
 * 从 ConfigManagement.vue 中提取的业务逻辑
 */

import { ref, reactive, computed, watch, onMounted } from 'vue';
import { ElMessageBox } from 'element-plus';
import { useAuthStore } from '../stores/authStore';
import { useConfigStore } from '../stores/configStore';
import { dataApi } from '../api/data';
import { hasPermission } from '../utils/permission';
import { message } from '../utils/message';
import { YEAR_OPTIONS, DEFAULT_YEAR_COLORS } from '../config/defaultConfig';
import { DEFAULT_FUNCTION_LIST_COLUMNS } from '../config/columnConfig';

export function useConfigManagement() {
  const attributesExpanded = ref(true);
  const syncing = ref(false);
  const saving = ref(false);
  const fileInput = ref<HTMLInputElement>();
  const authStore = useAuthStore();


  // 本地配置数据（从数据库加载，初始为空）
  const localConfig = reactive({
    company: {
      name: '',
      author: '',
      owner: '',
    },
    panorama: {
      title: '',
      subtitle: '',
      width: 1400,
      contrastThreshold: 0.4,
    },
    clientGroups: [] as string[],
    competitors: [] as string[],
    tags: [] as string[],
    developGroups: [] as string[],
    phases: [] as string[],
    tagIcons: [] as Array<{ tag: string; icon: string }>,
    yearColors: [] as Array<{ year: number | 'before' | 'after'; label: string; color: string }>,
    functionListColumns: undefined as any,
  });

  // 数据库配置数据（用于比较）
  const databaseConfig = ref<any>(null);

  // 年份选项（使用公共配置）
  const yearOptions = YEAR_OPTIONS;

  // 计算属性：检查是否有修改
  const hasChanges = computed(() => {
    // 如果 databaseConfig 为 null，检查 localConfig 是否有非默认值
    if (!databaseConfig.value) {
      // 检查是否有任何非空或非默认的配置
      const hasNonDefaultValue =
        localConfig.company.name !== '' ||
        localConfig.company.author !== '' ||
        localConfig.company.owner !== '' ||
        localConfig.panorama.title !== '' ||
        localConfig.panorama.subtitle !== '' ||
        localConfig.clientGroups.length > 0 ||
        localConfig.competitors.length > 0 ||
        localConfig.tags.length > 0 ||
        localConfig.developGroups.length > 0 ||
        localConfig.phases.length > 0 ||
        localConfig.tagIcons.length > 0 ||
        localConfig.yearColors.length > 0 ||
        (localConfig.functionListColumns && localConfig.functionListColumns.length > 0);
      return hasNonDefaultValue;
    }
    return JSON.stringify(localConfig) !== JSON.stringify(databaseConfig.value);
  });

  // 刷新配置
  const handleRefresh = async () => {
    // 刷新时总是从数据库拉取最新配置，以获取真实的数据库状态
    await syncFromDatabase();
    message.success('配置已刷新');
  };

  // 从数据库同步配置
  const syncFromDatabase = async () => {
    try {
      const res = await dataApi.getConfig();
      if (res.data.code === 200) {
        const config = res.data.data;
        // 先保存数据库的状态到 databaseConfig（深拷贝）
        databaseConfig.value = JSON.parse(JSON.stringify(config));

        // 检查是否与当前 localConfig 一致
        const currentLocalConfig = JSON.parse(JSON.stringify(localConfig));
        const isConsistent = JSON.stringify(currentLocalConfig) === JSON.stringify(config);

        if (!isConsistent) {
          // 不一致，用数据库配置覆盖 localConfig
          Object.assign(localConfig, config);
          // 确保列配置存在
          ensureColumnConfig();
          // 更新 databaseConfig 为覆盖后的 localConfig（深拷贝），重置修改状态
          databaseConfig.value = JSON.parse(JSON.stringify(localConfig));
          message.success('拉取配置成功，已用数据库配置覆盖本地配置');
        } else {
          // 一致，只更新 databaseConfig，不修改 localConfig
          // 确保列配置存在（以防万一）
          ensureColumnConfig();
          message.success('拉取配置成功，配置已同步');
        }

        // 同时更新 Pinia store
        const configStore = useConfigStore();
        configStore.setConfig(config);
      }
    } catch (error) {
      console.error('拉取配置失败:', error);
      message.error('拉取配置失败');
    }
  };

  // 拉取配置（从数据库拉取）
  const handleSync = async () => {
    // 检查是否有未保存的更改
    if (hasChanges.value) {
      try {
        await ElMessageBox.confirm(
          '有未保存的更改，是否用数据库配置覆盖？此操作不可恢复！',
          '确认拉取',
          {
            type: 'warning',
            confirmButtonText: '确认覆盖',
            cancelButtonText: '取消',
          }
        );
      } catch {
        return;
      }
    }

    syncing.value = true;
    try {
      await syncFromDatabase();
    } finally {
      syncing.value = false;
    }
  };

  // 保存配置（到数据库）
  const handleSave = async () => {
    // 检查是否有未保存的更改
    if (!hasChanges.value) {
      message.info('没有需要保存的更改');
      return;
    }

    saving.value = true;
    try {
      // 确保包含最新的 functionListColumns（从 configStore 获取）
      const configStore = useConfigStore();
      const configToSave = {
        ...localConfig,
        functionListColumns: configStore.config?.functionListColumns || localConfig.functionListColumns,
      };

      // 确保所有数组字段都存在（避免保存时丢失数据）
      const finalConfig = {
        company: configToSave.company || {},
        panorama: configToSave.panorama || {},
        clientGroups: configToSave.clientGroups || [],
        competitors: configToSave.competitors || [],
        tags: configToSave.tags || [],
        developGroups: configToSave.developGroups || [],
        phases: configToSave.phases || [],
        tagIcons: configToSave.tagIcons || [],
        yearColors: configToSave.yearColors || [],
        functionListColumns: configToSave.functionListColumns,
      };

      const res = await dataApi.saveConfig(finalConfig);
      if (res.data.code === 200) {
        // 更新 localConfig（确保包含所有字段）
        Object.assign(localConfig, finalConfig);
        // 确保列配置存在
        ensureColumnConfig();
        // 更新 databaseConfig 为当前配置（深拷贝），重置修改状态
        databaseConfig.value = JSON.parse(JSON.stringify(localConfig));
        // 同时更新 Pinia store（确保所有字段都更新）
        configStore.setConfig(finalConfig as any);
        message.success('保存成功');
      } else {
        message.error(res.data.message || '保存失败');
      }
    } catch (error: any) {
      console.error('保存失败:', error);
      message.error(error.response?.data?.message || '保存失败');
    } finally {
      saving.value = false;
    }
  };

  // 备份配置
  const handleBackup = () => {
    try {
      const configJson = JSON.stringify(localConfig, null, 2);
      const blob = new Blob([configJson], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');

      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      const filename = `config_backup_${year}${month}${day}_${hours}${minutes}${seconds}.json`;

      link.href = url;
      link.download = filename;
      link.click();

      window.URL.revokeObjectURL(url);
      message.success('备份成功');
    } catch (error) {
      console.error('备份失败:', error);
      message.error('备份失败');
    }
  };

  // 导入 JSON 配置文件
  const handleImportJson = () => {
    fileInput.value?.click();
  };

  // 处理文件选择
  const handleFileChange = async (e: Event) => {
    const target = e.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;

    // 验证文件类型
    if (!file.name.toLowerCase().endsWith('.json')) {
      message.error('只支持 .json 格式的文件');
      target.value = '';
      return;
    }

    try {
      // 读取文件内容
      const fileContent = await file.text();
      let jsonData: any;

      try {
        jsonData = JSON.parse(fileContent);
      } catch (parseError) {
        message.error('JSON 文件格式错误，无法解析');
        target.value = '';
        return;
      }

      // 验证配置数据结构
      if (!jsonData || typeof jsonData !== 'object') {
        message.error('配置文件格式不正确');
        target.value = '';
        return;
      }

      // 确认导入操作
      try {
        await ElMessageBox.confirm(
          '确定要导入此配置文件吗？此操作将覆盖当前所有配置，不可恢复！',
          '确认导入',
          {
            type: 'warning',
            confirmButtonText: '确认导入',
            cancelButtonText: '取消',
          }
        );
      } catch {
        target.value = '';
        return;
      }

      // 将导入的配置数据加载到 localConfig
      // 确保所有必需的字段都存在
      const importedConfig = {
        company: jsonData.company || { name: '', author: '', owner: '' },
        panorama: jsonData.panorama || { title: '', subtitle: '', width: 1400, contrastThreshold: 0.4 },
        clientGroups: jsonData.clientGroups || [],
        competitors: jsonData.competitors || [],
        tags: jsonData.tags || [],
        developGroups: jsonData.developGroups || [],
        phases: jsonData.phases || [],
        tagIcons: jsonData.tagIcons || [],
        yearColors: jsonData.yearColors || [],
        functionListColumns: jsonData.functionListColumns || undefined,
      };

      Object.assign(localConfig, importedConfig);

      // 确保列配置存在
      ensureColumnConfig();

      // 检查是否有修改（与数据库状态比较）
      // 如果 databaseConfig 为 null，说明数据库可能没有数据，应该显示为需要保存
      let hasModifications = false;
      if (!databaseConfig.value) {
        // 数据库没有数据，检查导入的配置是否有非默认值
        hasModifications =
          importedConfig.company.name !== '' ||
          importedConfig.company.author !== '' ||
          importedConfig.company.owner !== '' ||
          importedConfig.panorama.title !== '' ||
          importedConfig.panorama.subtitle !== '' ||
          importedConfig.clientGroups.length > 0 ||
          importedConfig.competitors.length > 0 ||
          importedConfig.tags.length > 0 ||
          importedConfig.developGroups.length > 0 ||
          importedConfig.phases.length > 0 ||
          importedConfig.tagIcons.length > 0 ||
          importedConfig.yearColors.length > 0 ||
          (importedConfig.functionListColumns && importedConfig.functionListColumns.length > 0);
      } else {
        // 数据库有数据，比较导入的配置与数据库配置
        hasModifications = JSON.stringify(localConfig) !== JSON.stringify(databaseConfig.value);
      }

      if (hasModifications) {
        message.success('配置文件导入成功，检测到有修改，可以点击"保存配置"按钮保存到数据库');
      } else {
        message.info('配置文件导入成功，但数据与数据库一致，无需保存');
      }
    } catch (error: any) {
      console.error('导入失败:', error);
      message.error(error.message || '导入失败');
    }

    target.value = '';
  };



  // 添加数组项
  const handleAddItem = (key: 'clientGroups' | 'competitors' | 'tags' | 'developGroups' | 'phases') => {
    (localConfig[key] as string[]).push('');
  };

  // 删除数组项
  const handleDeleteItem = (key: string, index: number) => {
    try {
      ElMessageBox.confirm('确定要删除此项吗？', '确认删除', {
        type: 'warning',
      }).then(() => {
        (localConfig[key as keyof typeof localConfig] as any[]).splice(index, 1);
        message.success('删除成功');
      });
    } catch {
      // 用户取消
    }
  };

  // 添加标签图标
  const handleAddTagIcon = () => {
    localConfig.tagIcons.push({ tag: '', icon: '' });
  };

  // 添加年份颜色
  const handleAddYearColor = () => {
    // 使用默认年份颜色配置中的第一个非 'before'/'after' 年份作为默认值
    const defaultYear = DEFAULT_YEAR_COLORS.find(c => typeof c.year === 'number');
    localConfig.yearColors.push({
      year: defaultYear?.year || 2025,
      label: defaultYear?.label || '',
      color: defaultYear?.color || '#409EFF'
    });
  };

  // 重置列配置为默认值
  const handleResetColumnConfig = () => {
    try {
      ElMessageBox.confirm('确定要重置列配置为默认值吗？', '确认重置', {
        type: 'warning',
      }).then(() => {
        // 使用公共的默认列配置（移除 sortable 属性，因为配置管理页面不需要）
        const defaultColumns = DEFAULT_FUNCTION_LIST_COLUMNS.map(({ sortable, ...col }) => col);
        localConfig.functionListColumns = defaultColumns;
        message.success('重置成功');
      });
    } catch {
      // 用户取消
    }
  };

  // 删除列配置
  const handleDeleteColumnConfig = (index: number) => {
    if (!localConfig.functionListColumns) return;

    const col = localConfig.functionListColumns[index];
    // 不允许删除功能名称列
    if (col && col.prop === 'function') {
      message.warning('功能名称列不能删除');
      return;
    }

    try {
      ElMessageBox.confirm('确定要删除此列配置吗？', '确认删除', {
        type: 'warning',
      }).then(() => {
        localConfig.functionListColumns?.splice(index, 1);
        message.success('删除成功');
      });
    } catch {
      // 用户取消
    }
  };

  // 列配置变化处理
  const handleColumnConfigChange = () => {
    // 列配置变化时，hasChanges 会自动更新（通过 computed）
  };

  // 加载配置
  const loadConfig = async () => {
    try {
      const configStore = useConfigStore();

      // 先尝试从 Pinia store 加载（优先）
      if (configStore.loaded && configStore.config.clientGroups.length > 0) {
        Object.assign(localConfig, configStore.config);
        // 确保列配置存在，如果不存在则初始化
        ensureColumnConfig();
        // 设置 databaseConfig 为当前配置（深拷贝），用于比较修改状态
        if (!databaseConfig.value) {
          databaseConfig.value = JSON.parse(JSON.stringify(localConfig));
        }
        return;
      }

      // 如果 Pinia 没有，尝试从 localStorage 加载
      const savedConfig = localStorage.getItem('config-management');
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig);
        Object.assign(localConfig, parsed);
        // 确保列配置存在，如果不存在则初始化
        ensureColumnConfig();
        // 同时更新 Pinia store
        (configStore as any).setConfig(parsed);
        // 设置 databaseConfig 为当前配置（深拷贝），用于比较修改状态
        if (!databaseConfig.value) {
          databaseConfig.value = JSON.parse(JSON.stringify(localConfig));
        }
        return;
      }

      // 如果都没有，从后端加载
      await syncFromDatabase();
      // 确保列配置存在
      ensureColumnConfig();
    } catch (error) {
      console.error('加载配置失败:', error);
      message.error('加载配置失败');
    }
  };

  // 确保列配置包含所有字段（包括新添加的outsourceCost等）
  const ensureColumnConfig = () => {
    // 使用公共的默认列配置（移除 sortable 属性，因为配置管理页面不需要）
    const defaultColumns = DEFAULT_FUNCTION_LIST_COLUMNS.map(({ sortable, ...col }) => col);

    if (!localConfig.functionListColumns || localConfig.functionListColumns.length === 0) {
      localConfig.functionListColumns = [...defaultColumns];
      return;
    }

    // 检查是否有缺失的字段，自动添加
    const existingProps = new Set(localConfig.functionListColumns.map((col: any) => col.prop));
    const allPossibleProps = [
      'function', 'id', 'competitor', 'competitorMore', 'targetYear',
      'personMonths', 'outsourceCost', 'clientGroup', 'tag',
      'developGroup', 'phase', 'fatherFunction', 'fatherFunctionId'
    ];

    // 添加缺失的字段
    allPossibleProps.forEach(prop => {
      if (!existingProps.has(prop)) {
        const defaultCol = defaultColumns.find(col => col.prop === prop);
        if (defaultCol) {
          // 插入到合适的位置（outsourceCost 在人月后面）
          if (prop === 'outsourceCost') {
            const personMonthsIndex = localConfig.functionListColumns.findIndex((col: any) => col.prop === 'personMonths');
            if (personMonthsIndex >= 0) {
              localConfig.functionListColumns.splice(personMonthsIndex + 1, 0, defaultCol);
            } else {
              localConfig.functionListColumns.push(defaultCol);
            }
          } else {
            localConfig.functionListColumns.push(defaultCol);
          }
        }
      }
    });
  };

  // 获取配置修改项列表
  const getConfigChanges = () => {
    // 如果 databaseConfig 为 null，说明还没有从数据库拉取过配置
    // 此时应该提示用户先拉取配置，或者显示当前配置与默认值的差异
    if (!databaseConfig.value) {
      // 检查 localConfig 是否有非默认值，如果有，提示需要先拉取配置
      const hasNonDefaultValue =
        localConfig.company.name !== '' ||
        localConfig.company.author !== '' ||
        localConfig.company.owner !== '' ||
        localConfig.panorama.title !== '' ||
        localConfig.panorama.subtitle !== '' ||
        localConfig.clientGroups.length > 0 ||
        localConfig.competitors.length > 0 ||
        localConfig.tags.length > 0 ||
        localConfig.developGroups.length > 0 ||
        localConfig.phases.length > 0 ||
        localConfig.tagIcons.length > 0 ||
        localConfig.yearColors.length > 0 ||
        (localConfig.functionListColumns && localConfig.functionListColumns.length > 0);

      if (hasNonDefaultValue) {
        return [{
          key: 'hint',
          label: '提示',
          oldValue: '数据库状态未知',
          newValue: '请先点击"拉取配置"获取数据库状态',
        }];
      }
      return [];
    }

    const changes: Array<{
      key: string;
      label: string;
      oldValue: string;
      newValue: string;
    }> = [];

    // 配置项标签映射
    const configLabels: Record<string, string> = {
      company: '公司信息',
      panorama: '全景图配置',
      clientGroups: '自定义分组',
      competitors: '对标软件',
      tags: '标签',
      developGroups: '开发分组',
      phases: '阶段',
      tagIcons: '标签图标',
      yearColors: '年份颜色',
      functionListColumns: '列显示配置',
    };

    // 比较每个配置项
    for (const key of Object.keys(configLabels)) {
      const oldValue = (databaseConfig.value as any)[key];
      const newValue = (localConfig as any)[key];
      const label = configLabels[key];

      // 深度比较
      if (JSON.stringify(oldValue) !== JSON.stringify(newValue) && label) {
        changes.push({
          key,
          label,
          oldValue: formatConfigValue(key, oldValue),
          newValue: formatConfigValue(key, newValue),
        });
      }
    }

    return changes;
  };

  // 格式化配置值用于显示
  const formatConfigValue = (_key: string, value: any): string => {
    if (value === null || value === undefined) {
      return '空';
    }

    // 数组类型
    if (Array.isArray(value)) {
      if (value.length === 0) {
        return '空数组';
      }
      // 对于对象数组（如 tagIcons, yearColors），显示数量
      if (value.length > 0 && typeof value[0] === 'object') {
        return `${value.length} 项`;
      }
      // 对于字符串数组，显示前几个
      if (value.length <= 3) {
        return value.join(', ');
      }
      return `${value.slice(0, 3).join(', ')}... (共 ${value.length} 项)`;
    }

    // 对象类型（company, panorama）
    if (typeof value === 'object') {
      const entries = Object.entries(value).filter(([_, v]) => v !== null && v !== undefined && v !== '');
      if (entries.length === 0) {
        return '空对象';
      }
      return entries.map(([k, v]) => `${k}: ${v}`).join(', ');
    }

    return String(value);
  };

  onMounted(() => {
    loadConfig();
  });

  return {
    // Refs
    attributesExpanded,
    syncing,
    saving,
    fileInput,
    localConfig,
    databaseConfig,

    // Computed
    hasChanges,
    yearOptions,

    // Stores
    authStore,

    // Methods
    handleRefresh,
    handleSync,
    handleSave,
    handleBackup,
    handleImportJson,
    handleFileChange,
    handleAddItem,
    handleDeleteItem,
    handleAddTagIcon,
    handleAddYearColor,
    handleResetColumnConfig,
    handleDeleteColumnConfig,
    handleColumnConfigChange,
    getConfigChanges,
    loadConfig,
    hasPermission,
  };
}
