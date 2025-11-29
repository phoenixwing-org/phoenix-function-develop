<template>
  <div class="home-view">
    <!-- 顶部栏 -->
    <div class="home-header">
      <div class="sidebar-toggle" @click="toggleSidebar">
        <el-icon>
          <ArrowLeft v-if="!sidebarCollapsed" />
          <ArrowRight v-else />
        </el-icon>
      </div>
      <div class="home-header-title">{{ systemTitle }}</div>
      <div class="home-header-tabs">
        <template v-if="(authStore as any).isActive">
          <!-- 自定义页签头：根据 visibleTabs + 权限渲染，并支持关闭 -->
          <!-- @vue-ignore template type inference -->
          <el-button v-for="tab in visibleHeaderTabs" :key="tab.name"
            :type="activeTab === tab.name ? 'primary' : 'default'" size="small" @click="handleTabClick(tab.name)">
            {{ tab.label }}
            <el-icon class="home-header-tab-close" @click.stop="handleHeaderTabClose(tab.name)">
              <Close />
            </el-icon>
          </el-button>
        </template>
      </div>
      <div class="home-header-actions" v-if="visibleTabs.length > 0">
        <el-icon class="home-header-close-all" @click="handleCloseAllTabs">
          <Close />
        </el-icon>
      </div>
    </div>
    <el-container>
      <!-- 左侧栏 -->
      <el-aside :width="sidebarCollapsed ? '64px' : '300px'" class="left-sidebar">
        <!-- 上半部分：用户信息 + 功能按钮 -->
        <div>
          <!-- 用户信息 -->
          <div class="user-info">
            <el-icon>
              <User />
            </el-icon>
            <span v-show="!sidebarCollapsed">{{ authStore.user?.realName || authStore.user?.username || '用户' }}</span>
          </div>
          <el-divider />

          <div class="tab-buttons">
            <!-- 只有 active 状态的用户才能看到功能 tab -->
            <template v-if="(authStore as any).isActive">
              <!-- @vue-ignore template type inference -->
              <el-tooltip v-for="item in tabConfigs" :key="item.name" :content="item.label" placement="right">
                <el-button :type="activeTab === item.name ? 'primary' : 'default'" class="tab-button"
                  @click="handleTabClick(item.name)">
                  <el-icon>
                    <component :is="item.icon" />
                  </el-icon>
                  <span v-show="!sidebarCollapsed">{{ item.label }}</span>
                </el-button>
              </el-tooltip>
            </template>
          </div>
        </div>

        <!-- 底部：统计信息 + 退出按钮 -->
        <div class="sidebar-footer">
          <div class="statistics" v-show="!sidebarCollapsed">
            <el-divider />
            <h3>数据统计</h3>
            <p>总记录数: {{ functionStore.activeFunctionList.length }}</p>
          </div>

          <el-divider />

          <!-- 退出登录 -->
          <el-button type="info" @click="handleLogout" style="width: 100%;">
            <el-icon>
              <SwitchButton />
            </el-icon>
            <span v-show="!sidebarCollapsed">退出登录</span>
          </el-button>
        </div>
      </el-aside>

      <!-- 中间主内容区 -->
      <el-main>
        <!-- 待审批用户提示 -->
        <div v-if="(authStore as any).isPending" class="pending-warning">
          <el-alert title="账号待审批" type="warning" :closable="false" show-icon>
            <template #default>
              <p>您的账号正在等待管理员审批，请联系管理员。</p>
              <p>审批通过后即可使用系统功能。</p>
            </template>
          </el-alert>
        </div>
        <!-- 如果没有显示的tab，显示欢迎信息 -->
        <div v-if="visibleTabs.length === 0 && (authStore as any).isActive" class="welcome-message">
          <el-empty description="欢迎使用系统">
            <template #image>
              <el-icon style="font-size: 80px; color: #409eff;">
                <Document />
              </el-icon>
            </template>
            <template #description>
              <p style="font-size: 16px; color: #606266; margin: 20px 0;">
                请从左侧菜单选择功能模块开始使用
              </p>
            </template>
          </el-empty>
        </div>



        <!-- Tab标签页（仅负责内容渲染，切换逻辑由顶部 header 控制） -->
        <el-tabs v-if="visibleTabs.length > 0" v-model="activeTab">
          <el-tab-pane v-if="isTabVisible('list')" name="list" closable>
            <FunctionList ref="listRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('cards')" name="cards" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <DataAnalysis />
                </el-icon>
                <span>功能卡片</span>
              </span>
            </template>
            <FunctionCards ref="cardsRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('table')" name="table" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Grid />
                </el-icon>
                <span>全景图</span>
              </span>
            </template>
            <PanoramaView ref="tableRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('analysis')" name="analysis" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <DataAnalysis />
                </el-icon>
                <span>人员需求分析</span>
              </span>
            </template>
            <FunctionAnalysis ref="analysisRef" :active="activeTab === 'analysis'" />
          </el-tab-pane>
          <!-- 需要数据管理相关权限才能看到数据管理 -->
          <el-tab-pane
            v-if="hasAnyPermission(['function.import', 'excel.import', 'function.update', 'data.db.init']) && isTabVisible('data')"
            name="data" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <FolderOpened />
                </el-icon>
                <span>数据管理</span>
              </span>
            </template>
            <DataManagement ref="dataRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('config')" name="config" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Setting />
                </el-icon>
                <span>配置管理</span>
              </span>
            </template>
            <ConfigManagement ref="configRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('plan')" name="plan" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Calendar />
                </el-icon>
                <span>年度计划</span>
              </span>
            </template>
            <PlanSchedule ref="planRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('pms')" name="pms" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Calendar />
                </el-icon>
                <span>项目排期管理</span>
              </span>
            </template>
            <PMSView ref="pmsRef" />
          </el-tab-pane>
          <!-- 需要用户管理相关权限才能看到用户和权限管理 -->
          <el-tab-pane v-if="hasPermission('users.list') && isTabVisible('users')" name="users" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <User />
                </el-icon>
                <span>用户列表</span>
              </span>
            </template>
            <UserList ref="usersRef" />
          </el-tab-pane>
          <el-tab-pane v-if="hasPermission('users.list') && isTabVisible('permissions')" name="permissions" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Setting />
                </el-icon>
                <span>权限管理</span>
              </span>
            </template>
            <PermissionManagementView />
          </el-tab-pane>
        </el-tabs>
      </el-main>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import { ElMessageBox } from 'element-plus';
