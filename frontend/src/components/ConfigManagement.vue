<template>
  <ConfigItemEditor 
    title="配置管理" 
    :attributes-expanded="true"
    :attributes-width="240"
    config-key="config-management"
  >
    <template #titleActions>
      <el-button 
        type="default" 
        size="small" 
        @click="handleRefresh"
        title="刷新配置"
      >
        <el-icon><Refresh /></el-icon>
        刷新
      </el-button>
    </template>
    
    <!-- 左侧内容栏：配置编辑 tabs -->
    <template #default>
      <el-tabs v-model="activeTab" class="config-tabs">
        <!-- 公司信息 -->
        <el-tab-pane label="公司信息" name="company">
          <el-card>
            <template #header>
              <span>公司信息</span>
            </template>
            <el-form :model="localConfig.company" label-width="120px">
              <el-form-item label="公司名称">
                <el-input v-model="localConfig.company.name" />
              </el-form-item>
              <el-form-item label="编写人">
                <el-input v-model="localConfig.company.author" />
              </el-form-item>
              <el-form-item label="责任人">
                <el-input v-model="localConfig.company.owner" />
              </el-form-item>
            </el-form>
          </el-card>
        </el-tab-pane>
        
        <!-- 全景图配置 -->
        <el-tab-pane label="全景图配置" name="panorama">
          <el-card>
            <template #header>
              <span>全景图配置</span>
            </template>
            <el-form :model="localConfig.panorama" label-width="120px">
              <el-form-item label="标题">
                <el-input v-model="localConfig.panorama.title" />
              </el-form-item>
              <el-form-item label="副标题">
                <el-input v-model="localConfig.panorama.subtitle" />
              </el-form-item>
              <el-form-item label="宽度(px)">
                <el-input-number v-model="localConfig.panorama.width" :min="800" :max="5000" :step="100" />
              </el-form-item>
            </el-form>
          </el-card>
        </el-tab-pane>
        
        <!-- 自定义分组 -->
        <el-tab-pane label="自定义分组" name="clientGroups">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>自定义分组</span>
                <el-button type="primary" size="small" @click="handleAddItem('clientGroups')">
                  <el-icon><Plus /></el-icon>
                  添加
                </el-button>
              </div>
            </template>
            <el-table :data="localConfig.clientGroups" border>
              <el-table-column type="index" label="序号" width="80" />
              <el-table-column label="分组名称">
                <template #default="{ row, $index }">
                  <el-input v-model="localConfig.clientGroups[$index]" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100">
                <template #default="{ $index }">
                  <el-button link type="danger" @click="handleDeleteItem('clientGroups', $index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-tab-pane>
        
        <!-- 对标软件 -->
        <el-tab-pane label="对标软件" name="competitors">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>对标软件</span>
                <el-button type="primary" size="small" @click="handleAddItem('competitors')">
                  <el-icon><Plus /></el-icon>
                  添加
                </el-button>
              </div>
            </template>
            <el-table :data="localConfig.competitors" border>
              <el-table-column type="index" label="序号" width="80" />
              <el-table-column label="软件名称">
                <template #default="{ row, $index }">
                  <el-input v-model="localConfig.competitors[$index]" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100">
                <template #default="{ $index }">
                  <el-button link type="danger" @click="handleDeleteItem('competitors', $index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-tab-pane>
        
        <!-- 标签 -->
        <el-tab-pane label="标签" name="tags">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>标签</span>
                <el-button type="primary" size="small" @click="handleAddItem('tags')">
                  <el-icon><Plus /></el-icon>
                  添加
                </el-button>
              </div>
            </template>
            <el-table :data="localConfig.tags" border>
              <el-table-column type="index" label="序号" width="80" />
              <el-table-column label="标签名称">
                <template #default="{ row, $index }">
                  <el-input v-model="localConfig.tags[$index]" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100">
                <template #default="{ $index }">
                  <el-button link type="danger" @click="handleDeleteItem('tags', $index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-tab-pane>
        
        <!-- 开发分组 -->
        <el-tab-pane label="开发分组" name="developGroups">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>开发分组</span>
                <el-button type="primary" size="small" @click="handleAddItem('developGroups')">
                  <el-icon><Plus /></el-icon>
                  添加
                </el-button>
              </div>
            </template>
            <el-table :data="localConfig.developGroups" border>
              <el-table-column type="index" label="序号" width="80" />
              <el-table-column label="分组名称">
                <template #default="{ row, $index }">
                  <el-input v-model="localConfig.developGroups[$index]" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100">
                <template #default="{ $index }">
                  <el-button link type="danger" @click="handleDeleteItem('developGroups', $index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-tab-pane>
        
        <!-- 阶段 -->
        <el-tab-pane label="阶段" name="phases">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>阶段</span>
                <el-button type="primary" size="small" @click="handleAddItem('phases')">
                  <el-icon><Plus /></el-icon>
                  添加
                </el-button>
              </div>
            </template>
            <el-table :data="localConfig.phases" border>
              <el-table-column type="index" label="序号" width="80" />
              <el-table-column label="阶段名称">
                <template #default="{ row, $index }">
                  <el-input v-model="localConfig.phases[$index]" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100">
                <template #default="{ $index }">
                  <el-button link type="danger" @click="handleDeleteItem('phases', $index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-tab-pane>
        
        <!-- 标签图标 -->
        <el-tab-pane label="标签图标" name="tagIcons">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>标签图标</span>
                <el-button type="primary" size="small" @click="handleAddTagIcon">
                  <el-icon><Plus /></el-icon>
                  添加
                </el-button>
              </div>
            </template>
            <el-table :data="localConfig.tagIcons" border>
              <el-table-column type="index" label="序号" width="80" />
              <el-table-column label="标签">
                <template #default="{ row, $index }">
                  <el-input v-model="localConfig.tagIcons[$index].tag" />
                </template>
              </el-table-column>
              <el-table-column label="图标">
                <template #default="{ row, $index }">
                  <el-input v-model="localConfig.tagIcons[$index].icon" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100">
                <template #default="{ $index }">
                  <el-button link type="danger" @click="handleDeleteItem('tagIcons', $index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-tab-pane>
        
        <!-- 年份颜色 -->
        <el-tab-pane label="年份颜色" name="yearColors">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>年份颜色</span>
                <el-button type="primary" size="small" @click="handleAddYearColor">
                  <el-icon><Plus /></el-icon>
                  添加
                </el-button>
              </div>
            </template>
            <el-table :data="localConfig.yearColors" border>
              <el-table-column type="index" label="序号" width="80" />
              <el-table-column label="年份">
                <template #default="{ row, $index }">
                  <el-select v-model="localConfig.yearColors[$index].year" style="width: 100%;">
                    <el-option label="2024年及以前" value="before" />
                    <el-option v-for="year in yearOptions" :key="year" :label="`${year}年`" :value="year" />
                    <el-option label="2030年及以后" value="after" />
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column label="标签">
                <template #default="{ row, $index }">
                  <el-input v-model="localConfig.yearColors[$index].label" />
                </template>
              </el-table-column>
              <el-table-column label="颜色">
                <template #default="{ row, $index }">
                  <el-color-picker v-model="localConfig.yearColors[$index].color" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100">
                <template #default="{ $index }">
                  <el-button link type="danger" @click="handleDeleteItem('yearColors', $index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-tab-pane>
      </el-tabs>
    </template>
    
    <!-- 右侧属性栏：操作按钮和配置状态 -->
    <template #attributes>
      <div class="config-attributes">
        <h4 class="attributes-title">操作</h4>
        <div class="action-buttons">
          <el-button 
            type="primary" 
            @click="handleSync" 
            :loading="syncing"
            style="width: 100%; margin-bottom: 10px;"
          >
            <el-icon><Refresh /></el-icon>
            配置同步
          </el-button>
          
          <el-button 
            type="success" 
            @click="handleSaveToFrontend"
            style="width: 100%; margin-bottom: 10px;"
          >
            <el-icon><Document /></el-icon>
            保存到前端
          </el-button>
          
          <el-button 
            type="warning" 
            @click="handleSaveToBackend" 
            :loading="saving"
            style="width: 100%; margin-bottom: 10px;"
          >
            <el-icon><Upload /></el-icon>
            保存到后端
          </el-button>
          
          <el-button 
            type="info" 
            @click="handleBackup"
            style="width: 100%; margin-bottom: 10px;"
          >
            <el-icon><Download /></el-icon>
            备份配置
          </el-button>
          
          <el-button 
            type="info" 
            @click="handleRestore"
            style="width: 100%; margin-bottom: 20px;"
          >
            <el-icon><FolderOpened /></el-icon>
            恢复备份
          </el-button>
        </div>
        
        <el-divider />
        
        <h4 class="attributes-title">配置状态</h4>
        <div class="config-status">
          <div class="status-item">
            <span class="status-label">前端配置:</span>
            <el-tag :type="hasFrontendConfig ? 'success' : 'info'" size="small">
              {{ hasFrontendConfig ? '已保存' : '未保存' }}
            </el-tag>
          </div>
          <div class="status-item">
            <span class="status-label">后端配置:</span>
            <el-tag :type="hasBackendConfig ? 'success' : 'info'" size="small">
              {{ hasBackendConfig ? '已同步' : '未同步' }}
            </el-tag>
          </div>
          <div class="status-item" v-if="hasChanges">
            <el-alert
              type="warning"
              :closable="false"
              show-icon
            >
              <template #title>
                <span style="font-size: 12px;">有未保存的更改</span>
              </template>
            </el-alert>
          </div>
        </div>
      </div>
    </template>
  </ConfigItemEditor>
  
  <!-- 文件上传隐藏input -->
  <input ref="fileInput" type="file" accept=".json" style="display: none" @change="handleFileChange" />
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Refresh, Document, Upload, Download, FolderOpened, Plus } from '@element-plus/icons-vue';
import { dataApi } from '../api/data';
import ConfigItemEditor from './ConfigItemEditor.vue';

