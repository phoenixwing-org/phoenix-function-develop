<template>
  <div class="function-view">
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
            <span>{{ authStore.username || '用户' }}</span>
          </div>
          <el-divider />
          
          <!-- 标签页切换按钮 -->
          <div class="tab-buttons">
            <el-button 
              :type="activeTab === 'list' ? 'primary' : 'default'" 
              @click="activeTab = 'list'; handleTabChange('list')" 
              class="tab-button"
            >
              <el-icon><Document /></el-icon>
              <span>功能列表</span>
            </el-button>
            <el-button 
              :type="activeTab === 'table' ? 'primary' : 'default'" 
              @click="activeTab = 'table'; handleTabChange('table')" 
              class="tab-button"
            >
              <el-icon><Grid /></el-icon>
              <span>全景图</span>
            </el-button>
            <el-button 
              :type="activeTab === 'analysis' ? 'primary' : 'default'" 
              @click="activeTab = 'analysis'; handleTabChange('analysis')" 
              class="tab-button"
            >
              <el-icon><DataAnalysis /></el-icon>
              <span>人员需求分析</span>
            </el-button>
            <el-button 
              :type="activeTab === 'data' ? 'primary' : 'default'" 
              @click="activeTab = 'data'; handleTabChange('data')" 
              class="tab-button"
            >
              <el-icon><FolderOpened /></el-icon>
              <span>数据管理</span>
            </el-button>
            <el-button 
              :type="activeTab === 'config' ? 'primary' : 'default'" 
              @click="activeTab = 'config'; handleTabChange('config')" 
              class="tab-button"
            >
              <el-icon><Setting /></el-icon>
              <span>配置管理</span>
            </el-button>
          </div>
          
          <el-divider />
          
          <div class="statistics">
            <h3>数据统计</h3>
            <p>总记录数: {{ functionStore.functionList.length }}</p>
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
        <el-tabs v-model="activeTab" @tab-change="handleTabChange">
          <el-tab-pane name="list">
            <template #label>
              <span class="tab-label">
                <el-icon><Document /></el-icon>
                <span>功能列表</span>
              </span>
            </template>
            <FunctionList ref="listRef" />
          </el-tab-pane>
          <el-tab-pane name="table">
            <template #label>
              <span class="tab-label">
                <el-icon><Grid /></el-icon>
                <span>全景图</span>
              </span>
            </template>
            <FunctionTable ref="tableRef" />
          </el-tab-pane>
          <el-tab-pane name="analysis">
            <template #label>
              <span class="tab-label">
                <el-icon><DataAnalysis /></el-icon>
                <span>人员需求分析</span>
              </span>
            </template>
            <FunctionAnalysis ref="analysisRef" :active="activeTab === 'analysis'" />
          </el-tab-pane>
          <el-tab-pane name="data">
            <template #label>
              <span class="tab-label">
                <el-icon><FolderOpened /></el-icon>
                <span>数据管理</span>
              </span>
            </template>
            <DataManagement ref="dataRef" />
          </el-tab-pane>
          <el-tab-pane name="config">
            <template #label>
              <span class="tab-label">
                <el-icon><Setting /></el-icon>
                <span>配置管理</span>
              </span>
            </template>
            <ConfigManagement ref="configRef" />
          </el-tab-pane>
        </el-tabs>
      </el-main>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Refresh, Grid, ArrowLeft, ArrowRight, DataAnalysis, User, SwitchButton, FolderOpened, Setting, Document } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useAuthStore } from '../stores/authStore';
import { useRouter } from 'vue-router';
import FunctionList from '../components/FunctionList.vue';
import FunctionTable from '../components/FunctionTable.vue';
import FunctionAnalysis from '../components/FunctionAnalysis.vue';
import ConfigManagement from '../components/ConfigManagement.vue';
import DataManagement from '../components/DataManagement.vue';