import { message } from '../utils/message';
import { Grid, ArrowLeft, ArrowRight, DataAnalysis, User, SwitchButton, FolderOpened, Setting, Document, Calendar, Close } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useAuthStore } from '../stores/authStore';
import { useModificationStore } from '../stores/modificationStore';
import { useRouter } from 'vue-router';
import { hasPermission, hasAnyPermission } from '../utils/permission';
import FunctionList from './FunctionList.vue';
import FunctionCards from './FunctionCards.vue';
import PanoramaView from './PanoramaView.vue';
import FunctionAnalysis from './FunctionAnalysis.vue';
import ConfigManagement from './ConfigManagement.vue';
import DataManagement from './DataManagement.vue';
import PlanSchedule from './PlanSchedule.vue';
import PMSView from './PMSView.vue';
import UserList from './UserList.vue';
import PermissionManagementView from './PermissionManagementView.vue';

type TabPermission = string | string[] | undefined;

type TabConfig = {
  name: string;
  label: string;
  icon: any;
  permission?: TabPermission; // 对应权限字符串，例如 'users.list' 或权限数组
};

const functionStore = useFunctionStore();
const configStore = useConfigStore();
// 这里将 tabStore 显式断言为 any，避免 Pinia 类型推断导致的 actions 丢失问题
const tabStore = useTabStore() as any;
const authStore = useAuthStore();
const modificationStore = useModificationStore();
const router = useRouter();

