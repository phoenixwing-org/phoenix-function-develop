import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import type { Component } from 'vue';
import { ElMessageBox } from 'element-plus';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useAuthStore } from '../stores/authStore';
import { useModificationStore } from '../stores/modificationStore';
import { useOutputStore } from '../stores/outputStore';
import { usePfdWorkbenchLayout } from '../composables/PfdWorkbenchLayout';
import { useRouter } from 'vue-router';
import { hasPermission, hasAnyPermission } from '../utils/permission';
import { message } from '../utils/message';
import { Grid, DataAnalysis, User, FolderOpened, Setting, Document, Calendar } from '@element-plus/icons-vue';
import FunctionList from './FunctionList.vue';
import FunctionCards from './FunctionCards.vue';
import PanoramaView from './PanoramaView.vue';
import FunctionAnalysis from './FunctionAnalysis.vue';
import WorkHoursAnalysis from './WorkHoursAnalysis.vue';
import ConfigManagement from './ConfigManagement.vue';
import DataManagement from './DataManagement.vue';
import PlanSchedule from './PlanSchedule.vue';
import PMSView from './PMSView.vue';
import UserList from './UserList.vue';

type TabPermission = string | string[] | undefined;

export type PfdRibbonTabId = 'functions' | 'planning' | 'management';

export type PfdTabConfig = {
  name: string;
  label: string;
  icon: Component;
  permission?: TabPermission;
  ribbonTab: PfdRibbonTabId;
  ribbonGroup: string;
};

const PfdRibbonTabs: Array<{ id: PfdRibbonTabId; label: string }> = [
  { id: 'functions', label: '功能' },
  { id: 'planning', label: '计划与分析' },
  { id: 'management', label: '管理' },
];

