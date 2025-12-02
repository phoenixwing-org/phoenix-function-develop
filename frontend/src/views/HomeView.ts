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
import WorkHoursAnalysis from './WorkHoursAnalysis.vue';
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
    { name: 'cards', label: '功能卡片', icon: DataAnalysis, permission: 'function.view' },
    { name: 'table', label: '全景图', icon: Grid, permission: 'function.view' },
    { name: 'analysis', label: '人员需求分析', icon: DataAnalysis, permission: 'evaluation.view' },
    { name: 'data', label: '数据管理', icon: FolderOpened, permission: 'function.update' },
    { name: 'config', label: '配置管理', icon: Setting, permission: 'config.update' },
    { name: 'plan', label: '年度计划', icon: Calendar, permission: 'plan.view' },
    { name: 'pms', label: '项目排期管理', icon: Calendar, permission: 'plan.view' },
    { name: 'users', label: '用户列表', icon: User, permission: 'users.list' },
    { name: 'permissions', label: '权限管理', icon: Setting, permission: 'users.list' },
    { name: 'work-hours', label: '工时分析', icon: Calendar, permission: 'work-hours.view' },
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

  // Tabs 容器和按钮的 refs
  const tabsContainerRef = ref<HTMLElement | null>(null);
  const tabButtonRefs = ref<Map<string, HTMLElement>>(new Map());

  // 设置 tab 按钮的 ref
  const setTabButtonRef = (el: any, tabName: string) => {
    if (el) {
      // el-button 组件：el.$el 是实际的 DOM 元素
      // 普通 DOM 元素：el 本身就是
      let buttonEl: HTMLElement | null = null;
      if (el instanceof HTMLElement) {
        buttonEl = el;
      } else if (el.$el instanceof HTMLElement) {
        buttonEl = el.$el;
      } else if (el.$el?.$el instanceof HTMLElement) {
        buttonEl = el.$el.$el;
      }

      if (buttonEl) {
        tabButtonRefs.value.set(tabName, buttonEl);
      }
    } else {
      // 元素被卸载时，清除 ref
      tabButtonRefs.value.delete(tabName);
    }
  };

  // 滚动到 active tab，确保它在可见范围内
  const scrollToActiveTab = () => {
    nextTick(() => {
      if (!tabsContainerRef.value) return;

      const activeButton = tabButtonRefs.value.get(activeTab.value);
      if (!activeButton) return;

      const container = tabsContainerRef.value;
      const containerRect = container.getBoundingClientRect();
      const buttonRect = activeButton.getBoundingClientRect();

      // 计算按钮相对于容器的位置
      const buttonLeft = buttonRect.left - containerRect.left + container.scrollLeft;
      const buttonRight = buttonLeft + buttonRect.width;
      const containerWidth = containerRect.width;
      const scrollLeft = container.scrollLeft;

      // 如果按钮在可视区域左侧，滚动到按钮左边缘
      if (buttonLeft < scrollLeft) {
        container.scrollTo({
          left: buttonLeft - 8, // 留 8px 边距
          behavior: 'smooth',
        });
      }
      // 如果按钮在可视区域右侧，滚动到按钮右边缘
      else if (buttonRight > scrollLeft + containerWidth) {
        container.scrollTo({
          left: buttonRight - containerWidth + 8, // 留 8px 边距
          behavior: 'smooth',
        });
      }
    });
  };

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

  const sidebarCollapsed = ref(false);
  const toggleSidebar = () => {
    sidebarCollapsed.value = !sidebarCollapsed.value;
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

  // 监听 activeTab 变化，自动滚动到可见位置
  watch(activeTab, async (newTab, oldTab) => {
    if (isHandlingTabSwitch.value) return;

    if (newTab && !isTabVisible(newTab)) {
      tabStore.showTab(newTab);
    }

    // 等待 DOM 更新后滚动到 active tab
    await nextTick();
    scrollToActiveTab();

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

  // 监听 visibleHeaderTabs 变化，确保新增 tab 时也能滚动
  watch(visibleHeaderTabs, () => {
    nextTick(() => {
      if (activeTab.value) {
        scrollToActiveTab();
      }
    });
  }, { deep: true });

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

    // 初始化时也滚动到 active tab
    await nextTick();
    scrollToActiveTab();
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
    workHoursRef,
    configRef,
    dataRef,
    planRef,
    pmsRef,
    usersRef,
    tabsContainerRef,

    // 方法
    isTabVisible,
    canAccessTab,
    toggleSidebar,
    handleTabClick,
    handleTabRemove,
    handleHeaderTabClose,
    handleCloseAllTabs,
    handleLogout,
    setTabButtonRef,
  };
}


