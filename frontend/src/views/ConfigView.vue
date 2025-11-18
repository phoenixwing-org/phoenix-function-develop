<template>
  <PhoenixPage 
    title="配置管理" 
    :attributes-expanded="attributesExpanded"
    :attributes-width="320"
    config-key="config-view"
    @update:attributes-expanded="attributesExpanded = $event"
  >
    <!-- 标题栏操作按钮 -->
    <template #titleActions>
      <el-button type="default" size="small" @click="handleRefresh" title="刷新配置">
        <el-icon>
          <Refresh />
        </el-icon>
        刷新
      </el-button>
    </template>

    <!-- 主内容区 -->
    <template #main>
      <div class="config-content">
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
                <el-form-item label="对比度阈值">
                  <el-input-number 
                    v-model="localConfig.panorama.contrastThreshold" 
                    :min="0" 
                    :max="1" 
                    :step="0.1" 
                    :precision="2"
                    placeholder="默认0.4"
                  />
                  <div style="font-size: 12px; color: #909399; margin-top: 5px;">
                    亮度小于此值使用白色文字，否则使用黑色文字（范围：0-1，默认：0.4）
                  </div>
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
                    <el-icon>
                      <Plus />
                    </el-icon>
                    添加
                  </el-button>
                </div>
              </template>
              <el-table :data="localConfig.clientGroups" border>
                <el-table-column type="index" label="序号" width="80" />
                <el-table-column label="分组名称">
                  <template #default="{ $index }">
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
                    <el-icon>
                      <Plus />
                    </el-icon>
                    添加
                  </el-button>
                </div>
              </template>
              <el-table :data="localConfig.competitors" border>
                <el-table-column type="index" label="序号" width="80" />
                <el-table-column label="软件名称">
                  <template #default="{ $index }">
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
                    <el-icon>
                      <Plus />
                    </el-icon>
                    添加
                  </el-button>
                </div>
              </template>
              <el-table :data="localConfig.tags" border>
                <el-table-column type="index" label="序号" width="80" />
                <el-table-column label="标签名称">
                  <template #default="{ $index }">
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
                    <el-icon>
                      <Plus />
                    </el-icon>
                    添加
                  </el-button>
                </div>
              </template>
              <el-table :data="localConfig.developGroups" border>
                <el-table-column type="index" label="序号" width="80" />
                <el-table-column label="分组名称">
                  <template #default="{ $index }">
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
                    <el-icon>
                      <Plus />
                    </el-icon>
                    添加
                  </el-button>
                </div>
              </template>
              <el-table :data="localConfig.phases" border>
                <el-table-column type="index" label="序号" width="80" />
                <el-table-column label="阶段名称">
                  <template #default="{ $index }">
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
                    <el-icon>
                      <Plus />
                    </el-icon>
                    添加
                  </el-button>
                </div>
              </template>
              <el-table :data="localConfig.tagIcons" border>
                <el-table-column type="index" label="序号" width="80" />
                <el-table-column label="标签">
                  <template #default="{ row }">
                    <el-input v-model="row.tag" />
                  </template>
                </el-table-column>
                <el-table-column label="图标">
                  <template #default="{ row }">
                    <el-input v-model="row.icon" />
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
                    <el-icon>
                      <Plus />
                    </el-icon>
                    添加
                  </el-button>
                </div>
              </template>
              <el-table :data="localConfig.yearColors" border>
                <el-table-column type="index" label="序号" width="80" />
                <el-table-column label="年份">
                  <template #default="{ row }">
                    <el-select v-model="row.year" style="width: 100%;">
                      <el-option label="2024年及以前" value="before" />
                      <el-option v-for="year in yearOptions" :key="year" :label="`${year}年`" :value="year" />
                      <el-option label="2030年及以后" value="after" />
                    </el-select>
                  </template>
                </el-table-column>
                <el-table-column label="标签">
                  <template #default="{ row }">
                    <el-input v-model="row.label" />
                  </template>
                </el-table-column>
                <el-table-column label="颜色">
                  <template #default="{ row }">
                    <el-color-picker v-model="row.color" />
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
      </div>
    </template>

    <!-- 右侧属性面板 -->
    <template #attributes>
          <h2>配置管理</h2>
          <el-divider />

          <div class="action-buttons">
            <el-button type="primary" @click="handleSync" class="action-button" :loading="syncing">
              <el-icon>
                <Refresh />
              </el-icon>
              <span>配置同步</span>
            </el-button>

            <el-button type="success" @click="handleSaveToFrontend" class="action-button">
              <el-icon>
                <Document />
              </el-icon>
              <span>保存到前端</span>
            </el-button>

            <el-button type="warning" @click="handleSaveToBackend" class="action-button" :loading="saving">
              <el-icon>
                <Upload />
              </el-icon>
              <span>保存到后端</span>
            </el-button>

            <el-button type="info" @click="handleBackup" class="action-button">
              <el-icon>
                <Download />
              </el-icon>
              <span>备份配置</span>
            </el-button>

            <el-button type="info" @click="handleRestore" class="action-button">
              <el-icon>
                <FolderOpened />
              </el-icon>
              <span>恢复备份</span>
            </el-button>
          </div>

          <el-divider />

          <div class="config-status">
            <h3>配置状态</h3>
            <p>前端配置: {{ hasFrontendConfig ? '已保存' : '未保存' }}</p>
            <p>后端配置: {{ hasBackendConfig ? '已同步' : '未同步' }}</p>
            <p v-if="hasChanges" style="color: #E6A23C;">⚠️ 有未保存的更改</p>
          </div>
    </template>
  </PhoenixPage>

  <!-- 文件上传隐藏input -->
  <input ref="fileInput" type="file" accept=".json" style="display: none" @change="handleFileChange" />
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Refresh, Document, Upload, Download, FolderOpened, Plus } from '@element-plus/icons-vue';
import { dataApi } from '../api/data';
import { useConfigStore } from '../stores/configStore';
import PhoenixPage from '../components/PhoenixPage.vue';

