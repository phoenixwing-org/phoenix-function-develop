import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import type {
  PnwNavigationNode,
  PnwBottomPanelTab,
  PnwViewBlockComponentContributions,
} from 'phoenix-wing';
import PfdPrimaryPanel from '../components/PfdPrimaryPanel.vue';
import PfdBottomPanel from '../components/PfdBottomPanel.vue';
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
import {
  PfdWorkbenchPageMap,
  PfdWorkbenchPages,
  PfdWorkbenchRibbonTabs,
  type PfdRibbonTabId,
  type PfdWorkbenchPageDefinition,
} from '../config/PfdWorkbenchRegistry';

export function useHomeView() {
  const functionStore = useFunctionStore();
  const configStore = useConfigStore();
  const tabStore = useTabStore();
  const authStore = useAuthStore();
  const modificationStore = useModificationStore();
  const outputStore = useOutputStore();
  const router = useRouter();
  const {
    pfdLayoutState,
    pfdPresentation,
    pfdRibbonAppearance,
    pfdTreeCollapsed,
    pfdTreeAppearance,
    pfdColorScheme,
    pfdTabBarPlacement,
    pfdDisplaySettingsPositions,
    pfdExpandedNodeIds,
    pfdPrimaryOpen,
  } = usePfdWorkbenchLayout();

  const canAccessTab = (tab?: PfdWorkbenchPageDefinition) => {
    if (!tab) return false;
    if (!tab.permission) return true;
    if (Array.isArray(tab.permission)) {
      return hasAnyPermission(tab.permission);
    }
    return hasPermission(tab.permission);
  };

  // 头部标签：已打开 + 有权限
  const pfdVisiblePages = computed(() =>
    tabStore.visibleTabs
      .map((pageId) => PfdWorkbenchPageMap.get(pageId))
      .filter((page): page is PfdWorkbenchPageDefinition =>
        page !== undefined && canAccessTab(page),
      ),
  );

  const pfdAccessiblePages = computed(() =>
    PfdWorkbenchPages.filter((page) => canAccessTab(page)),
  );

  const pfdRibbonTabs = computed(() =>
    PfdWorkbenchRibbonTabs.filter((ribbonTab) =>
      pfdAccessiblePages.value.some((page) => page.ribbonTab === ribbonTab.id),
    ),
  );

  const activeRibbonTab = ref<PfdRibbonTabId>('functions');

  const pfdPrimaryPages = computed(() =>
    pfdAccessiblePages.value.map((page) => ({
      id: page.id,
      label: page.label,
    })),
  );

  const pfdNavigationNodes = computed<readonly PnwNavigationNode[]>(() =>
    pfdRibbonTabs.value.map((ribbonTab, ribbonIndex) => ({
      id: ribbonTab.id,
      label: ribbonTab.label,
      shortLabel: ribbonTab.label,
      order: ribbonIndex,
      children: pfdAccessiblePages.value
        .filter((page) => page.ribbonTab === ribbonTab.id)
        .map((page, pageIndex) => ({
          id: page.id,
          label: page.label,
          icon: page.icon,
          order: pageIndex,
        })),
    })),
  );

  const pfdActiveBottomTabId = ref('output');
  const pfdBottomTabs = computed<readonly PnwBottomPanelTab[]>(() => [{
    id: 'output',
    label: '运行日志',
    count: outputStore.outputLines.length,
  }]);

  /**
   * Wing 由动态组件贡献自动解析 Block 可用性与 Bottom 页签；页面切换不会
   * 重建全局日志组件，因而底栏显隐和日志状态始终属于整个 Function 会话。
   */
  const pfdWorkbenchViewBlocks = computed<PnwViewBlockComponentContributions>(() => ({
    primary: {
      component: PfdPrimaryPanel,
      props: {
        pages: pfdPrimaryPages.value,
        activePageId: activeTab.value,
      },
    },
    bottom: {
      component: PfdBottomPanel,
      tabs: pfdBottomTabs.value,
    },
  }));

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

  const activeTab = computed(() => tabStore.activeTab);

  /**
   * Shell 的模块标签和 Ribbon 都使用同一棵 Wing Navigation Tree。
   * 切换模块但尚未打开该模块页面时，保持已打开页面不变，仅切换 Ribbon 内容。
   */
  const pfdActiveNavigationNodeId = computed(() => {
    const activePage = PfdWorkbenchPageMap.get(activeTab.value);
    return activePage?.ribbonTab === activeRibbonTab.value
      ? activeTab.value
      : activeRibbonTab.value;
  });

  const pfdWorkbenchTabs = computed(() =>
    pfdVisiblePages.value.map((page) => ({
      id: page.id,
      pageId: page.id,
      title: page.label,
      dirty: page.id === 'table' && Boolean((modificationStore as any).hasUnsavedChanges),
    })),
  );

  const pfdUserLabel = computed(() =>
    authStore.user?.realName || authStore.user?.username || '用户',
  );

  const pfdActivePageLabel = computed(() =>
    PfdWorkbenchPageMap.get(activeTab.value)?.label || '',
  );

  const pfdGetPageProps = (page: PfdWorkbenchPageDefinition) =>
    page.activeAware ? { active: activeTab.value === page.id } : {};

  const pfdLogCount = computed(() => outputStore.outputLines.length);
  const pfdModificationCount = computed(() =>
    Number((modificationStore as any).modificationCount || 0),
  );

  const checkUnsavedChanges = (): boolean =>
    (modificationStore as any).hasUnsavedChanges && activeTab.value === 'table';

  let pfdLeaveConfirmationPending = false;

  const pfdConfirmLeavePanorama = async (actionLabel: string): Promise<boolean> => {
    if (!checkUnsavedChanges()) return true;
    if (pfdLeaveConfirmationPending) return false;

    pfdLeaveConfirmationPending = true;

    try {
      await ElMessageBox.confirm(
        `您有 ${(modificationStore as any).modificationCount} 条未保存的修改，修改已缓存。是否继续${actionLabel}？`,
        '提示',
        {
          type: 'warning',
          confirmButtonText: '返回全景图',
          cancelButtonText: `继续${actionLabel}`,
          distinguishCancelAndClose: true,
          closeOnClickModal: false,
          closeOnPressEscape: true,
        },
      );
      return false;
    } catch (action) {
      return action === 'cancel';
    } finally {
      pfdLeaveConfirmationPending = false;
    }
  };

  const handleTabClick = async (tabName: string) => {
    const tabConfig = PfdWorkbenchPageMap.get(tabName);
    if (!tabConfig || !canAccessTab(tabConfig)) return;
    if (activeTab.value !== tabName && !(await pfdConfirmLeavePanorama('切换'))) return;

    activeRibbonTab.value = tabConfig.ribbonTab;
    tabStore.showTab(tabName);
  };

  const handleRibbonModuleSelect = (moduleId: string) => {
    if (pfdRibbonTabs.value.some((tab) => tab.id === moduleId)) {
      activeRibbonTab.value = moduleId as PfdRibbonTabId;
    }
  };

  const handleTabRemove = async (tabName: string) => {
    if (activeTab.value === tabName && !(await pfdConfirmLeavePanorama('关闭'))) return;
    tabStore.hideTab(tabName);
  };

  const handleHeaderTabClose = async (tabName: string) => {
    await handleTabRemove(tabName);
  };

  const handleCloseAllTabs = async () => {
    if (tabStore.visibleTabs.length === 0) return;
    try {
      if (checkUnsavedChanges()) {
        if (!(await pfdConfirmLeavePanorama('关闭全部页面'))) return;
      } else {
        await ElMessageBox.confirm('确定要关闭所有已打开的页面吗？', '提示', {
          type: 'warning',
          confirmButtonText: '确定关闭',
          cancelButtonText: '取消',
        });
      }
      tabStore.pfdCloseAllTabs();
    } catch {
      // 用户取消
    }
  };

  watch(activeTab, (pageId) => {
    const page = PfdWorkbenchPageMap.get(pageId);
    if (page && canAccessTab(page)) {
      activeRibbonTab.value = page.ribbonTab;
    }
  }, { immediate: true });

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
    const allowedNames = PfdWorkbenchPages
      .filter((page) => canAccessTab(page))
      .map((page) => page.id);
    tabStore.pfdRestrictVisibleTabs(allowedNames);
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
    pfdWorkbenchTabs,
    pfdVisiblePages,
    pfdUserLabel,
    pfdPrimaryPages,
    pfdActivePageLabel,
    pfdGetPageProps,
    pfdLogCount,
    pfdModificationCount,
    pfdPrimaryOpen,
    pfdLayoutState,
    pfdPresentation,
    pfdRibbonAppearance,
    pfdTreeCollapsed,
    pfdTreeAppearance,
    pfdColorScheme,
    pfdTabBarPlacement,
    pfdDisplaySettingsPositions,
    pfdExpandedNodeIds,
    pfdNavigationNodes,
    pfdActiveNavigationNodeId,
    pfdWorkbenchViewBlocks,
    pfdActiveBottomTabId,
    systemTitle,
    activeTab,

    // 方法
    handleTabClick,
    handleHeaderTabClose,
    handleCloseAllTabs,
    handleLogout,
    handleRibbonModuleSelect,
  };
}
