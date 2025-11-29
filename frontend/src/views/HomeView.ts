import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import { ElMessageBox } from 'element-plus';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useAuthStore } from '../stores/authStore';
import { useModificationStore } from '../stores/modificationStore';
import { useRouter } from 'vue-router';
import { hasPermission, hasAnyPermission } from '../utils/permission';
import { message } from '../utils/message';
import { Grid, DataAnalysis, User, FolderOpened, Setting, Document, Calendar } from '@element-plus/icons-vue';
import FunctionList from './FunctionList.vue';
import FunctionCards from './FunctionCards.vue';
import PanoramaView from './PanoramaView.vue';
import FunctionAnalysis from './FunctionAnalysis.vue';
import ConfigManagement from './ConfigManagement.vue';
import DataManagement from './DataManagement.vue';
import PlanSchedule from './PlanSchedule.vue';
import PMSView from './PMSView.vue';
import UserList from './UserList.vue';

type TabPermission = string | string[] | undefined;

export type TabConfig = {
  name: string;
  label: string;
  icon: any;
  permission?: TabPermission;
};

export function useHomeView() {
  const functionStore = useFunctionStore();
  const configStore = useConfigStore();
  const tabStore = useTabStore() as any;
  const authStore = useAuthStore();
  const modificationStore = useModificationStore();
  const router = useRouter();

  const tabConfigs: TabConfig[] = [
    { name: 'list', label: '功能列表', icon: Document, permission: 'function.view' },
    { name: 'table', label: '全景图', icon: Grid, permission: 'function.view' },
    { name: 'analysis', label: '人员需求分析', icon: DataAnalysis, permission: 'evaluation.view' },
    { name: 'data', label: '数据管理', icon: FolderOpened, permission: 'function.update' },
    { name: 'config', label: '配置管理', icon: Setting, permission: 'config.update' },
    { name: 'plan', label: '年度计划', icon: Calendar, permission: 'plan.view' },
    { name: 'pms', label: '项目排期管理', icon: Calendar, permission: 'plan.view' },
    { name: 'users', label: '用户列表', icon: User, permission: 'users.list' },
    { name: 'permissions', label: '权限管理', icon: Setting, permission: 'users.list' },
  ];

  // 方便按 name 查配置
  const tabConfigMap = new Map<string, TabConfig>(tabConfigs.map((t) => [t.name, t]));

  const canAccessTab = (tab?: TabConfig) => {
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

  // 左侧按钮：所有有权限的 tab（不要求已打开）
  const sidebarTabs = computed(() => tabConfigs.filter((tab) => canAccessTab(tab)));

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

  const listRef = ref<InstanceType<typeof FunctionList>>();
  const cardsRef = ref<InstanceType<typeof FunctionCards>>();
  const tableRef = ref<InstanceType<typeof PanoramaView>>();
  const analysisRef = ref<InstanceType<typeof FunctionAnalysis>>();
  const configRef = ref<InstanceType<typeof ConfigManagement>>();
  const dataRef = ref<InstanceType<typeof DataManagement>>();
  const planRef = ref<InstanceType<typeof PlanSchedule>>();
  const pmsRef = ref<InstanceType<typeof PMSView>>();
  const usersRef = ref<InstanceType<typeof UserList>>();

  const sidebarCollapsed = ref(false);
  const toggleSidebar = () => {
    sidebarCollapsed.value = !sidebarCollapsed.value;
  };

  const logLayoutHeights = async (context: string) => {
    await nextTick();

    const getSize = (el: HTMLElement | null) => {
      if (!el) return 'null';
      const rect = el.getBoundingClientRect();
      return `${Math.round(rect.width)}×${Math.round(rect.height)}`;
    };

    const tabsHeader = document.querySelector('.el-tabs__header') as HTMLElement | null;
    const tabsContent = document.querySelector('.el-tabs__content') as HTMLElement | null;
    const activePane = document.querySelector('.el-tab-pane.is-active') as HTMLElement | null;
    const phoenixPage = document.querySelector('.phoenix-page') as HTMLElement | null;
    const phoenixMain = document.querySelector('.phoenix-main') as HTMLElement | null;

    console.log(
      `[${context}] 标签栏: ${getSize(tabsHeader)} | 内容区: ${getSize(
        tabsContent,
      )} | 激活面板: ${getSize(activePane)} | PhoenixPage: ${getSize(
        phoenixPage,
      )} | PhoenixMain: ${getSize(phoenixMain)}`,
    );
  };

  const checkUnsavedChanges = (): boolean =>
    (modificationStore as any).hasUnsavedChanges && activeTab.value === 'table';

  const handleTabClick = async (tabName: string) => {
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
    // await logLayoutHeights('mounted'); 暂时注释掉，避免影响性能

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
    functionStore,
    authStore,
    tabConfigs,
    sidebarTabs,
    visibleTabs,
    visibleHeaderTabs,
    systemTitle,
    activeTab,
    sidebarCollapsed,

    // refs
    listRef,
    cardsRef,
    tableRef,
    analysisRef,
    configRef,
    dataRef,
    planRef,
    pmsRef,
    usersRef,

    // 方法
    isTabVisible,
    canAccessTab,
    toggleSidebar,
    handleTabClick,
    handleTabRemove,
    handleHeaderTabClose,
    handleCloseAllTabs,
    handleLogout,
  };
}