const tabConfigs: TabConfig[] = [
  {
    name: 'list',
    label: '功能列表',
    icon: Document,
    // 对应后端功能数据查看权限
    permission: 'function.view',
  },
  {
    name: 'table',
    label: '全景图',
    icon: Grid,
    // 全景图同样基于功能数据查看
    permission: 'function.view',
  },
  {
    name: 'analysis',
    label: '人员需求分析',
    icon: DataAnalysis,
    // 人员/评估分析使用评估查看权限
    permission: 'evaluation.view',
  },
  {
    name: 'data',
    label: '数据管理',
    icon: FolderOpened,
    // 数据管理以功能编辑为代表权限
    permission: 'function.update',
  },
  {
    name: 'config',
    label: '配置管理',
    icon: Setting,
    // 后端实际权限为 config.update
    permission: 'config.update',
  },
  {
    name: 'plan',
    label: '年度计划',
    icon: Calendar,
    permission: 'plan.view',
  },
  {
    name: 'pms',
    label: '项目排期管理',
    icon: Calendar,
    // PMS 甘特图依赖年度计划，同样使用 plan.view
    permission: 'plan.view',
  },
  {
    name: 'users',
    label: '用户列表',
    icon: User,
    permission: 'users.list',
  },
  {
    name: 'permissions',
    label: '权限管理',
    icon: Setting,
    permission: 'users.list',
  },
];

const canAccessTab = (tab?: TabConfig) => {
  // 防御性处理：tab 为空时直接认为不可见，避免运行时错误
  if (!tab) return false;
  if (!tab.permission) return true;
  if (Array.isArray(tab.permission)) {
    return hasAnyPermission(tab.permission);
  }
  return hasPermission(tab.permission);
};

// 本地辅助方法：判断某个 tab 是否可见（基于 store 中的 visibleTabs）
const isTabVisible = (tabName: string) => {
  return tabStore.visibleTabs.includes(tabName);
};

// 头部需要展示的标签（已打开 + 有权限）
const visibleHeaderTabs = computed(() =>
  tabConfigs.filter((tab) => isTabVisible(tab.name) && canAccessTab(tab))
);

// 系统标题（使用公司名，优先从前端配置读取）
const systemTitle = computed(() => {
  // 优先从 localStorage 的前端配置读取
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

  // 如果前端配置没有，再从后端配置读取
  if (!companyName) {
    const config = configStore.config as any;
    companyName = config?.company?.name || '';
  }

  return companyName ? `${companyName} 软件开发评估` : '软件开发评估';
});

const activeTab = ref(tabStore.activeTab); // 从store恢复上次的标签页
const isHandlingTabSwitch = ref(false); // 标记是否正在处理tab切换（避免重复弹出提示）
const listRef = ref<InstanceType<typeof FunctionList>>();
const cardsRef = ref<InstanceType<typeof FunctionCards>>();
const tableRef = ref<InstanceType<typeof PanoramaView>>();
const analysisRef = ref<InstanceType<typeof FunctionAnalysis>>();
const configRef = ref<InstanceType<typeof ConfigManagement>>();
const dataRef = ref<InstanceType<typeof DataManagement>>();
const planRef = ref<InstanceType<typeof PlanSchedule>>();
const pmsRef = ref<InstanceType<typeof PMSView>>();
const usersRef = ref<InstanceType<typeof UserList>>();
const sidebarCollapsed = ref(false); // 侧边栏是否收缩

// 切换侧边栏
const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value;
};

// 调试：打印布局各层尺寸
const logLayoutHeights = async (context: string) => {
  await nextTick();

  const getSize = (el: HTMLElement | null) => {
    if (!el) return 'null';
    const rect = el.getBoundingClientRect();
    return `${Math.round(rect.width)}×${Math.round(rect.height)}`;
  };

  // 查找关键元素
  const tabsHeader = document.querySelector('.el-tabs__header') as HTMLElement | null;
  const tabsContent = document.querySelector('.el-tabs__content') as HTMLElement | null;
  const activePane = document.querySelector('.el-tab-pane.is-active') as HTMLElement | null;
  const phoenixPage = document.querySelector('.phoenix-page') as HTMLElement | null;
  const phoenixMain = document.querySelector('.phoenix-main') as HTMLElement | null;

  console.log(`[${context}] 标签栏: ${getSize(tabsHeader)} | 内容区: ${getSize(tabsContent)} | 激活面板: ${getSize(activePane)} | PhoenixPage: ${getSize(phoenixPage)} | PhoenixMain: ${getSize(phoenixMain)}`);
};