const functionStore = useFunctionStore();
const configStore = useConfigStore();
const tabStore = useTabStore();
const authStore = useAuthStore();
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
const listRef = ref<InstanceType<typeof FunctionList>>();
const tableRef = ref<InstanceType<typeof FunctionTable>>();
const analysisRef = ref<InstanceType<typeof FunctionAnalysis>>();
const configRef = ref<InstanceType<typeof ConfigManagement>>();
const dataRef = ref<InstanceType<typeof DataManagement>>();
const sidebarCollapsed = ref(false); // 侧边栏是否收缩

// 切换侧边栏
const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value;
};

// 标签页切换处理
const handleTabChange = (tabName: string) => {
  try {
    (tabStore as any).setActiveTab(tabName);
    // 图表初始化由 watch props.active 处理，这里不需要重复触发
  } catch (error) {
    console.error('Tab切换错误:', error);
  }
};

// 刷新当前标签页（重新渲染视图）
const handleRefresh = async (tabName: string) => {
  if (tabName === 'list' && listRef.value) {
    // 触发功能列表重新渲染
    if (listRef.value.refresh) {
      listRef.value.refresh();
    }
    ElMessage.success('功能列表已刷新');
  } else if (tabName === 'table' && tableRef.value) {
    // 触发表格视图重新渲染
    if (tableRef.value.refresh) {
      tableRef.value.refresh();
    }
    ElMessage.success('全景图已刷新');
  } else if (tabName === 'analysis' && analysisRef.value) {
    // 触发分析页面重新渲染
    if (analysisRef.value.refresh) {
      analysisRef.value.refresh();
    }
    ElMessage.success('分析数据已刷新');
  } else if (tabName === 'data' && dataRef.value) {
    // 触发数据管理刷新
    if (dataRef.value.refresh) {
      dataRef.value.refresh();
    }
    ElMessage.success('数据管理页面已刷新');
  } else if (tabName === 'config' && configRef.value) {
    // 触发配置管理重新加载
    if (configRef.value.loadConfig) {
      configRef.value.loadConfig();
    }
    ElMessage.success('配置管理已刷新');
  }
};


// TODO: 后续功能 - 从后端加载数据
// 加载数据（从后端）
// const loadData = async () => {
//   try {
//     const res = await dataApi.getJsonData();
//     if (res.data.code === 200 && res.data.data && res.data.data.length > 0) {
//       (functionStore as any).setFunctionList(res.data.data);
//     }
//   } catch (error) {
//     console.error('加载数据失败', error);
//   }
// };

// 首次加载时拉取配置和数据
onMounted(() => {
  // 整页刷新时，强制更新配置（清除旧缓存）
  // 每次页面加载时都强制更新一次配置，确保配置是最新的
  (configStore as any).forceReloadConfig();
  
  // 恢复上次的标签页
  activeTab.value = tabStore.activeTab;
  
  // TODO: 后续功能 - 从后端加载数据
  // 如果 store 中没有数据（localStorage 也为空），才从后端加载
  // 否则使用 localStorage 中缓存的数据
  // if (functionStore.functionList.length === 0) {
  //   loadData();
  // }
});



// 退出登录
const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      type: 'warning',
    });
    (authStore as any).logout();
    ElMessage.success('已退出登录');
    router.push('/login');
  } catch {
    // 用户取消
  }
};

</script>

<style scoped>
.function-view {
  height: 100vh;
  width: 100%;
  margin: 0;
  padding: 0;
}

.function-view :deep(.el-container) {
  height: 100vh;
  width: 100%;
  display: flex;
}

.function-view :deep(.el-aside) {
  flex-shrink: 0;
}

.function-view :deep(.el-main) {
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

.function-view :deep(.el-main) {
  padding: 0;
  height: 100vh;
  overflow: hidden;
  flex: 1;
  min-width: 0;
  width: 0; /* 确保 flex 子元素可以收缩 */
}

.function-view :deep(.el-tabs) {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
}

.function-view :deep(.el-tabs__header) {
  margin: 0;
  padding: 0 !important;
  left: 0 !important;
}

.function-view :deep(.el-tabs__nav-wrap) {
  padding-left: 0;
}

.function-view :deep(.el-tabs__content) {
  padding: 0 !important;
  flex: 1;
  overflow: hidden;
  width: 100%;
}

.function-view :deep(.el-tab-pane) {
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

</style>