const activeTab = ref('company');
const syncing = ref(false);
const saving = ref(false);
const fileInput = ref<HTMLInputElement>();

// 本地配置数据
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
  },
  clientGroups: [] as string[],
  competitors: [] as string[],
  tags: [] as string[],
  developGroups: [] as string[],
  phases: [] as string[],
  tagIcons: [] as Array<{ tag: string; icon: string }>,
  yearColors: [] as Array<{ year: number | 'before' | 'after'; label: string; color: string }>,
});

// 后端配置数据（用于比较）
const backendConfig = ref<any>(null);

// 年份选项
const yearOptions = Array.from({ length: 11 }, (_, i) => 2024 + i);

// 计算属性
const hasFrontendConfig = computed(() => {
  return !!localStorage.getItem('config-management');
});

const hasBackendConfig = computed(() => {
  return backendConfig.value !== null;
});

const hasChanges = computed(() => {
  if (!backendConfig.value) return false;
  return JSON.stringify(localConfig) !== JSON.stringify(backendConfig.value);
});

// 刷新配置
const handleRefresh = async () => {
  await loadConfig();
  ElMessage.success('配置已刷新');
};

// 从后端同步配置
const syncFromBackend = async () => {
  try {
    const res = await dataApi.getConfig();
    if (res.data.code === 200) {
      const config = res.data.data;
      backendConfig.value = JSON.parse(JSON.stringify(config));
      Object.assign(localConfig, config);
      ElMessage.success('配置同步成功');
    }
  } catch (error) {
    console.error('同步配置失败:', error);
    ElMessage.error('同步配置失败');
  }
};