// 检查是否有未保存的修改（全景图）
const checkUnsavedChanges = (): boolean => {
  return (modificationStore as any).hasUnsavedChanges && activeTab.value === 'table';
};

// Tab 点击处理
const handleTabClick = async (tabName: string) => {
  // 如果tab未显示，先显示它
  if (!isTabVisible(tabName)) {
    tabStore.showTab(tabName);
  }
  // 切换并激活
  activeTab.value = tabName;
  handleTabChange(tabName);
};

// Tab 关闭处理
const handleTabRemove = (tabName: string) => {
  tabStore.hideTab(tabName);
  // 如果关闭的是当前激活的tab，activeTab会自动切换到其他可见的tab（在store中处理）
  if (activeTab.value === tabName && tabStore.visibleTabs.length > 0) {
    activeTab.value = tabStore.visibleTabs[tabStore.visibleTabs.length - 1];
  }
};

// 顶部自定义标签栏关闭事件（复用原有逻辑）
const handleHeaderTabClose = (tabName: string) => {
  handleTabRemove(tabName);
};

// 顶部动作区：关闭所有已打开页面
const handleCloseAllTabs = async () => {
  if (visibleTabs.value.length === 0) return;
  try {
    await ElMessageBox.confirm(
      '确定要关闭所有已打开的页面吗？',
      '提示',
      {
        type: 'warning',
        confirmButtonText: '确定关闭',
        cancelButtonText: '取消',
      }
    );
    tabStore.visibleTabs = [];
    activeTab.value = '';
  } catch {
    // 用户取消
  }
};

// 计算可见的tab列表
const visibleTabs = computed(() => tabStore.visibleTabs);


// 监听 activeTab 变化，提示未保存的修改（不阻止切换，因为有前端缓存）
watch(activeTab, async (newTab, oldTab) => {
  // 如果正在处理切换，跳过（避免重复弹出提示）
  if (isHandlingTabSwitch.value) {
    return;
  }

  // 确保新tab在可见列表中（如果不在，则添加）
  if (newTab && !isTabVisible(newTab)) {
    tabStore.showTab(newTab);
  }

  // 如果从全景图切换到其他tab，检查未保存的修改
  if (oldTab === 'table' && newTab !== 'table') {
    // 检查是否有未保存的修改
    if ((modificationStore as any).hasUnsavedChanges) {
      // 标记正在处理切换
      isHandlingTabSwitch.value = true;

      // 阻止切换，恢复原tab
      await nextTick();
      activeTab.value = 'table';

      // 弹出确认框（默认返回全景图）
      try {
        await ElMessageBox.confirm(
          `您有 ${(modificationStore as any).modificationCount} 条未保存的修改，修改已缓存。是否继续切换？`,
          '提示',
          {
            type: 'warning',
            confirmButtonText: '返回全景图',
            cancelButtonText: '继续切换',
            distinguishCancelAndClose: true,
            closeOnClickModal: false, // 不允许点击遮罩关闭
            closeOnPressEscape: true, // ESC 键关闭（默认返回全景图）
          }
        );
        // 用户选择返回（confirm按钮）
        // activeTab 已经是 'table'，不需要修改
        // 重置标记
        isHandlingTabSwitch.value = false;
      } catch (action: any) {
        // 用户选择继续切换（cancel按钮）或关闭对话框
        if (action === 'cancel') {
          // 用户选择继续切换
          isHandlingTabSwitch.value = true; // 保持标记，避免watch再次触发
          activeTab.value = newTab;
          handleTabChange(newTab);
          // 重置标记
          await nextTick();
          isHandlingTabSwitch.value = false;
        } else {
          // 用户关闭对话框，默认返回全景图
          isHandlingTabSwitch.value = false;
        }
      }
    }
  }
});

