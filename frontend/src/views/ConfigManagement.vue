<template>
  <PhoenixPage 
    title="配置管理" 
    :attributes-expanded="attributesExpanded"
    :attributes-width="420"
    config-key="config-management"
    @update:attributes-expanded="attributesExpanded = $event"
  >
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
      <div class="config-grid">
        <el-row :gutter="20" class="config-row">
          <!-- 公司信息 -->
          <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
            <el-card class="config-card">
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
          </el-col>

          <!-- 全景图配置 -->
          <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
            <el-card class="config-card">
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
          </el-col>

          <!-- 自定义分组 -->
          <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
            <el-card class="config-card">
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
          </el-col>

          <!-- 对标软件 -->
          <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
            <el-card class="config-card">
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
          </el-col>

          <!-- 标签 -->
          <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
            <el-card class="config-card">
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
          </el-col>

          <!-- 开发分组 -->
          <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
            <el-card class="config-card">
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
          </el-col>

          <!-- 阶段 -->
          <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
            <el-card class="config-card">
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
          </el-col>

          <!-- 标签图标 -->
          <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
            <el-card class="config-card">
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
          </el-col>

          <!-- 年份颜色 -->
          <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
            <el-card class="config-card">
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
          </el-col>

          <!-- 列显示配置 -->
          <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
            <el-card class="config-card">
              <template #header>
                <div class="card-header">
                  <span>列显示配置</span>
                  <el-button type="primary" size="small" @click="handleResetColumnConfig">
                    重置为默认
                  </el-button>
                </div>
              </template>
              <div class="column-config-editor">
                <el-alert
                  type="info"
                  :closable="false"
                  show-icon
                  style="margin-bottom: 15px;"
                >
                  <template #title>
                    <span style="font-size: 12px;">提示：功能名称列固定在第一列，不可移动。其他列可在功能列表页面通过拖拽列标题调整顺序。</span>
                  </template>
                </el-alert>
                <el-table :data="localConfig.functionListColumns || []" border max-height="500">
                  <el-table-column type="index" label="序号" width="60" />
                  <el-table-column prop="label" label="列名" width="150" />
                  <el-table-column prop="prop" label="字段名" width="150" />
                  <el-table-column label="宽度" width="200">
                    <template #default="{ row }">
                      <el-input-number v-model="row.width" :min="50" :max="500" :step="10" style="width: 100%;" />
                    </template>
                  </el-table-column>
                  <el-table-column label="显示" width="80" align="center">
                    <template #default="{ row }">
                      <el-checkbox 
                        v-model="row.visible" 
                        :disabled="row.prop === 'function'"
                        @change="handleColumnConfigChange"
                      />
                    </template>
                  </el-table-column>
                  <el-table-column label="固定" width="100">
                    <template #default="{ row }">
                      <el-select v-model="row.fixed" clearable style="width: 100%;" @change="handleColumnConfigChange">
                        <el-option label="左侧" value="left" />
                        <el-option label="右侧" value="right" />
                      </el-select>
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="100">
                    <template #default="{ $index }">
                      <el-button 
                        link 
                        type="danger" 
                        @click="handleDeleteColumnConfig($index)"
                        :disabled="$index === 0 && localConfig.functionListColumns?.[0]?.prop === 'function'"
                      >
                        删除
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>
    </template>

    <!-- 右侧属性面板 -->
    <template #attributes>
      <div class="config-attributes">
        <h4 class="attributes-title">操作</h4>
        <div class="action-buttons">
          <el-button type="primary" @click="handleSync" class="action-button" :loading="syncing" size="default">
            <el-icon><Refresh /></el-icon>
            <span>拉取配置</span>
          </el-button>

          <el-button 
            type="success" 
            @click="handleSave" 
            class="action-button" 
            :loading="saving" 
            :disabled="!hasChanges"
            size="default">
            <el-icon><Document /></el-icon>
            <span>保存配置</span>
          </el-button>

          <el-button type="info" @click="handleBackup" class="action-button" size="default">
            <el-icon><Download /></el-icon>
            <span>备份</span>
          </el-button>

          <el-button type="primary" @click="handleImportJson" class="action-button" size="default">
            <el-icon><Upload /></el-icon>
            <span>导入 JSON</span>
          </el-button>

          <el-button 
            v-if="canImportData"
            type="warning" 
            @click="handleRestore" 
            class="action-button" 
            size="default" 
            title="从 config.default.json 恢复为默认配置">
            <el-icon><FolderOpened /></el-icon>
            <span>恢复默认</span>
          </el-button>
        </div>

        <el-divider />

        <h4 class="attributes-title">配置状态</h4>
        <div class="config-status">
          <p v-if="hasChanges" style="color: #E6A23C;">⚠️ 有未保存的更改</p>
          <p v-else style="color: #67C23A;">✅ 配置已同步</p>
        </div>

        <!-- 显示修改的配置项 -->
        <div v-if="hasChanges && databaseConfig" class="config-changes" style="margin-top: 15px;">
          <h5 style="font-size: 13px; margin-bottom: 10px; color: #606266;">修改项：</h5>
          <div class="changes-list">
            <div v-for="change in getConfigChanges()" :key="change.key" class="change-item">
              <div class="change-label">{{ change.label }}：</div>
              <div class="change-values">
                <span class="old-value">{{ change.oldValue }}</span>
                <span class="arrow">→</span>
                <span class="new-value">{{ change.newValue }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </PhoenixPage>

  <!-- 文件上传隐藏input -->
  <input ref="fileInput" type="file" accept=".json" style="display: none" @change="handleFileChange" />
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { ElMessageBox } from 'element-plus';
import { message } from '../utils/message';
import { Refresh, Document, Download, FolderOpened, Plus, Upload } from '@element-plus/icons-vue';
import { dataApi } from '../api/data';
import { authApi } from '../api/auth';
import { useConfigStore, type ColumnConfig } from '../stores/configStore';
import { DEFAULT_FUNCTION_LIST_COLUMNS } from '../config/columnConfig';
import { YEAR_OPTIONS, DEFAULT_YEAR_COLORS } from '../config/defaultConfig';
import PhoenixPage from '../components/PhoenixPage.vue';

const attributesExpanded = ref(true);
const syncing = ref(false);
const saving = ref(false);
const fileInput = ref<HTMLInputElement>();

// 是否允许导入数据（用于控制恢复按钮显示）
const canImportData = ref(false);

// 本地配置数据（从数据库加载，初始为空）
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

// 数据库配置数据（用于比较）
const databaseConfig = ref<any>(null);

// 年份选项（使用公共配置）
const yearOptions = YEAR_OPTIONS;

// 计算属性：检查是否有修改
const hasChanges = computed(() => {
  // 如果 databaseConfig 为 null，检查 localConfig 是否有非默认值
  if (!databaseConfig.value) {
    // 检查是否有任何非空或非默认的配置
    const hasNonDefaultValue = 
      localConfig.company.name !== '' ||
      localConfig.company.author !== '' ||
      localConfig.company.owner !== '' ||
      localConfig.panorama.title !== '' ||
      localConfig.panorama.subtitle !== '' ||
      localConfig.clientGroups.length > 0 ||
      localConfig.competitors.length > 0 ||
      localConfig.tags.length > 0 ||
      localConfig.developGroups.length > 0 ||
      localConfig.phases.length > 0 ||
      localConfig.tagIcons.length > 0 ||
      localConfig.yearColors.length > 0 ||
      (localConfig.functionListColumns && localConfig.functionListColumns.length > 0);
    return hasNonDefaultValue;
  }
  return JSON.stringify(localConfig) !== JSON.stringify(databaseConfig.value);
});

// 刷新配置
const handleRefresh = async () => {
  // 刷新时总是从数据库拉取最新配置，以获取真实的数据库状态
  await syncFromDatabase();
  message.success('配置已刷新');
};

// 从数据库同步配置
const syncFromDatabase = async () => {
  try {
    const res = await dataApi.getConfig();
    if (res.data.code === 200) {
      const config = res.data.data;
      // 先保存数据库的状态到 databaseConfig（深拷贝）
      databaseConfig.value = JSON.parse(JSON.stringify(config));
      
      // 检查是否与当前 localConfig 一致
      const currentLocalConfig = JSON.parse(JSON.stringify(localConfig));
      const isConsistent = JSON.stringify(currentLocalConfig) === JSON.stringify(config);
      
      if (!isConsistent) {
        // 不一致，用数据库配置覆盖 localConfig
        Object.assign(localConfig, config);
        // 确保列配置存在
        ensureColumnConfig();
        // 更新 databaseConfig 为覆盖后的 localConfig（深拷贝），重置修改状态
        databaseConfig.value = JSON.parse(JSON.stringify(localConfig));
        message.success('拉取配置成功，已用数据库配置覆盖本地配置');
      } else {
        // 一致，只更新 databaseConfig，不修改 localConfig
        // 确保列配置存在（以防万一）
        ensureColumnConfig();
        message.success('拉取配置成功，配置已同步');
      }
      
      // 同时更新 Pinia store
      const configStore = useConfigStore();
      configStore.setConfig(config);
    }
  } catch (error) {
    console.error('拉取配置失败:', error);
    message.error('拉取配置失败');
  }
};

// 拉取配置（从数据库拉取）
const handleSync = async () => {
  // 检查是否有未保存的更改
  if (hasChanges.value) {
    try {
      await ElMessageBox.confirm(
        '有未保存的更改，是否用数据库配置覆盖？此操作不可恢复！',
        '确认拉取',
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
    await syncFromDatabase();
  } finally {
    syncing.value = false;
  }
};

// 保存配置（到数据库）
const handleSave = async () => {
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
      // 更新 localConfig（确保包含所有字段）
      Object.assign(localConfig, configToSave);
      // 确保列配置存在
      ensureColumnConfig();
      // 更新 databaseConfig 为当前配置（深拷贝），重置修改状态
      databaseConfig.value = JSON.parse(JSON.stringify(localConfig));
      // 同时更新 Pinia store
      configStore.setConfig(configToSave as any);
      message.success('保存成功');
    } else {
      message.error(res.data.message || '保存失败');
    }
  } catch (error: any) {
    console.error('保存失败:', error);
    message.error(error.response?.data?.message || '保存失败');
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
    message.success('备份成功');
  } catch (error) {
    console.error('备份失败:', error);
    message.error('备份失败');
  }
};

// 导入 JSON 配置文件
const handleImportJson = () => {
  fileInput.value?.click();
};

// 处理文件选择
const handleFileChange = async (e: Event) => {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  // 验证文件类型
  if (!file.name.toLowerCase().endsWith('.json')) {
    message.error('只支持 .json 格式的文件');
    target.value = '';
    return;
  }

  try {
    // 读取文件内容
    const fileContent = await file.text();
    let jsonData: any;
    
    try {
      jsonData = JSON.parse(fileContent);
    } catch (parseError) {
      message.error('JSON 文件格式错误，无法解析');
      target.value = '';
      return;
    }

    // 验证配置数据结构
    if (!jsonData || typeof jsonData !== 'object') {
      message.error('配置文件格式不正确');
      target.value = '';
      return;
    }

    // 确认导入操作
    try {
      await ElMessageBox.confirm(
        '确定要导入此配置文件吗？此操作将覆盖当前所有配置，不可恢复！',
        '确认导入',
        {
          type: 'warning',
          confirmButtonText: '确认导入',
          cancelButtonText: '取消',
        }
      );
    } catch {
      target.value = '';
      return;
    }

    // 将导入的配置数据加载到 localConfig
    // 确保所有必需的字段都存在
    const importedConfig = {
      company: jsonData.company || { name: '', author: '', owner: '' },
      panorama: jsonData.panorama || { title: '', subtitle: '', width: 1400, contrastThreshold: 0.4 },
      clientGroups: jsonData.clientGroups || [],
      competitors: jsonData.competitors || [],
      tags: jsonData.tags || [],
      developGroups: jsonData.developGroups || [],
      phases: jsonData.phases || [],
      tagIcons: jsonData.tagIcons || [],
      yearColors: jsonData.yearColors || [],
      functionListColumns: jsonData.functionListColumns || undefined,
    };

    Object.assign(localConfig, importedConfig);

    // 确保列配置存在
    ensureColumnConfig();

    // 检查是否有修改（与数据库状态比较）
    // 如果 databaseConfig 为 null，说明数据库可能没有数据，应该显示为需要保存
    let hasModifications = false;
    if (!databaseConfig.value) {
      // 数据库没有数据，检查导入的配置是否有非默认值
      hasModifications = 
        importedConfig.company.name !== '' ||
        importedConfig.company.author !== '' ||
        importedConfig.company.owner !== '' ||
        importedConfig.panorama.title !== '' ||
        importedConfig.panorama.subtitle !== '' ||
        importedConfig.clientGroups.length > 0 ||
        importedConfig.competitors.length > 0 ||
        importedConfig.tags.length > 0 ||
        importedConfig.developGroups.length > 0 ||
        importedConfig.phases.length > 0 ||
        importedConfig.tagIcons.length > 0 ||
        importedConfig.yearColors.length > 0 ||
        (importedConfig.functionListColumns && importedConfig.functionListColumns.length > 0);
    } else {
      // 数据库有数据，比较导入的配置与数据库配置
      hasModifications = JSON.stringify(localConfig) !== JSON.stringify(databaseConfig.value);
    }
    
    if (hasModifications) {
      message.success('配置文件导入成功，检测到有修改，可以点击"保存配置"按钮保存到数据库');
    } else {
      message.info('配置文件导入成功，但数据与数据库一致，无需保存');
    }
  } catch (error: any) {
    console.error('导入失败:', error);
    message.error(error.message || '导入失败');
  }

  target.value = '';
};

// 恢复为默认配置（从 config.default.json）
const handleRestore = async () => {
  try {
    // 检查是否有未保存的更改
    if (hasChanges.value) {
      try {
        await ElMessageBox.confirm(
          '有未保存的更改，是否用默认配置覆盖？此操作不可恢复！',
          '确认恢复',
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

    // 确认恢复操作
    try {
      await ElMessageBox.confirm(
        '确定要从 config.default.json 恢复为默认配置吗？此操作将覆盖当前所有配置，不可恢复！',
        '确认恢复为默认配置',
        {
          type: 'warning',
          confirmButtonText: '确认恢复',
          cancelButtonText: '取消',
        }
      );
    } catch {
      return;
    }

    // 从后端获取默认配置并重置
    const res = await dataApi.resetConfig();
    if (res.data.code === 200) {
      // 重新加载配置
      await syncFromDatabase();
      message.success('已恢复为默认配置（从 config.default.json）');
    } else {
      const errorMsg = res.data.message || '恢复失败';
      // 检查是否是权限问题
      if (errorMsg.includes('不存在') || errorMsg.includes('权限')) {
        message.error({
          message: '恢复失败：' + errorMsg + '。请确认您有管理员权限访问配置文件。',
          duration: 5000,
        });
      } else {
        message.error(errorMsg);
      }
    }
  } catch (error: any) {
    console.error('恢复失败:', error);
    const errorMsg = error.response?.data?.message || error.message || '恢复失败';
    // 检查是否是权限问题
    if (errorMsg.includes('不存在') || errorMsg.includes('权限')) {
      message.error({
        message: '恢复失败：' + errorMsg + '。请确认您有管理员权限访问配置文件。',
        duration: 5000,
      });
    } else {
      message.error(errorMsg);
    }
  }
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
      message.success('删除成功');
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
  // 使用默认年份颜色配置中的第一个非 'before'/'after' 年份作为默认值
  const defaultYear = DEFAULT_YEAR_COLORS.find(c => typeof c.year === 'number');
  localConfig.yearColors.push({ 
    year: defaultYear?.year || 2025, 
    label: defaultYear?.label || '', 
    color: defaultYear?.color || '#409EFF' 
  });
};

// 重置列配置为默认值
const handleResetColumnConfig = () => {
  try {
    ElMessageBox.confirm('确定要重置列配置为默认值吗？', '确认重置', {
      type: 'warning',
    }).then(() => {
      // 使用公共的默认列配置（移除 sortable 属性，因为配置管理页面不需要）
      const defaultColumns = DEFAULT_FUNCTION_LIST_COLUMNS.map(({ sortable, ...col }) => col);
      localConfig.functionListColumns = defaultColumns;
      message.success('重置成功');
    });
  } catch {
    // 用户取消
  }
};

// 删除列配置
const handleDeleteColumnConfig = (index: number) => {
  if (!localConfig.functionListColumns) return;
  
  const col = localConfig.functionListColumns[index];
  // 不允许删除功能名称列
  if (col && col.prop === 'function') {
    message.warning('功能名称列不能删除');
    return;
  }
  
  try {
    ElMessageBox.confirm('确定要删除此列配置吗？', '确认删除', {
      type: 'warning',
    }).then(() => {
      localConfig.functionListColumns?.splice(index, 1);
      message.success('删除成功');
    });
  } catch {
    // 用户取消
  }
};

// 列配置变化处理
const handleColumnConfigChange = () => {
  // 列配置变化时，hasChanges 会自动更新（通过 computed）
};

// 加载配置
const loadConfig = async () => {
  try {
    const configStore = useConfigStore();
    
    // 先尝试从 Pinia store 加载（优先）
    if (configStore.loaded && configStore.config.clientGroups.length > 0) {
      Object.assign(localConfig, configStore.config);
      // 确保列配置存在，如果不存在则初始化
      ensureColumnConfig();
      // 设置 databaseConfig 为当前配置（深拷贝），用于比较修改状态
      if (!databaseConfig.value) {
        databaseConfig.value = JSON.parse(JSON.stringify(localConfig));
      }
      return;
    }
    
    // 如果 Pinia 没有，尝试从 localStorage 加载
    const savedConfig = localStorage.getItem('config-management');
    if (savedConfig) {
      const parsed = JSON.parse(savedConfig);
      Object.assign(localConfig, parsed);
      // 确保列配置存在，如果不存在则初始化
      ensureColumnConfig();
      // 同时更新 Pinia store
      (configStore as any).setConfig(parsed);
      // 设置 databaseConfig 为当前配置（深拷贝），用于比较修改状态
      if (!databaseConfig.value) {
        databaseConfig.value = JSON.parse(JSON.stringify(localConfig));
      }
      return;
    }

    // 如果都没有，从后端加载
    await syncFromDatabase();
    // 确保列配置存在
    ensureColumnConfig();
  } catch (error) {
    console.error('加载配置失败:', error);
    message.error('加载配置失败');
  }
};

// 确保列配置包含所有字段（包括新添加的outsourceCost等）
const ensureColumnConfig = () => {
  // 使用公共的默认列配置（移除 sortable 属性，因为配置管理页面不需要）
  const defaultColumns = DEFAULT_FUNCTION_LIST_COLUMNS.map(({ sortable, ...col }) => col);
  
  if (!localConfig.functionListColumns || localConfig.functionListColumns.length === 0) {
    localConfig.functionListColumns = [...defaultColumns];
    return;
  }
  
  // 检查是否有缺失的字段，自动添加
  const existingProps = new Set(localConfig.functionListColumns.map((col: any) => col.prop));
  const allPossibleProps = [
    'function', 'id', 'competitor', 'competitorMore', 'targetYear', 
    'personMonths', 'outsourceCost', 'clientGroup', 'tag', 
    'developGroup', 'phase', 'fatherFunction', 'fatherFunctionId'
  ];
  
  // 添加缺失的字段
  allPossibleProps.forEach(prop => {
    if (!existingProps.has(prop)) {
      const defaultCol = defaultColumns.find(col => col.prop === prop);
      if (defaultCol) {
        // 插入到合适的位置（outsourceCost 在人月后面）
        if (prop === 'outsourceCost') {
          const personMonthsIndex = localConfig.functionListColumns.findIndex((col: any) => col.prop === 'personMonths');
          if (personMonthsIndex >= 0) {
            localConfig.functionListColumns.splice(personMonthsIndex + 1, 0, defaultCol);
          } else {
            localConfig.functionListColumns.push(defaultCol);
          }
        } else {
          localConfig.functionListColumns.push(defaultCol);
        }
      }
    }
  });
};

// 暴露方法供父组件调用
defineExpose({
  loadConfig,
});

// 初始化
// 检查是否允许导入数据
const checkCanImportData = async () => {
  try {
    const res = await authApi.canImportData();
    if (res.data.code === 200 && res.data.data) {
      canImportData.value = res.data.data.canImport || false;
    }
  } catch (error) {
    // 静默处理，默认不允许导入
    canImportData.value = false;
    if (import.meta.env.DEV) {
      console.warn('检查导入权限失败:', error);
    }
  }
};

// 获取配置修改项列表
const getConfigChanges = () => {
  // 如果 databaseConfig 为 null，说明还没有从数据库拉取过配置
  // 此时应该提示用户先拉取配置，或者显示当前配置与默认值的差异
  if (!databaseConfig.value) {
    // 检查 localConfig 是否有非默认值，如果有，提示需要先拉取配置
    const hasNonDefaultValue = 
      localConfig.company.name !== '' ||
      localConfig.company.author !== '' ||
      localConfig.company.owner !== '' ||
      localConfig.panorama.title !== '' ||
      localConfig.panorama.subtitle !== '' ||
      localConfig.clientGroups.length > 0 ||
      localConfig.competitors.length > 0 ||
      localConfig.tags.length > 0 ||
      localConfig.developGroups.length > 0 ||
      localConfig.phases.length > 0 ||
      localConfig.tagIcons.length > 0 ||
      localConfig.yearColors.length > 0 ||
      (localConfig.functionListColumns && localConfig.functionListColumns.length > 0);
    
    if (hasNonDefaultValue) {
      return [{
        key: 'hint',
        label: '提示',
        oldValue: '数据库状态未知',
        newValue: '请先点击"拉取配置"获取数据库状态',
      }];
    }
    return [];
  }
  
  const changes: Array<{
    key: string;
    label: string;
    oldValue: string;
    newValue: string;
  }> = [];

  // 配置项标签映射
  const configLabels: Record<string, string> = {
    company: '公司信息',
    panorama: '全景图配置',
    clientGroups: '自定义分组',
    competitors: '对标软件',
    tags: '标签',
    developGroups: '开发分组',
    phases: '阶段',
    tagIcons: '标签图标',
    yearColors: '年份颜色',
    functionListColumns: '列显示配置',
  };

  // 比较每个配置项
  for (const key of Object.keys(configLabels)) {
    const oldValue = (databaseConfig.value as any)[key];
    const newValue = (localConfig as any)[key];

    // 深度比较
    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      changes.push({
        key,
        label: configLabels[key],
        oldValue: formatConfigValue(key, oldValue),
        newValue: formatConfigValue(key, newValue),
      });
    }
  }

  return changes;
};

// 格式化配置值用于显示
const formatConfigValue = (key: string, value: any): string => {
  if (value === null || value === undefined) {
    return '空';
  }

  // 数组类型
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '空数组';
    }
    // 对于对象数组（如 tagIcons, yearColors），显示数量
    if (value.length > 0 && typeof value[0] === 'object') {
      return `${value.length} 项`;
    }
    // 对于字符串数组，显示前几个
    if (value.length <= 3) {
      return value.join(', ');
    }
    return `${value.slice(0, 3).join(', ')}... (共 ${value.length} 项)`;
  }

  // 对象类型（company, panorama）
  if (typeof value === 'object') {
    const entries = Object.entries(value).filter(([_, v]) => v !== null && v !== undefined && v !== '');
    if (entries.length === 0) {
      return '空对象';
    }
    return entries.map(([k, v]) => `${k}: ${v}`).join(', ');
  }

  return String(value);
};

onMounted(() => {
  loadConfig();
  checkCanImportData();
});
</script>

<style scoped>
.config-grid {
  width: 100%;
}

.config-row {
  margin-bottom: 0 !important;
}

.config-card {
  margin-bottom: 20px;
  height: fit-content;
}

/* 确保每行的最后一个卡片也有底部间距 */
.config-row:last-child .config-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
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
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.action-button {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px 16px;
}

.action-button .el-icon {
  margin-right: 6px;
  font-size: 16px;
}

.action-button span {
  font-size: 14px;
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

.status-label {
  color: #606266;
}

.config-changes {
  padding: 10px;
  background-color: #f5f7fa;
  border-radius: 4px;
  border: 1px solid #e4e7ed;
}

.changes-list {
  max-height: 300px;
  overflow-y: auto;
}

.change-item {
  margin-bottom: 10px;
  padding: 8px;
  background-color: #fff;
  border-radius: 4px;
  border-left: 3px solid #e6a23c;
}

.change-item:last-child {
  margin-bottom: 0;
}

.change-label {
  font-size: 12px;
  font-weight: 500;
  color: #606266;
  margin-bottom: 4px;
}

.change-values {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.old-value {
  color: #909399;
  text-decoration: line-through;
}

.arrow {
  color: #606266;
  font-weight: bold;
}

.new-value {
  color: #67c23a;
  font-weight: 500;
}
</style>
