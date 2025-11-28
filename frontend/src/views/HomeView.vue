<template>
  <div class="home-view">
    <el-container>
      <!-- 左侧栏 -->
      <el-aside :width="sidebarCollapsed ? '64px' : '300px'" class="left-sidebar">
        <div class="sidebar-toggle" @click="toggleSidebar">
          <el-icon>
            <ArrowLeft v-if="!sidebarCollapsed" />
            <ArrowRight v-else />
          </el-icon>
        </div>
        <div class="sidebar-content" v-show="!sidebarCollapsed">
          <h2>{{ systemTitle }}</h2>
          <el-divider />
          
          <!-- 用户信息 -->
          <div class="user-info">
            <el-icon><User /></el-icon>
            <span>{{ authStore.user?.realName || authStore.user?.username || '用户' }}</span>
          </div>
          <el-divider />
          
          <!-- 标签页切换按钮 -->
          <div class="tab-buttons">
            <!-- 只有 active 状态的用户才能看到功能 tab -->
            <template v-if="(authStore as any).isActive">
              <el-button 
                :type="activeTab === 'list' ? 'primary' : 'default'" 
                @click="handleTabClick('list')" 
                class="tab-button"
              >
                <el-icon><Document /></el-icon>
                <span>功能列表</span>
              </el-button>
              <el-button 
                :type="activeTab === 'table' ? 'primary' : 'default'" 
                @click="handleTabClick('table')" 
                class="tab-button"
              >
                <el-icon><Grid /></el-icon>
                <span>全景图</span>
              </el-button>
              <el-button 
                :type="activeTab === 'analysis' ? 'primary' : 'default'" 
                @click="handleTabClick('analysis')" 
                class="tab-button"
              >
                <el-icon><DataAnalysis /></el-icon>
                <span>人员需求分析</span>
              </el-button>
              <!-- 需要数据管理相关权限才能看到数据管理 -->
              <el-button 
                v-if="hasAnyPermission(['function.import', 'excel.import', 'function.update', 'data.db.init'])"
                :type="activeTab === 'data' ? 'primary' : 'default'" 
                @click="handleTabClick('data')" 
                class="tab-button"
              >
                <el-icon><FolderOpened /></el-icon>
                <span>数据管理</span>
              </el-button>
              <el-button 
                :type="activeTab === 'config' ? 'primary' : 'default'" 
                @click="handleTabClick('config')" 
                class="tab-button"
              >
                <el-icon><Setting /></el-icon>
                <span>配置管理</span>
              </el-button>
              <el-button 
                :type="activeTab === 'plan' ? 'primary' : 'default'" 
                @click="handleTabClick('plan')" 
                class="tab-button"
              >
                <el-icon><Calendar /></el-icon>
                <span>年度计划</span>
              </el-button>
              <el-button 
                :type="activeTab === 'pms' ? 'primary' : 'default'" 
                @click="handleTabClick('pms')" 
                class="tab-button"
              >
                <el-icon><Calendar /></el-icon>
                <span>项目排期管理</span>
              </el-button>
              <!-- 需要用户管理相关权限才能看到用户和权限管理 -->
              <el-button 
                v-if="hasPermission('users.list')"
                :type="activeTab === 'users' ? 'primary' : 'default'" 
                @click="handleTabClick('users')" 
                class="tab-button"
              >
                <el-icon><User /></el-icon>
                <span>用户列表</span>
              </el-button>
              <el-button 
                v-if="hasPermission('users.list')"
                :type="activeTab === 'permissions' ? 'primary' : 'default'" 
                @click="handleTabClick('permissions')" 
                class="tab-button"
              >
                <el-icon><Setting /></el-icon>
                <span>权限管理</span>
              </el-button>
            </template>
          </div>
          
          <el-divider />
          
          <div class="statistics">
            <h3>数据统计</h3>
            <p>总记录数: {{ functionStore.activeFunctionList.length }}</p>
          </div>
          
          <el-divider />
          
          <!-- 退出登录 -->
          <el-button type="info" @click="handleLogout" style="width: 100%;">
            <el-icon><SwitchButton /></el-icon>
            退出登录
          </el-button>
        </div>
      </el-aside>
      
      <!-- 中间主内容区 -->
      <el-main>
        <!-- 待审批用户提示 -->
        <div v-if="(authStore as any).isPending" class="pending-warning">
          <el-alert
            title="账号待审批"
            type="warning"
            :closable="false"
            show-icon
          >
            <template #default>
              <p>您的账号正在等待管理员审批，请联系管理员。</p>
              <p>审批通过后即可使用系统功能。</p>
            </template>
          </el-alert>
        </div>
        
        <!-- 只有 active 状态的用户才能看到功能 tab -->
        <div v-if="(authStore as any).isActive">
          <!-- 如果没有显示的tab，显示欢迎信息 -->
          <div v-if="visibleTabs.length === 0" class="welcome-message">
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
          
          <!-- Tab标签页 -->
          <el-tabs v-else v-model="activeTab" @tab-change="handleTabChangeWithCheck" @tab-remove="handleTabRemove">
            <el-tab-pane v-if="tabStore.isTabVisible('list')" name="list" closable>
              <template #label>
                <span class="tab-label">
                  <el-icon><Document /></el-icon>
                  <span>功能列表</span>
                </span>
              </template>
              <FunctionList ref="listRef" />
            </el-tab-pane>
            <el-tab-pane v-if="tabStore.isTabVisible('cards')" name="cards" closable>
              <template #label>
                <span class="tab-label">
                  <el-icon><DataAnalysis /></el-icon>
                  <span>功能卡片</span>
                </span>
              </template>
              <FunctionCards ref="cardsRef" />
            </el-tab-pane>
            <el-tab-pane v-if="tabStore.isTabVisible('table')" name="table" closable>
              <template #label>
                <span class="tab-label">
                  <el-icon><Grid /></el-icon>
                  <span>全景图</span>
                </span>
              </template>
              <PanoramaView ref="tableRef" />
            </el-tab-pane>
            <el-tab-pane v-if="tabStore.isTabVisible('analysis')" name="analysis" closable>
              <template #label>
                <span class="tab-label">
                  <el-icon><DataAnalysis /></el-icon>
                  <span>人员需求分析</span>
                </span>
              </template>
              <FunctionAnalysis ref="analysisRef" :active="activeTab === 'analysis'" />
            </el-tab-pane>
            <!-- 需要数据管理相关权限才能看到数据管理 -->
            <el-tab-pane v-if="hasAnyPermission(['function.import', 'excel.import', 'function.update', 'data.db.init']) && tabStore.isTabVisible('data')" name="data" closable>
              <template #label>
                <span class="tab-label">
                  <el-icon><FolderOpened /></el-icon>
                  <span>数据管理</span>
                </span>
              </template>
              <DataManagement ref="dataRef" />
            </el-tab-pane>
            <el-tab-pane v-if="tabStore.isTabVisible('config')" name="config" closable>
              <template #label>
                <span class="tab-label">
                  <el-icon><Setting /></el-icon>
                  <span>配置管理</span>
                </span>
              </template>
              <ConfigManagement ref="configRef" />
            </el-tab-pane>
            <el-tab-pane v-if="tabStore.isTabVisible('plan')" name="plan" closable>
              <template #label>
                <span class="tab-label">
                  <el-icon><Calendar /></el-icon>
                  <span>年度计划</span>
                </span>
              </template>
              <PlanSchedule ref="planRef" />
            </el-tab-pane>
            <el-tab-pane v-if="tabStore.isTabVisible('pms')" name="pms" closable>
              <template #label>
                <span class="tab-label">
                  <el-icon><Calendar /></el-icon>
                  <span>项目排期管理</span>
                </span>
              </template>
              <PMSView ref="pmsRef" />
            </el-tab-pane>
            <!-- 需要用户管理相关权限才能看到用户和权限管理 -->
            <el-tab-pane v-if="hasPermission('users.list') && tabStore.isTabVisible('users')" name="users" closable>
              <template #label>
                <span class="tab-label">
                  <el-icon><User /></el-icon>
                  <span>用户列表</span>
                </span>
              </template>
              <UserList ref="usersRef" />
            </el-tab-pane>
            <el-tab-pane v-if="hasPermission('users.list') && tabStore.isTabVisible('permissions')" name="permissions" closable>
              <template #label>
                <span class="tab-label">
                  <el-icon><Setting /></el-icon>
                  <span>权限管理</span>
                </span>
              </template>
              <PermissionManagementView />
            </el-tab-pane>
          </el-tabs>
        </div>
      </el-main>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import { ElMessageBox } from 'element-plus';