// 标签页切换处理（实际执行切换）
const handleTabChange = (tabName: string) => {
  try {
    (tabStore as any).setActiveTab(tabName);
    // 图表初始化由 watch props.active 处理，这里不需要重复触发
  } catch (error) {
    console.error('Tab切换错误:', error);
  }
};

// 从后端加载数据并缓存
const loadDataFromBackend = async () => {
  try {
    await (functionStore as any).loadFromBackend();
    // 不显示成功消息，避免每次刷新都弹窗
    // message.success('数据加载成功');
  } catch (error: any) {
    console.error('加载数据失败', error);
    const errorMessage = error.message || error.response?.data?.message || '加载数据失败';
    message.error(errorMessage);
    // 如果后端服务不可用，使用缓存的数据
    if (functionStore.functionList.length > 0) {
      console.warn('使用缓存的数据');
    }
  }
};

// 页面刷新前提示
const handleBeforeUnload = (e: BeforeUnloadEvent) => {
  if (checkUnsavedChanges()) {
    // 标准方式：设置 returnValue
    e.preventDefault();
    e.returnValue = `您有 ${(modificationStore as any).modificationCount} 条未保存的修改，刷新页面后这些修改将丢失。确定要刷新吗？`;
    return e.returnValue;
  }
};

// 首次加载时拉取配置和数据
onMounted(async () => {
  // 整页刷新时，强制更新配置（清除旧缓存）
  // 每次页面加载时都强制更新一次配置，确保配置是最新的
  (configStore as any).forceReloadConfig();

  // 恢复上次的标签页和可见tab列表（从store恢复）
  // 如果没有任何可见的tab，保持空列表（显示欢迎信息）
  if (tabStore.visibleTabs.length > 0) {
    activeTab.value = tabStore.activeTab;
  }

  // 从后端加载数据并缓存（每次刷新主页时都重新加载）
  await loadDataFromBackend();
  // 调试：初次加载完成后打印布局高度
  await logLayoutHeights('mounted');

  // 添加页面刷新前提示
  window.addEventListener('beforeunload', handleBeforeUnload);
});

// 组件卸载时移除事件监听
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload);
});



// 退出登录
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

</script>

<style scoped>
.home-view {
  height: 100vh;
  width: 100%;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}

.home-view :deep(.el-container) {
  flex: 1;
  min-height: 0;
  /* 允许 flex 子元素正确收缩，防止被内部元素撑大 */
  overflow: hidden;
  /* 防止内容溢出 */
  width: 100%;
  display: flex;
}

.home-view :deep(.el-aside) {
  flex-shrink: 0;
  flex-grow: 0;
  align-self: stretch;
  /* 填充父容器高度，但不撑大父容器 */
}

.home-view :deep(.el-main) {
  flex: 1;
  min-width: 0;
  min-height: 0;
  /* 允许 flex 子元素正确收缩，防止被内部元素撑大 */
  height: 100%;
  /* 高度锁定为父容器高度 */
  max-height: 100%;
  overflow: hidden;
  /* 内部内容超出时由内部滚动容器处理，而不是撑高自身 */
}

.left-sidebar {
  background-color: #f5f5f5;
  border-right: 1px solid #e0e0e0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  position: relative;
  transition: width 0.3s;
}

.sidebar-toggle {
  width: 32px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background-color: rgba(255, 255, 255, 0.05);
  /* 几乎透明的背景 */
  border: 1px solid rgba(255, 255, 255, 0.6);
  /* 浅色描边，让轮廓清晰 */
  border-radius: 4px;
  transition: all 0.3s;
  box-sizing: border-box;
}

.sidebar-toggle:hover {
  background-color: rgba(255, 255, 255, 0.18);
  border-color: #ffffff;
}