const attributesExpanded = ref(true);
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

// 加载配置
const loadConfig = async () => {
  try {
    const configStore = useConfigStore();
    
    // 先尝试从 Pinia store 加载（优先）
    if (configStore.loaded && configStore.config.clientGroups.length > 0) {
      Object.assign(localConfig, configStore.config);
      return;
    }
    
    // 如果 Pinia 没有，尝试从 localStorage 加载
    const savedConfig = localStorage.getItem('config-management');
    if (savedConfig) {
      const parsed = JSON.parse(savedConfig);
      Object.assign(localConfig, parsed);
      // 同时更新 Pinia store
      configStore.setConfig(parsed);
      return;
    }

    // 如果都没有，从后端加载
    await syncFromBackend();
  } catch (error) {
    console.error('加载配置失败:', error);
    ElMessage.error('加载配置失败');
  }
};

// 从后端同步配置
const syncFromBackend = async () => {
  try {
    const res = await dataApi.getConfig();
    // console.log('📥 [ConfigView] 从后端获取配置响应:', res.data);
    if (res.data.code === 200) {
      const config = res.data.data;
      // console.log('📋 [ConfigView] 后端配置数据:', JSON.stringify(config, null, 2));
      // console.log('🎨 [ConfigView] 年份颜色配置:', config.yearColors);
      // console.log('🏷️ [ConfigView] 标签图标配置:', config.tagIcons);
      backendConfig.value = JSON.parse(JSON.stringify(config));
      Object.assign(localConfig, config);
      // 同时更新 Pinia store
      const configStore = useConfigStore();
      configStore.setConfig(config);
      // console.log('✅ [ConfigView] 配置同步成功');
      ElMessage.success('配置同步成功');
    }
  } catch (error) {
    console.error('❌ [ConfigView] 同步配置失败:', error);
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
    // 确保包含最新的 functionListColumns（从 configStore 获取）
    const configStore = useConfigStore();
    const configToSave = {
      ...localConfig,
      functionListColumns: configStore.config?.functionListColumns || localConfig.functionListColumns,
    };
    
    // 保存到 localStorage
    localStorage.setItem('config-management', JSON.stringify(configToSave));
    // 同时更新 Pinia store
    configStore.setConfig(configToSave as any);
    // 更新 localConfig
    localConfig.functionListColumns = configToSave.functionListColumns;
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
    // 确保包含最新的 functionListColumns（从 configStore 获取）
    const configStore = useConfigStore();
    const configToSave = {
      ...localConfig,
      functionListColumns: configStore.config?.functionListColumns || localConfig.functionListColumns,
    };
    
    const res = await dataApi.saveConfig(configToSave);
    if (res.data.code === 200) {
      backendConfig.value = JSON.parse(JSON.stringify(configToSave));
      // 同时更新 localConfig
      localConfig.functionListColumns = configToSave.functionListColumns;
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

// 初始化
onMounted(() => {
  loadConfig();
});
</script>

<style scoped>
.config-content {
  height: 100%;
  width: 100%;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.action-button {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 0 !important;
}

.action-button :deep(.el-button__inner) {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 100%;
  padding-left: 0 !important;
}

.action-button .el-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

.action-button span {
  flex: 1;
  text-align: left;
}

.config-status {
  margin-top: 20px;
}

.config-status h3 {
  margin: 0 0 10px 0;
  font-size: 14px;
}

.config-status p {
  margin: 5px 0;
  font-size: 12px;
  color: #666;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.config-content :deep(.config-tabs) {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
}

.config-content :deep(.config-tabs .el-tabs__header) {
  margin: 0;
  padding: 0 0 0 36px;
  padding-top: 0;
  flex-shrink: 0;
}

.config-content :deep(.config-tabs .el-tabs__nav-wrap) {
  padding-left: 0;
}

.config-content :deep(.config-tabs .el-tabs__content) {
  flex: 1;
  overflow: hidden;
  padding: 0 36px;
  width: 100%;
}

.config-content :deep(.config-tabs .el-tab-pane) {
  height: 100%;
  overflow-y: auto;
  width: 100%;
  padding: 20px 0;
}

.config-content :deep(.el-card) {
  margin-bottom: 20px;
}
</style>