import { message } from '../utils/message';
import { Grid, ArrowLeft, ArrowRight, DataAnalysis, User, SwitchButton, FolderOpened, Setting, Document, Calendar } from '@element-plus/icons-vue';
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

const functionStore = useFunctionStore();
const configStore = useConfigStore();
const tabStore = useTabStore();
const authStore = useAuthStore();
const modificationStore = useModificationStore();
const router = useRouter();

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

// 检查是否有未保存的修改（全景图）
const checkUnsavedChanges = (): boolean => {
  return (modificationStore as any).hasUnsavedChanges && activeTab.value === 'table';
};

// Tab 点击处理
const handleTabClick = async (tabName: string) => {
  // 如果tab未显示，先显示它
  if (!tabStore.isTabVisible(tabName)) {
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

// 计算可见的tab列表
const visibleTabs = computed(() => tabStore.visibleTabs);


// 监听 activeTab 变化，提示未保存的修改（不阻止切换，因为有前端缓存）
watch(activeTab, async (newTab, oldTab) => {
  // 如果正在处理切换，跳过（避免重复弹出提示）
  if (isHandlingTabSwitch.value) {
    return;
  }
  
  // 确保新tab在可见列表中（如果不在，则添加）
  if (newTab && !tabStore.isTabVisible(newTab)) {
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

// Tab 切换处理（el-tabs 的 @tab-change 事件）
const handleTabChangeWithCheck = async (tabName: string) => {
  // 正常切换（提示已在 watch 中处理）
  handleTabChange(tabName);
};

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
}

.home-view :deep(.el-container) {
  height: 100vh;
  width: 100%;
  display: flex;
}

.home-view :deep(.el-aside) {
  flex-shrink: 0;
}

.home-view :deep(.el-main) {
  flex: 1;
  min-width: 0;
}

.left-sidebar {
  background-color: #f5f5f5;
  border-right: 1px solid #e0e0e0;
  height: 100vh;
  overflow-y: auto;
  position: relative;
  transition: width 0.3s;
}

.sidebar-toggle {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background-color: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  z-index: 10;
  transition: all 0.3s;
}

.sidebar-toggle:hover {
  background-color: #f0f0f0;
  border-color: #409eff;
}

.home-view :deep(.el-main) {
  padding: 0;
  height: 100vh;
  overflow: hidden;
  flex: 1;
  min-width: 0;
  width: 0; /* 确保 flex 子元素可以收缩 */
}

.home-view :deep(.el-tabs) {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
}

.home-view :deep(.el-tabs__header) {
  margin: 0;
  padding: 0 !important;
  left: 0 !important;
}

.home-view :deep(.el-tabs__nav-wrap) {
  padding-left: 0;
}

.home-view :deep(.el-tabs__content) {
  padding: 0 !important;
  flex: 1;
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

.sidebar-content {
  padding: 20px;
}

.sidebar-content h2 {
  margin: 0 0 20px 0;
  font-size: 18px;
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
  padding-left: 20px;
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

.welcome-message {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  width: 100%;
  padding: 40px;
}

</style>