.home-view :deep(.el-main) {
  padding: 0;
  overflow: hidden;
  flex: 1;
  min-width: 0;
  min-height: 0;
  /* 允许 flex 子元素正确收缩 */
  width: 0;
  /* 确保 flex 子元素可以收缩 */
  display: flex;
  flex-direction: column;
}

.home-view :deep(.el-tabs) {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
}

.home-view :deep(.el-tabs__header) {
  display: none;
  /* 隐藏 el-tabs 自带的标签栏，只保留顶部 header 的标签按钮 */
}

.home-view :deep(.el-tabs__nav-wrap) {
  padding-left: 0;
}

.home-view :deep(.el-tabs__content) {
  padding: 0 !important;
  flex: 1;
  min-height: 0;
  /* 允许 flex 子元素正确收缩 */
  overflow: hidden;
  width: 100%;
}

.home-view :deep(.el-tab-pane) {
  height: 100%;
  overflow: hidden;
  width: 100%;
  display: flex;
  flex-direction: column;
}

.tab-label {
  display: flex;
  align-items: center;
  gap: 6px;
}

.refresh-icon {
  margin-left: 4px;
  cursor: pointer;
  transition: transform 0.3s;
  font-size: 14px;
}

.refresh-icon:hover {
  transform: rotate(180deg);
  color: #409eff;
}

.tab-buttons {
  margin-bottom: 20px;
}

.tab-button {
  width: 100%;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 12px;
}

.tab-button .el-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

.tab-button span {
  flex: 1;
  text-align: left;
}


.statistics {
  margin-top: 20px;
}

.statistics h3 {
  margin: 0 0 10px 0;
  font-size: 14px;
}

.statistics p {
  margin: 5px 0;
  font-size: 12px;
  color: #666;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  background-color: #f5f7fa;
  border-radius: 4px;
  margin-bottom: 10px;
}

.user-info .el-icon {
  font-size: 18px;
  color: #409eff;
}

.user-info span {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.sidebar-footer {
  margin-top: auto;
  padding-top: 12px;
}

.welcome-message {
  flex: 1;
  /* 占满 el-main 可用高度 */
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 40px;
}

.home-header {
  width: 100%;
  height: 32px;
  min-height: 32px;
  max-height: 32px;
  line-height: 32px;
  display: flex;
  align-items: center;
  padding: 0 8px;
  box-sizing: border-box;
  font-size: 13px;
  color: #f5f7fa;
  /* 更柔和的蓝绿渐变背景 */
  background-image: linear-gradient(90deg, #1f2f98, #3b82f6, #22c55e);
  flex-shrink: 0;
}

.home-header-title {
  margin: 0 8px;
  flex: 0 0 260px;
  /* 固定占用 260px 宽度 */
  max-width: 260px;
  font-size: 13px;
  color: #e5f0ff;
  text-align: left;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.home-header-tabs {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  /* 标签靠左排列 */
  overflow: hidden;
}

.home-header-actions {
  display: flex;
  align-items: center;
  margin-left: 8px;
}

.home-header-close-all {
  font-size: 16px;
  cursor: pointer;
  color: #e5f0ff;
  opacity: 0.8;
  border-radius: 50%;
  padding: 2px;
  transition: opacity 0.2s ease, transform 0.2s ease, background-color 0.2s ease;
}

.home-header-close-all:hover {
  opacity: 1;
  transform: scale(1.1);
  background-color: rgba(255, 255, 255, 0.18);
}

.home-header-tabs :deep(.el-button) {
  border: none;
  background-color: transparent;
  color: #dbeafe;
  /* 未选中文本：浅蓝 */
}

.home-header-tabs :deep(.el-button.is-text) {
  padding: 4px 8px;
}

.home-header-tabs :deep(.el-button--primary) {
  background-color: #ffffff;
  color: #2563eb;
  /* 选中文本：深蓝 */
  border-radius: 4px;
  font-weight: 500;
}

.home-header-tab-close {
  margin-left: 4px;
  font-size: 12px;
  cursor: pointer;
}
</style>