// 配置同步
const handleSync = async () => {
  // 检查是否有未保存的更改
  if (hasChanges.value) {
    try {
      await ElMessageBox.confirm(
        '前端配置与后端不一致，是否用后端配置覆盖？此操作不可恢复！',
        '确认同步',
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
    await syncFromBackend();
  } finally {
    syncing.value = false;
  }
};

// 保存到前端
const handleSaveToFrontend = () => {
  try {
    localStorage.setItem('config-management', JSON.stringify(localConfig));
    ElMessage.success('已保存到前端');
  } catch (error) {
    console.error('保存到前端失败:', error);
    ElMessage.error('保存到前端失败');
  }
};

// 保存到后端
const handleSaveToBackend = async () => {
  // 检查是否有未保存到前端的配置
  if (!hasFrontendConfig.value) {
    try {
      await ElMessageBox.confirm('是否先保存到前端？', '提示', {
        type: 'info',
        confirmButtonText: '先保存到前端',
        cancelButtonText: '直接保存到后端',
      });
      handleSaveToFrontend();
    } catch {
      // 用户选择直接保存到后端
    }
  }
  
  saving.value = true;
  try {
    const res = await dataApi.saveConfig(localConfig);
    if (res.data.code === 200) {
      backendConfig.value = JSON.parse(JSON.stringify(localConfig));
      ElMessage.success('已保存到后端');
    } else {
      ElMessage.error(res.data.message || '保存失败');
    }
  } catch (error: any) {
    console.error('保存到后端失败:', error);
    ElMessage.error(error.response?.data?.message || '保存到后端失败');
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
    ElMessage.success('备份成功');
  } catch (error) {
    console.error('备份失败:', error);
    ElMessage.error('备份失败');
  }
};

// 恢复备份
const handleRestore = () => {
  fileInput.value?.click();
};

// 文件选择处理
const handleFileChange = async (e: Event) => {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  
  try {
    const text = await file.text();
    const config = JSON.parse(text);
    Object.assign(localConfig, config);
    ElMessage.success('恢复备份成功');
    
    // 询问是否保存到后端
    try {
      await ElMessageBox.confirm('是否保存到后端？', '提示', {
        type: 'info',
      });
      await handleSaveToBackend();
    } catch {
      // 用户取消
    }
  } catch (error) {
    console.error('恢复备份失败:', error);
    ElMessage.error('恢复备份失败，请检查文件格式');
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
      ElMessage.success('删除成功');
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
  localConfig.yearColors.push({ year: 2025, label: '', color: '#409EFF' });
};

// 加载配置
const loadConfig = async () => {
  try {
    // 先尝试从 localStorage 加载
    const savedConfig = localStorage.getItem('config-management');
    if (savedConfig) {
      const parsed = JSON.parse(savedConfig);
      Object.assign(localConfig, parsed);
      return;
    }
    
    // 如果没有前端配置，从后端加载
    await syncFromBackend();
  } catch (error) {
    console.error('加载配置失败:', error);
    ElMessage.error('加载配置失败');
  }
};

// 暴露方法供父组件调用
defineExpose({
  loadConfig,
});

// 初始化
onMounted(() => {
  loadConfig();
});
</script>

<style scoped>
.config-tabs {
  height: 100%;
}

.config-tabs :deep(.el-tabs__content) {
  height: calc(100% - 40px);
  overflow-y: auto;
}

.config-tabs :deep(.el-tab-pane) {
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.config-tabs :deep(.el-card) {
  margin-bottom: 20px;
}

.config-attributes {
  padding: 10px 0;
}

.attributes-title {
  margin: 0 0 15px 0;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.action-buttons {
  display: flex;
  flex-direction: column;
}

.config-status {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.status-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
}

.status-label {
  color: #606266;
}
</style>
