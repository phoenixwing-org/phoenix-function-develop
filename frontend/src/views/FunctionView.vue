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
      
      <!-- 右侧主内容区 -->
      <el-main>
        <el-tabs v-model="activeTab" @tab-change="handleTabChange">
          <el-tab-pane name="list">
            <template #label>
              <span class="tab-label">
                <el-icon><Document /></el-icon>
                <span>功能列表</span>
                <el-icon 
                  class="refresh-icon" 
                  @click.stop="handleRefresh('list')"
                  title="刷新"
                >
                  <Refresh />
                </el-icon>
              </span>
            </template>
            <FunctionList ref="listRef" />
          </el-tab-pane>
          <el-tab-pane name="table">
            <template #label>
              <span class="tab-label">
                <el-icon><Grid /></el-icon>
                <span>全景图</span>
                <el-icon 
                  class="refresh-icon" 
                  @click.stop="handleRefresh('table')"
                  title="刷新"
                >
                  <Refresh />
                </el-icon>
              </span>
            </template>
            <FunctionTable ref="tableRef" />
          </el-tab-pane>
          <el-tab-pane name="analysis">
            <template #label>
              <span class="tab-label">
                <el-icon><DataAnalysis /></el-icon>
                <span>人员需求分析</span>
                <el-icon 
                  class="refresh-icon" 
                  @click.stop="handleRefresh('analysis')"
                  title="刷新"
                >
                  <Refresh />
                </el-icon>
              </span>
            </template>
            <FunctionAnalysis ref="analysisRef" :active="activeTab === 'analysis'" />
          </el-tab-pane>
          <el-tab-pane name="data">
            <template #label>
              <span class="tab-label">
                <el-icon><FolderOpened /></el-icon>
                <span>数据管理</span>
                <el-icon 
                  class="refresh-icon" 
                  @click.stop="handleRefresh('data')"
                  title="刷新"
                >
                  <Refresh />
                </el-icon>
              </span>
            </template>
            <div class="data-management">
              <el-row :gutter="20">
                <!-- 左侧：操作按钮 -->
                <el-col :span="8">
                  <el-card>
                    <template #header>
                      <div class="card-header">
                        <span>数据操作</span>
                      </div>
                    </template>
                    
                    <div class="data-actions">
                      <el-button type="primary" @click="handleImport" size="large" class="data-action-button">
                        <el-icon><Upload /></el-icon>
                        <span>导入Excel</span>
                      </el-button>
                      
                      <el-button type="success" @click="handleSave" size="large" class="data-action-button">
                        <el-icon><Document /></el-icon>
                        <span>保存数据</span>
                      </el-button>
                      
                      <el-button type="info" @click="handleLoadFromBackend" size="large" class="data-action-button">
                        <el-icon><Download /></el-icon>
                        <span>从后台恢复</span>
                      </el-button>
                      
                      <el-button type="warning" @click="handleExport" size="large" class="data-action-button">
                        <el-icon><Download /></el-icon>
                        <span>导出Excel</span>
                      </el-button>
                      
                      <el-button type="danger" @click="handleClear" size="large" class="data-action-button">
                        <el-icon><Delete /></el-icon>
                        <span>清空数据</span>
                      </el-button>
                    </div>
                  </el-card>
                </el-col>
                
                <!-- 右侧：数据信息 -->
                <el-col :span="16">
                  <el-card>
                    <template #header>
                      <div class="card-header">
                        <span>数据信息</span>
                      </div>
                    </template>
                    
                    <div class="data-info">
                      <el-descriptions :column="1" border>
                        <el-descriptions-item label="总记录数">
                          {{ functionStore.functionList.length }}
                        </el-descriptions-item>
                        <el-descriptions-item label="最后更新时间">
                          {{ lastUpdateTime }}
                        </el-descriptions-item>
                      </el-descriptions>
                    </div>
                  </el-card>
                </el-col>
              </el-row>
            </div>
          </el-tab-pane>
          <el-tab-pane name="config">
            <template #label>
              <span class="tab-label">
                <el-icon><Setting /></el-icon>
                <span>配置管理</span>
                <el-icon 
                  class="refresh-icon" 
                  @click.stop="handleRefresh('config')"
                  title="刷新"
                >
                  <Refresh />
                </el-icon>
              </span>
            </template>
            <ConfigManagement ref="configRef" />
          </el-tab-pane>
        </el-tabs>
      </el-main>
    </el-container>
    
    <!-- 文件上传隐藏input -->
    <input ref="fileInput" type="file" accept=".xlsx,.xls" style="display: none" @change="handleFileChange" />
    
    <!-- 从后台恢复对话框 -->
    <el-dialog v-model="loadFileDialogVisible" title="从后台恢复数据" width="600px">
      <el-table :data="savedFiles" style="width: 100%">
        <el-table-column prop="name" label="文件名" />
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 'json' ? 'success' : 'primary'">
              {{ row.type === 'json' ? 'JSON' : 'Excel' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="date" label="日期" width="180">
          <template #default="{ row }">
            {{ formatDate(row.date) }}
          </template>
        </el-table-column>
        <el-table-column prop="size" label="大小" width="100">
          <template #default="{ row }">
            {{ formatFileSize(row.size) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleSelectFileToLoad(row.name)">加载</el-button>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="loadFileDialogVisible = false">取消</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Upload, Document, Delete, Refresh, Grid, ArrowLeft, ArrowRight, Download, DataAnalysis, User, SwitchButton, FolderOpened, Setting } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useAuthStore } from '../stores/authStore';
import { useRouter } from 'vue-router';
import { dataApi } from '../api/data';
import FunctionList from '../components/FunctionList.vue';
import FunctionTable from '../components/FunctionTable.vue';
import FunctionAnalysis from '../components/FunctionAnalysis.vue';
import ConfigManagement from '../components/ConfigManagement.vue';

const functionStore = useFunctionStore();
const configStore = useConfigStore();
const tabStore = useTabStore();
const authStore = useAuthStore();
const router = useRouter();

// 系统标题（使用公司名）
const systemTitle = computed(() => {
  const companyName = configStore.config.company?.name || '';
  return companyName ? `${companyName} 软件开发评估` : '';
});

const activeTab = ref(tabStore.activeTab); // 从store恢复上次的标签页
const fileInput = ref<HTMLInputElement>();
const listRef = ref<InstanceType<typeof FunctionList>>();
const tableRef = ref<InstanceType<typeof FunctionTable>>();
const analysisRef = ref<InstanceType<typeof FunctionAnalysis>>();
const configRef = ref<InstanceType<typeof ConfigManagement>>();
const sidebarCollapsed = ref(false); // 侧边栏是否收缩
const loadFileDialogVisible = ref(false); // 从后台恢复对话框
const savedFiles = ref<Array<{ name: string; type: 'json' | 'xlsx'; date: string; size: number }>>([]);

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
  } else if (tabName === 'data') {
    // 数据管理页面刷新（只更新数据信息，不弹出对话框）
    updateLastUpdateTime();
    ElMessage.success('数据管理页面已刷新');
  } else if (tabName === 'config' && configRef.value) {
    // 触发配置管理重新加载
    if (configRef.value.loadConfig) {
      configRef.value.loadConfig();
    }
    ElMessage.success('配置管理已刷新');
  }
};

// 最后更新时间
const lastUpdateTime = ref<string>('暂无数据');

// 更新最后更新时间
const updateLastUpdateTime = () => {
  if (functionStore.functionList.length === 0) {
    lastUpdateTime.value = '暂无数据';
  } else {
    const now = new Date();
    lastUpdateTime.value = now.toLocaleString('zh-CN');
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
  // 初始化最后更新时间
  updateLastUpdateTime();
  // TODO: 后续功能 - 从后端加载数据
  // 如果 store 中没有数据（localStorage 也为空），才从后端加载
  // 否则使用 localStorage 中缓存的数据
  // if (functionStore.functionList.length === 0) {
  //   loadData();
  // }
});

const handleImport = () => {
  fileInput.value?.click();
};

const handleFileChange = async (e: Event) => {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  
  try {
    const res = await dataApi.importExcel(file);
    if (res.data.code === 200) {
      (functionStore as any).setFunctionList(res.data.data);
      updateLastUpdateTime();
      ElMessage.success('导入成功');
    }
  } catch (error) {
    ElMessage.error('导入失败');
    console.error(error);
  }
  
  target.value = '';
};

const handleSave = async () => {
  try {
    // 只保存 JSON，使用压缩格式
    const res = await dataApi.saveData(functionStore.functionList, 'json');
    if (res.data.code === 200) {
      updateLastUpdateTime();
      ElMessage.success('保存成功');
    } else {
      ElMessage.error(res.data.message || '保存失败');
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '保存失败';
    ElMessage.error(errorMessage);
    console.error('保存数据失败:', error);
  }
};

const handleClear = async () => {
  // 检查是否有数据
  const hasData = functionStore.functionList.length > 0;
  
  try {
    const message = hasData 
      ? `⚠️ 警告：当前有 ${functionStore.functionList.length} 条数据，清空后将无法找回！\n\n请先点击"保存数据"按钮保存当前数据，否则所有数据将永久丢失。\n\n确定要继续清空吗？`
      : '当前没有数据，确定要清空吗？';
    
    await ElMessageBox.confirm(message, '清空数据确认', {
      type: 'warning',
      confirmButtonText: hasData ? '我已保存，继续清空' : '确定',
      cancelButtonText: '取消',
      dangerouslyUseHTMLString: false,
      distinguishCancelAndClose: true,
    });
    
    (functionStore as any).clearAll();
    updateLastUpdateTime();
    ElMessage.success('数据已清空');
  } catch {
    // 用户取消
  }
};

// 跳转到配置管理（已改为 tab 切换，保留此函数以防其他地方调用）
const handleGoToConfig = () => {
  activeTab.value = 'config';
  handleTabChange('config');
};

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

// 从后台恢复数据
const handleLoadFromBackend = async () => {
  try {
    const res = await dataApi.getSavedFiles();
    if (res.data.code === 200) {
      savedFiles.value = res.data.data;
      loadFileDialogVisible.value = true;
    } else {
      ElMessage.error('获取保存文件列表失败');
    }
  } catch (error) {
    ElMessage.error('获取保存文件列表失败');
    console.error(error);
  }
};

// 选择文件加载
const handleSelectFileToLoad = async (filename: string) => {
  // 检查是否有当前数据
  const hasCurrentData = functionStore.functionList.length > 0;
  
  try {
    // 如果有当前数据，先提示用户
    if (hasCurrentData) {
      const message = `⚠️ 警告：当前有 ${functionStore.functionList.length} 条数据，恢复数据后当前数据将被覆盖且无法找回！\n\n请先点击"保存数据"按钮保存当前数据，否则所有未保存的数据将永久丢失。\n\n确定要从 ${filename} 恢复数据吗？`;
      
      await ElMessageBox.confirm(message, '恢复数据确认', {
        type: 'warning',
        confirmButtonText: '我已保存，继续恢复',
        cancelButtonText: '取消',
        distinguishCancelAndClose: true,
      });
    }
    
    // 加载数据
    const res = await dataApi.loadSavedFile(filename);
    if (res.data.code === 200) {
      (functionStore as any).setFunctionList(res.data.data);
      updateLastUpdateTime();
      ElMessage.success(`数据已从 ${filename} 恢复`);
      loadFileDialogVisible.value = false;
    } else {
      ElMessage.error('恢复数据失败');
    }
  } catch (error: any) {
    // 如果是用户取消，不显示错误
    if (error === 'cancel' || error === 'close') {
      return;
    }
    ElMessage.error('恢复数据失败');
    console.error(error);
  }
};

// 格式化文件大小
const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) {
    return bytes + ' B';
  } else if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(2) + ' KB';
  } else {
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
};

// 格式化日期（从文件名提取的日期字符串）
const formatDate = (dateStr: string): string => {
  if (!dateStr || dateStr.length < 14) {
    return dateStr || '未知';
  }
  // 格式：YYYYMMDDHHmmss -> YYYY-MM-DD HH:mm:ss
  const year = dateStr.substring(0, 4);
  const month = dateStr.substring(4, 6);
  const day = dateStr.substring(6, 8);
  const hour = dateStr.substring(8, 10);
  const minute = dateStr.substring(10, 12);
  const second = dateStr.substring(12, 14);
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
};

// 导出Excel
const handleExport = async () => {
  if (functionStore.functionList.length === 0) {
    ElMessage.warning('没有数据可导出');
    return;
  }
  
  try {
    const res = await dataApi.exportExcel(functionStore.functionList);
    
    // 创建下载链接
    const blob = new Blob([res.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    // 从响应头获取文件名，如果没有则使用默认名称（包含日期时分）
    const contentDisposition = res.headers['content-disposition'];
    let filename = '功能列表.xlsx';
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (filenameMatch && filenameMatch[1]) {
        filename = decodeURIComponent(filenameMatch[1].replace(/['"]/g, ''));
      }
    } else {
      // 如果响应头没有文件名，生成一个带日期时分的文件名
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      filename = `功能列表_${year}${month}${day}_${hours}${minutes}.xlsx`;
    }
    
    link.href = url;
    link.download = filename;
    link.click();
    
    // 清理
    window.URL.revokeObjectURL(url);
    ElMessage.success('导出成功');
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '导出失败';
    ElMessage.error(errorMessage);
    console.error('导出Excel失败:', error);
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
}

.function-view :deep(.el-tabs) {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
}

.function-view :deep(.el-tabs__header) {
  margin: 0;
  padding: 0 0 0 36px;
  padding-top: 0;
}

.function-view :deep(.el-tabs__nav-wrap) {
  padding-left: 0;
}

.function-view :deep(.el-tabs__content) {
  flex: 1;
  overflow: hidden;
  padding: 0 36px;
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

.data-management {
  padding: 20px;
  height: 100%;
  overflow-y: auto;
}

.data-actions {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.data-action-button {
  width: 100%;
  padding: 0 !important;
}

.data-action-button :deep(.el-button__inner) {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-start !important;
  width: 100% !important;
  padding: 12px 20px !important;
  padding-left: 0 !important;
}

.data-action-button .el-icon {
  margin-right: 8px;
  flex-shrink: 0;
  margin-left: 0 !important;
}

.data-action-button span {
  flex: 1;
  text-align: left;
  margin-left: 0 !important;
}

.data-info {
  padding: 10px 0;
}

.card-header {
  font-weight: 500;
  font-size: 16px;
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