export function useHomeView() {
  const functionStore = useFunctionStore();
  const configStore = useConfigStore();
  const tabStore = useTabStore() as any;
  const authStore = useAuthStore();
  const modificationStore = useModificationStore();
  const outputStore = useOutputStore();
  const router = useRouter();
  const {
    pfdPrimaryOpen,
    pfdBottomOpen,
    pfdPrimaryWidth,
    pfdBottomHeight,
    pfdTogglePrimary,
    pfdToggleBottom,
  } = usePfdWorkbenchLayout();

  const tabConfigs: PfdTabConfig[] = [
    { name: 'list', label: '功能列表', icon: Document, permission: 'function.view', ribbonTab: 'functions', ribbonGroup: '功能视图' },
    { name: 'cards', label: '功能卡片', icon: DataAnalysis, permission: 'function.view', ribbonTab: 'functions', ribbonGroup: '功能视图' },
    { name: 'table', label: '全景图', icon: Grid, permission: 'function.view', ribbonTab: 'functions', ribbonGroup: '功能视图' },
    { name: 'analysis', label: '人员需求分析', icon: DataAnalysis, permission: 'evaluation.view', ribbonTab: 'functions', ribbonGroup: '分析' },
    { name: 'plan', label: '年度计划', icon: Calendar, permission: 'plan.view', ribbonTab: 'planning', ribbonGroup: '计划' },
    { name: 'pms', label: '项目排期管理', icon: Calendar, permission: 'plan.view', ribbonTab: 'planning', ribbonGroup: '计划' },
    { name: 'work-hours', label: '工时分析', icon: Calendar, permission: 'work-hours.view', ribbonTab: 'planning', ribbonGroup: '分析' },
    { name: 'data', label: '数据管理', icon: FolderOpened, permission: 'function.update', ribbonTab: 'management', ribbonGroup: '数据' },
    { name: 'config', label: '配置管理', icon: Setting, permission: 'config.update', ribbonTab: 'management', ribbonGroup: '数据' },
    { name: 'users', label: '用户列表', icon: User, permission: 'users.list', ribbonTab: 'management', ribbonGroup: '系统' },
    { name: 'permissions', label: '权限管理', icon: Setting, permission: 'users.list', ribbonTab: 'management', ribbonGroup: '系统' },
  ];

  // 方便按 name 查配置
  const tabConfigMap = new Map<string, PfdTabConfig>(tabConfigs.map((t) => [t.name, t]));

  const canAccessTab = (tab?: PfdTabConfig) => {
    if (!tab) return false;
    if (!tab.permission) return true;
    if (Array.isArray(tab.permission)) {
      return hasAnyPermission(tab.permission);
    }
    return hasPermission(tab.permission);
  };

  const isTabVisible = (tabName: string) => {
    const config = tabConfigMap.get(tabName);
    // 同时满足：在可见列表中 && 有权限（如果有配置权限要求）
    return tabStore.visibleTabs.includes(tabName) && (!config || canAccessTab(config));
  };

  // 头部标签：已打开 + 有权限
  const visibleHeaderTabs = computed(() =>
    tabConfigs.filter((tab) => isTabVisible(tab.name) && canAccessTab(tab)),
  );

  const pfdAccessibleTabs = computed(() => tabConfigs.filter((tab) => canAccessTab(tab)));

  const pfdRibbonTabs = computed(() =>
    PfdRibbonTabs.filter((ribbonTab) =>
      pfdAccessibleTabs.value.some((tab) => tab.ribbonTab === ribbonTab.id),
    ),
  );

  const activeRibbonTab = ref<PfdRibbonTabId>('functions');

  const pfdPrimaryPages = computed(() =>
    pfdAccessibleTabs.value.map((tab) => ({
      id: tab.name,
      label: tab.label,
    })),
  );

  const systemTitle = computed(() => {
    let companyName = '';
    try {
      const frontendConfig = localStorage.getItem('config-management');
      if (frontendConfig) {
        const parsed = JSON.parse(frontendConfig);
        companyName = parsed?.company?.name || '';
      }
    } catch (e) {
      console.warn('读取前端配置失败:', e);
    }

    if (!companyName) {
      const config = configStore.config as any;
      companyName = config?.company?.name || '';
    }

    return companyName ? `${companyName} 软件开发评估` : '软件开发评估';
  });

  const activeTab = ref(tabStore.activeTab);
  const isHandlingTabSwitch = ref(false);

  const pfdRibbonGroups = computed(() => {
    const grouped = new Map<string, PfdTabConfig[]>();
    for (const tab of pfdAccessibleTabs.value) {
      if (tab.ribbonTab !== activeRibbonTab.value) continue;
      const items = grouped.get(tab.ribbonGroup) ?? [];
      items.push(tab);
      grouped.set(tab.ribbonGroup, items);
    }

    return [...grouped.entries()].map(([label, items], index) => ({
      id: `${activeRibbonTab.value}-${index + 1}`,
      label,
      items: items.map((tab) => ({
        pageId: tab.name,
        label: tab.label,
        icon: tab.icon,
        active: activeTab.value === tab.name,
        disabled: false,
        title: tab.label,
      })),
    }));
  });

  const listRef = ref<InstanceType<typeof FunctionList>>();
  const cardsRef = ref<InstanceType<typeof FunctionCards>>();
  const tableRef = ref<InstanceType<typeof PanoramaView>>();
  const analysisRef = ref<InstanceType<typeof FunctionAnalysis>>();
  const workHoursRef = ref<InstanceType<typeof WorkHoursAnalysis>>();
  const configRef = ref<InstanceType<typeof ConfigManagement>>();
  const dataRef = ref<InstanceType<typeof DataManagement>>();
  const planRef = ref<InstanceType<typeof PlanSchedule>>();
  const pmsRef = ref<InstanceType<typeof PMSView>>();
  const usersRef = ref<InstanceType<typeof UserList>>();

  const pfdWorkbenchTabs = computed(() =>
    visibleHeaderTabs.value.map((tab) => ({
      id: tab.name,
      pageId: tab.name,
      title: tab.label,
      dirty: tab.name === 'table' && Boolean((modificationStore as any).hasUnsavedChanges),
    })),
  );

  const pfdUserLabel = computed(() =>
    authStore.user?.realName || authStore.user?.username || '用户',
  );

  const pfdActivePageLabel = computed(() =>
    tabConfigMap.get(activeTab.value)?.label || '',
  );

  const pfdLogCount = computed(() => outputStore.outputLines.length);
  const pfdModificationCount = computed(() =>
    Number((modificationStore as any).modificationCount || 0),
  );

  const checkUnsavedChanges = (): boolean =>
    (modificationStore as any).hasUnsavedChanges && activeTab.value === 'table';

  const handleTabClick = async (tabName: string) => {
    const tabConfig = tabConfigMap.get(tabName);
    if (tabConfig) {
      activeRibbonTab.value = tabConfig.ribbonTab;
    }
    if (!isTabVisible(tabName)) {
      tabStore.showTab(tabName);
    }
    activeTab.value = tabName;
    handleTabChange(tabName);
  };

  const handleTabRemove = (tabName: string) => {
    tabStore.hideTab(tabName);
    if (activeTab.value === tabName && tabStore.visibleTabs.length > 0) {
      activeTab.value = tabStore.visibleTabs[tabStore.visibleTabs.length - 1];
    }
  };

  const handleHeaderTabClose = (tabName: string) => {
    handleTabRemove(tabName);
  };

  const visibleTabs = computed(() => tabStore.visibleTabs);

  const handleCloseAllTabs = async () => {
    if (visibleTabs.value.length === 0) return;
    try {
      await ElMessageBox.confirm('确定要关闭所有已打开的页面吗？', '提示', {
        type: 'warning',
        confirmButtonText: '确定关闭',
        cancelButtonText: '取消',
      });
      tabStore.visibleTabs = [];
      activeTab.value = '';
    } catch {
      // 用户取消
    }
  };

  // 监听 activeTab 变化，自动滚动到可见位置
  watch(activeTab, async (newTab, oldTab) => {
    if (isHandlingTabSwitch.value) return;

    if (newTab && !isTabVisible(newTab)) {
      tabStore.showTab(newTab);
    }

    if (oldTab === 'table' && newTab !== 'table') {
      if ((modificationStore as any).hasUnsavedChanges) {
        isHandlingTabSwitch.value = true;

        await nextTick();
        activeTab.value = 'table';

        try {
          await ElMessageBox.confirm(
            `您有 ${(modificationStore as any).modificationCount} 条未保存的修改，修改已缓存。是否继续切换？`,
            '提示',
            {
              type: 'warning',
              confirmButtonText: '返回全景图',
              cancelButtonText: '继续切换',
              distinguishCancelAndClose: true,
              closeOnClickModal: false,
              closeOnPressEscape: true,
            },
          );
          isHandlingTabSwitch.value = false;
        } catch (action: any) {
          if (action === 'cancel') {
            isHandlingTabSwitch.value = true;
            activeTab.value = newTab;
            handleTabChange(newTab);
            await nextTick();
            isHandlingTabSwitch.value = false;
          } else {
            isHandlingTabSwitch.value = false;
          }
        }
      }
    }
  });

  const handleTabChange = (tabName: string) => {
    try {
      (tabStore as any).setActiveTab(tabName);
    } catch (error) {
      console.error('Tab切换错误:', error);
    }
  };

  const loadDataFromBackend = async () => {
    try {
      await (functionStore as any).loadFromBackend();
    } catch (error: any) {
      console.error('加载数据失败', error);
      const errorMessage = error.message || error.response?.data?.message || '加载数据失败';
      message.error(errorMessage);
      if (functionStore.functionList.length > 0) {
        console.warn('使用缓存的数据');
      }
    }
  };

  const handleBeforeUnload = (e: BeforeUnloadEvent) => {
    if (checkUnsavedChanges()) {
      e.preventDefault();
      e.returnValue = `您有 ${(modificationStore as any).modificationCount} 条未保存的修改，刷新页面后这些修改将丢失。确定要刷新吗？`;
      return e.returnValue;
    }
  };

  // 刷新页面时，静默清理「已打开但当前无权限」的标签
  const cleanupTabsByPermission = () => {
    const allowedNames = tabConfigs.filter((tab) => canAccessTab(tab)).map((tab) => tab.name);
    const originalVisible: string[] = tabStore.visibleTabs || [];
    const filtered = originalVisible.filter((name) => allowedNames.includes(name));
    tabStore.visibleTabs = filtered;

    // 如果当前激活的 tab 没权限或已被移除，重置为第一个有权限的 tab 或空
    if (!filtered.includes(tabStore.activeTab)) {
      tabStore.activeTab = filtered[0] || '';
    }
  };

  watch(pfdRibbonTabs, (tabs) => {
    const firstTab = tabs[0];
    if (!firstTab) return;
    if (!tabs.some((tab) => tab.id === activeRibbonTab.value)) {
      activeRibbonTab.value = firstTab.id;
    }
  }, { immediate: true });

  onMounted(async () => {
    (configStore as any).forceReloadConfig();

    // 先根据当前权限静默清理不可访问的标签
    cleanupTabsByPermission();

    if (tabStore.visibleTabs.length > 0) {
      activeTab.value = tabStore.activeTab;
    } else {
      activeTab.value = '';
    }

    await loadDataFromBackend();

    window.addEventListener('beforeunload', handleBeforeUnload);

  });

  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', handleBeforeUnload);
  });

  const handleLogout = async () => {
    try {
      await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        type: 'warning',
      });
      (authStore as any).logout();
      message.success('已退出登录');
      router.push('/login');
    } catch {
      // 用户取消
    }
  };

  return {
    // 状态
    authStore,
    tabConfigs,
    pfdRibbonTabs,
    pfdRibbonGroups,
    pfdWorkbenchTabs,
    pfdUserLabel,
    pfdPrimaryPages,
    pfdActivePageLabel,
    pfdLogCount,
    pfdModificationCount,
    pfdPrimaryOpen,
    pfdBottomOpen,
    pfdPrimaryWidth,
    pfdBottomHeight,
    visibleTabs,
    systemTitle,
    activeTab,
    activeRibbonTab,

    // refs
    listRef,
    cardsRef,
    tableRef,
    analysisRef,
    workHoursRef,
    configRef,
    dataRef,
    planRef,
    pmsRef,
    usersRef,

    // 方法
    isTabVisible,
    canAccessTab,
    handleTabClick,
    handleTabRemove,
    handleHeaderTabClose,
    handleCloseAllTabs,
    handleLogout,
    pfdTogglePrimary,
    pfdToggleBottom,
  };
}
