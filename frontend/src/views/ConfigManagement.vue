<template>
  <PhoenixPage title="配置管理" pfd-primary-id="config" :attributes-expanded="attributesExpanded" :attributes-width="420"
    config-key="config-management" @update:attributes-expanded="attributesExpanded = $event">
    <template #titleActions>
      <RefreshButton @click="handleRefresh" permission="config.view" text="刷新配置" />
    </template>

    <!-- 主内容区 -->
    <template #main>
      <div class="config-grid">
        <div class="config-row">
          <!-- 公司信息 -->
          <div class="config-col">
            <el-card class="config-card">
              <template #header>
                <span>公司信息</span>
              </template>
              <el-form :model="localConfig.company" label-width="120px">
                <el-form-item label="公司名称">
                  <el-input v-model="localConfig.company.name" :disabled="!hasPermission('config.update')" />
                </el-form-item>
                <el-form-item label="编写人">
                  <el-input v-model="localConfig.company.author" :disabled="!hasPermission('config.update')" />
                </el-form-item>
                <el-form-item label="责任人">
                  <el-input v-model="localConfig.company.owner" :disabled="!hasPermission('config.update')" />
                </el-form-item>
              </el-form>
            </el-card>
          </div>

          <!-- 全景图配置 -->
          <div class="config-col">
            <el-card class="config-card">
              <template #header>
                <span>全景图配置</span>
              </template>
              <el-form :model="localConfig.panorama" label-width="120px">
                <el-form-item label="标题">
                  <el-input v-model="localConfig.panorama.title" :disabled="!hasPermission('config.update')" />
                </el-form-item>
                <el-form-item label="副标题">
                  <el-input v-model="localConfig.panorama.subtitle" :disabled="!hasPermission('config.update')" />
                </el-form-item>
                <el-form-item label="宽度(px)">
                  <el-input-number v-model="localConfig.panorama.width" :min="800" :max="5000" :step="100"
                    :disabled="!hasPermission('config.update')" />
                </el-form-item>
                <el-form-item label="对比度阈值">
                  <el-input-number v-model="localConfig.panorama.contrastThreshold" :min="0" :max="1" :step="0.1"
                    :precision="2" placeholder="默认0.4" :disabled="!hasPermission('config.update')" />
                  <div style="font-size: 12px; color: #909399; margin-top: 5px;">
                    亮度小于此值使用白色文字，否则使用黑色文字（范围：0-1，默认：0.4）
                  </div>
                </el-form-item>
              </el-form>
            </el-card>
          </div>

          <!-- 标签图标 -->
          <div class="config-col">
            <el-card class="config-card">
              <template #header>
                <div class="card-header">
                  <span>标签图标</span>
                  <el-button v-if="hasPermission('config.update')" type="primary" size="small"
                    @click="handleAddTagIcon">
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
                    <el-input v-model="row.tag" :disabled="!hasPermission('config.update')" />
                  </template>
                </el-table-column>
                <el-table-column label="图标">
                  <template #default="{ row }">
                    <el-input v-model="row.icon" :disabled="!hasPermission('config.update')" />
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100">
                  <template #default="{ $index }">
                    <el-button v-if="hasPermission('config.update')" link type="danger"
                      @click="handleDeleteItem('tagIcons', $index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </div>

          <!-- 标签 -->
          <div class="config-col">
            <el-card class="config-card">
              <template #header>
                <div class="card-header">
                  <span>标签</span>
                  <el-button v-if="hasPermission('config.update')" type="primary" size="small"
                    @click="handleAddItem('tags')">
                    <el-icon>
                      <Plus />
                    </el-icon>
                    添加
                  </el-button>
                </div>
              </template>
              <el-table :data="localConfig.tags" border>
                <el-table-column type="index" label="序号" width="80" />
                <el-table-column label="标签名">
                  <template #default="{ $index }">
                    <el-input v-model="localConfig.tags[$index]" :disabled="!hasPermission('config.update')" />
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100">
                  <template #default="{ $index }">
                    <el-button v-if="hasPermission('config.update')" link type="danger"
                      @click="handleDeleteItem('tags', $index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </div>

          <!-- 对标软件 -->
          <div class="config-col">
            <el-card class="config-card">
              <template #header>
                <div class="card-header">
                  <span>对标软件</span>
                  <el-button v-if="hasPermission('config.update')" type="primary" size="small"
                    @click="handleAddItem('competitors')">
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
                    <el-input v-model="localConfig.competitors[$index]" :disabled="!hasPermission('config.update')" />
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100">
                  <template #default="{ $index }">
                    <el-button v-if="hasPermission('config.update')" link type="danger"
                      @click="handleDeleteItem('competitors', $index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </div>

          <!-- 自定义分组 -->
          <div class="config-col">
            <el-card class="config-card">
              <template #header>
                <div class="card-header">
                  <span>自定义分组</span>
                  <el-button v-if="hasPermission('config.update')" type="primary" size="small"
                    @click="handleAddItem('clientGroups')">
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
                    <el-input v-model="localConfig.clientGroups[$index]" :disabled="!hasPermission('config.update')" />
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100">
                  <template #default="{ $index }">
                    <el-button v-if="hasPermission('config.update')" link type="danger"
                      @click="handleDeleteItem('clientGroups', $index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </div>

          <!-- 开发分组 -->
          <div class="config-col">
            <el-card class="config-card">
              <template #header>
                <div class="card-header">
                  <span>开发分组</span>
                  <el-button v-if="hasPermission('config.update')" type="primary" size="small"
                    @click="handleAddItem('developGroups')">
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
                    <el-input v-model="localConfig.developGroups[$index]" :disabled="!hasPermission('config.update')" />
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100">
                  <template #default="{ $index }">
                    <el-button v-if="hasPermission('config.update')" link type="danger"
                      @click="handleDeleteItem('developGroups', $index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </div>

          <!-- 阶段 -->
          <div class="config-col">
            <el-card class="config-card">
              <template #header>
                <div class="card-header">
                  <span>阶段</span>
                  <el-button v-if="hasPermission('config.update')" type="primary" size="small"
                    @click="handleAddItem('phases')">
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
                    <el-input v-model="localConfig.phases[$index]" :disabled="!hasPermission('config.update')" />
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100">
                  <template #default="{ $index }">
                    <el-button v-if="hasPermission('config.update')" link type="danger"
                      @click="handleDeleteItem('phases', $index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </div>


          <!-- 年份颜色 -->
          <div class="config-col">
            <el-card class="config-card">
              <template #header>
                <div class="card-header">
                  <span>年份颜色</span>
                  <el-button v-if="hasPermission('config.update')" type="primary" size="small"
                    @click="handleAddYearColor">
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
                    <el-select v-model="row.year" style="width: 100%;" :disabled="!hasPermission('config.update')">
                      <el-option label="2024年及以前" value="before" />
                      <el-option v-for="year in yearOptions" :key="year" :label="`${year}年`" :value="year" />
                      <el-option label="2030年及以后" value="after" />
                    </el-select>
                  </template>
                </el-table-column>
                <el-table-column label="标签">
                  <template #default="{ row }">
                    <el-input v-model="row.label" :disabled="!hasPermission('config.update')" />
                  </template>
                </el-table-column>
                <el-table-column label="颜色">
                  <template #default="{ row }">
                    <el-color-picker v-model="row.color" :disabled="!hasPermission('config.update')" />
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100">
                  <template #default="{ $index }">
                    <el-button v-if="hasPermission('config.update')" link type="danger"
                      @click="handleDeleteItem('yearColors', $index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </div>

          <!-- 列显示配置 -->
          <div class="config-col config-col-full">
            <el-card class="config-card">
              <template #header>
                <div class="card-header">
                  <span>列显示配置</span>
                  <el-button v-if="hasPermission('config.update')" type="primary" size="small"
                    @click="handleResetColumnConfig">
                    重置为默认
                  </el-button>
                </div>
              </template>
              <div class="column-config-editor">
                <el-alert type="info" :closable="false" show-icon style="margin-bottom: 15px;">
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
                      <el-input-number v-model="row.width" :min="50" :max="500" :step="10" style="width: 100%;"
                        :disabled="!hasPermission('config.update')" />
                    </template>
                  </el-table-column>
                  <el-table-column label="显示" width="80" align="center">
                    <template #default="{ row }">
                      <el-checkbox v-model="row.visible"
                        :disabled="row.prop === 'function' || !hasPermission('config.update')"
                        @change="handleColumnConfigChange" />
                    </template>
                  </el-table-column>
                  <el-table-column label="固定" width="100">
                    <template #default="{ row }">
                      <el-select v-model="row.fixed" clearable style="width: 100%;" @change="handleColumnConfigChange"
                        :disabled="!hasPermission('config.update')">
                        <el-option label="左侧" value="left" />
                        <el-option label="右侧" value="right" />
                      </el-select>
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="100">
                    <template #default="{ $index }">
                      <el-button v-if="hasPermission('config.update')" link type="danger"
                        @click="handleDeleteColumnConfig($index)"
                        :disabled="$index === 0 && localConfig.functionListColumns?.[0]?.prop === 'function'">
                        删除
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </el-card>
          </div>
        </div>
      </div>
    </template>

    <!-- 右侧属性面板 -->
    <template #attributes>
      <div class="config-attributes">
        <h4 class="attributes-title">操作</h4>
        <div class="action-buttons">
          <el-button v-if="hasPermission('config.view')" type="primary" @click="handleSync" class="action-button"
            :loading="syncing" size="default">
            <el-icon>
              <Refresh />
            </el-icon>
            <span>拉取配置</span>
          </el-button>

          <el-button v-if="hasPermission('config.update')" type="success" @click="handleSave" class="action-button" :loading="saving"
            :disabled="!hasChanges" size="default">
            <el-icon>
              <Document />
            </el-icon>
            <span>保存配置</span>
          </el-button>

          <el-button v-if="hasPermission('config.view')" type="info" @click="handleBackup" class="action-button"
            size="default">
            <el-icon>
              <Download />
            </el-icon>
            <span>备份</span>
          </el-button>

          <el-button v-if="hasPermission('config.update')" type="primary" @click="handleImportJson" class="action-button"
            size="default">
            <el-icon>
              <Upload />
            </el-icon>
            <span>导入 JSON</span>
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
import { Plus, Refresh, Document, Download, Upload } from '@element-plus/icons-vue';
import PhoenixPage from '../components/PhoenixPage.vue';
import RefreshButton from '../components/RefreshButton.vue';
import { useConfigManagement } from './ConfigManagement';

// 使用提取的业务逻辑
const {
  attributesExpanded,
  syncing,
  saving,
  fileInput,
  localConfig,
  databaseConfig,
  hasChanges,
  yearOptions,
  handleRefresh,
  handleSync,
  handleSave,
  handleBackup,
  handleImportJson,
  handleFileChange,
  handleAddItem,
  handleDeleteItem,
  handleAddTagIcon,
  handleAddYearColor,
  handleResetColumnConfig,
  handleDeleteColumnConfig,
  handleColumnConfigChange,
  getConfigChanges,
  hasPermission,
} = useConfigManagement();
</script>
<style scoped>
@import './ConfigManagement.css';
</style>
