<template>
  <PhoenixPage title="全景图" pfd-primary-id="table" :attributes-expanded="attributesExpanded" :attributes-width="260" config-key="panorama-view"
    @update:attributes-expanded="attributesExpanded = $event">
    <template #titleActions>
      <el-select v-model="rowGroupBy" placeholder="行分类方式" size="small" style="width: 150px; margin-right: 10px;"
        @change="handleRowGroupChange">
        <el-option label="行-按自定义分组" value="clientGroup" :disabled="colGroupBy === 'clientGroup'" />
        <el-option label="行-按目标年份" value="targetYear" :disabled="colGroupBy === 'targetYear'" />
        <el-option label="行-按对标软件" value="competitor" :disabled="colGroupBy === 'competitor'" />
        <el-option label="行-按标签" value="tag" :disabled="colGroupBy === 'tag'" />
        <el-option label="行-按开发分组" value="developGroup" :disabled="colGroupBy === 'developGroup'" />
        <el-option label="行-按人月" value="personMonths" :disabled="colGroupBy === 'personMonths'" />
      </el-select>
      <el-select v-model="colGroupBy" placeholder="列分类方式" size="small" style="width: 150px; margin-right: 10px;"
        @change="handleColGroupChange">
        <el-option label="列-按对标软件" value="competitor" :disabled="rowGroupBy === 'competitor'" />
        <el-option label="列-按目标年份" value="targetYear" :disabled="rowGroupBy === 'targetYear'" />
        <el-option label="列-按自定义分组" value="clientGroup" :disabled="rowGroupBy === 'clientGroup'" />
        <el-option label="列-按标签" value="tag" :disabled="rowGroupBy === 'tag'" />
        <el-option label="列-按开发分组" value="developGroup" :disabled="rowGroupBy === 'developGroup'" />
        <el-option label="列-按人月" value="personMonths" :disabled="rowGroupBy === 'personMonths'" />
      </el-select>
      <span class="config-label">全景图宽度(px)</span>
      <el-input-number v-model="panoramaWidth" :min="800" :max="5000" :step="100" size="small"
        style="width: 150px; margin-right: 10px;" />

      <el-button link type="primary" @click="handleScreenshot" :loading="screenshotLoading">
        <el-icon>
          <Camera />
        </el-icon>
        截图
      </el-button>
      <RefreshButton @click="handleRefresh" :loading="loading" permission="function.view" />

    </template>

    <template #main>
      <el-card class="table-card" :style="{ maxWidth: panoramaWidth + 'px', margin: '0 auto' }">
        <!-- 表格容器 -->
        <div class="table-wrapper" v-loading="loading">
          <div v-if="rows.length === 0 || columns.length === 0" class="empty-tip">
            <el-empty>
              <template #description>
                <div>
                  <p v-if="functionStore.activeFunctionList.length === 0" style="margin-bottom: 8px;">
                    <strong>暂无数据</strong>
                  </p>
                  <p v-else style="margin-bottom: 8px;">
                    <strong>筛选后无数据</strong>
                  </p>
                  <p v-if="functionStore.activeFunctionList.length === 0" style="color: #909399; font-size: 12px;">
                    请先导入Excel文件或从数据库加载数据
                  </p>
                  <p v-else style="color: #909399; font-size: 12px;">
                    当前筛选条件下没有匹配的数据，请尝试：
                    <br />• 调整年份可见性设置
                    <br />• 取消"只显示有外包的条目"选项
                    <br />• 更换行/列分类方式
                  </p>
                </div>
              </template>
            </el-empty>
          </div>
          <table v-else class="group-table" :style="{ tableLayout: 'fixed' }">
            <colgroup>
              <col style="width: 36px;" />
              <col v-for="col in columns" :key="col" :style="{ width: `calc((100% - 36px) / ${columns.length})` }" />
            </colgroup>
            <!-- 屋顶标题行 -->
            <thead class="roof-header">
              <tr>
                <th :colspan="columns.length + 1">
                  <div class="roof-cell-content">
                    <div class="roof-title">{{ panoramaTitle }}</div>
                    <div class="roof-subtitle">{{ panoramaSubtitle }}</div>
                  </div>
                </th>
              </tr>
            </thead>
            <!-- 分类标签行 -->
            <thead class="category-header">
              <tr>
                <th class="category-cell first-column-header sticky-header sticky-corner vertical-text">
                  分类
                </th>
                <th v-for="col in columns" :key="col" class="category-cell col-header">
                  <div>{{ getColumnLabel(col) }}</div>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row">
                <td class="first-column-cell">
                  <div class="first-column-content">{{ getRowLabel(row) }}</div>
                </td>
                <td v-for="col in columns" :key="`${row}-${col}`" class="cell"
                  :class="{ 'drag-over': dragOverCell === `${row}-${col}` }"
                  @dragover.prevent="handleDragOver(row, col)" @dragleave="handleDragLeave"
                  @drop="handleDrop(row, col)">
                  <div class="cell-content">
                    <div v-for="(item, index) in getCellData(row, col)"
                      :key="`${row}-${col}-${index}-${item.id ?? item.function ?? 'item'}`" class="function-tag" :style="{
                        backgroundColor: getYearColor(item.targetYear),
                        color: getContrastColor(getYearColor(item.targetYear))
                      }" :draggable="hasPermission('function.update')" @dragstart="handleDragStart(item, $event)"
                      @dragend="handleDragEnd" @dblclick="hasPermission('function.update') && handleTagClick(item)">
                      <span v-if="getTagIconForItem(item.tag)" class="tag-icon">{{ getTagIconForItem(item.tag) }}</span>
                      <span class="tag-text">{{ item.function }}</span>
                      <span v-if="!showOnlyOutsource && hasOutsourceCost(item)" class="outsource-icon"
                        title="有外包费用">¥</span>
                      <span v-if="showOnlyOutsource && hasOutsourceCost(item)" class="outsource-cost">
                        ¥{{ formatOutsourceCost(item.outsourceCost, false) }}万
                      </span>
                      <span v-if="showPersonMonths && item.personMonths != null" class="person-months">
                        ({{ formatPersonMonths(item.personMonths) }}月)
                      </span>
                    </div>
                    <span v-if="getCellData(row, col).length === 0" class="empty-cell" style="grid-column: 1 / -1;">
                      -
                    </span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 图例说明 -->
        <div v-if="showLegend" class="legend">
          <div class="legend-section">
            <span class="legend-title">年份颜色对应关系：</span>
            <div class="legend-items">
              <div v-for="(config, index) in yearColorConfig" :key="`year-${config.year}-${index}`" class="legend-item">
                <el-checkbox v-model="visibleYears[getYearKey(config.year)]" @change="handleYearVisibilityChange"
                  style="margin-right: 8px;" />
                <el-tag :style="{
                  backgroundColor: config.color,
                  color: getContrastColor(config.color),
                  border: 'none'
                }">
                  {{ config.label }}
                </el-tag>
              </div>
            </div>
          </div>
          <div class="legend-section">
            <span class="legend-title">标签图标说明：</span>
            <div class="legend-items">
              <div v-for="tagIcon in (configStore.config.tagIcons || [])" :key="tagIcon.tag" class="legend-item">
                <span class="tag-icon">{{ tagIcon.icon }}</span>
                <span>{{ tagIcon.tag }}</span>
              </div>
              <div v-if="!configStore.config.tagIcons || configStore.config.tagIcons.length === 0" class="legend-item">
                <span style="color: #909399; font-size: 12px;">暂无标签图标配置</span>
              </div>
            </div>
          </div>
          <div class="legend-section">
            <span class="legend-title">其他标识说明：</span>
            <div class="legend-items">
              <div class="legend-item">
                <span class="outsource-icon"
                  style="color: #fff; background-color: #409eff; padding: 2px 4px; border-radius: 2px;">¥</span>
                <span>有外包费用</span>
              </div>
            </div>
          </div>
        </div>
      </el-card>
    </template>

    <template #attributes>
      <div class="attributes-panel">
        <h3>分组设置</h3>
        <div class="setting-item">
          <span class="setting-label">行分类：</span>
          <el-tag size="small">{{ getGroupLabel(rowGroupBy) }}</el-tag>
        </div>
        <div class="setting-item">
          <span class="setting-label">列分类：</span>
          <el-tag size="small">{{ getGroupLabel(colGroupBy) }}</el-tag>
        </div>

        <el-divider />

        <h3>显示设置</h3>
        <div class="setting-item">
          <el-checkbox v-model="showPersonMonths">
            显示人月
          </el-checkbox>
        </div>
        <div class="setting-item">
          <el-checkbox v-model="showOnlyOutsource">
            只显示有外包的条目
          </el-checkbox>
        </div>
        <div class="setting-item" v-if="rowGroupBy === 'personMonths' || colGroupBy === 'personMonths'">
          <el-checkbox v-model="showAllPersonMonths">
            显示全部人月
          </el-checkbox>
        </div>
        <div class="setting-item">
          <el-checkbox v-model="showLegend">
            显示图例
          </el-checkbox>
        </div>

        <el-divider />

        <h3>数据统计</h3>
        <div class="stat-item">
          <span class="stat-label">总记录数：</span>
          <span class="stat-value">{{ functionStore.activeFunctionList.length }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">行数：</span>
          <span class="stat-value">{{ rows.length }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">列数：</span>
          <span class="stat-value">{{ columns.length }}</span>
        </div>
      </div>
      <!-- 修改状态（放在最后面） -->
      <h3>修改状态</h3>
      <div v-if="(modificationStore as any).hasUnsavedChanges" class="modification-status">
        <el-alert type="warning" :closable="false" show-icon>
          <template #title>
            <div style="display: flex; flex-direction: column; gap: 8px;">
              <span>有 {{ (modificationStore as any).modificationCount }} 条未保存的修改</span>
              <div style="display: flex; gap: 8px;">
                <el-button v-if="hasPermission('function.update')" type="primary" size="small"
                  @click="handleSaveAllChanges" :disabled="loading" style="flex: 1;">
                  保存所有修改
                </el-button>
                <el-button v-if="hasPermission('function.update')" type="danger" size="small"
                  @click="handleRevertAllChanges" :disabled="loading" style="flex: 1;">
                  撤销修改
                </el-button>
              </div>
            </div>
          </template>
        </el-alert>
        <div class="modified-items-list" style="margin-top: 10px;">
          <div v-for="[id, updateData] in (modificationStore as any).modifiedItemsArray" :key="id"
            class="modified-item">
            <el-tag size="small" type="warning" style="margin-right: 8px;">
              ID: {{ id }}
              <span v-if="getFunctionName(id)" style="margin-left: 4px;">{{ getFunctionName(id) }}</span>
            </el-tag>
            <span class="modified-fields">
              <span v-for="change in getFieldChanges(id, updateData)" :key="change.key" class="field-change">
                {{ change.label }}:
                <span style="text-decoration: line-through; color: #909399; margin-right: 4px;">{{ change.oldValue
                  }}</span>
                <span style="margin: 0 4px;">→</span>
                <span style="color: #67c23a; font-weight: bold;">{{ change.newValue }}</span>
              </span>
            </span>
          </div>
        </div>
      </div>
      <div v-else class="no-modifications">
        <span style="color: #909399; font-size: 12px;">暂无修改</span>
      </div>

      <el-divider />
    </template>
  </PhoenixPage>

  <!-- 编辑对话框 - 简单便捷界面 -->
  <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px" :close-on-click-modal="false">
    <el-form :model="formData" label-width="100px" label-position="left">
      <el-form-item label="功能名称" required>
        <el-input v-model="formData.function" placeholder="请输入功能名称" />
      </el-form-item>
      <el-form-item label="对标软件">
        <el-select v-model="formData.competitor" filterable allow-create placeholder="请选择或输入" style="width: 100%;">
          <el-option v-for="item in configOptions.competitors" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="目标年份">
        <el-input-number v-model="formData.targetYear" :min="2000" :max="2100" style="width: 100%;" />
      </el-form-item>
      <el-form-item label="自定义分组">
        <el-select v-model="formData.clientGroup" filterable allow-create placeholder="请选择或输入" style="width: 100%;">
          <el-option v-for="item in configOptions.clientGroups" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="标签">
        <el-select v-model="formData.tag" filterable allow-create clearable placeholder="请选择或输入" style="width: 100%;">
          <el-option v-for="item in configOptions.tags" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="开发分组">
        <el-select v-model="formData.developGroup" filterable allow-create placeholder="请选择或输入" style="width: 100%;">
          <el-option v-for="item in configOptions.developGroups" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="阶段">
        <el-select v-model="formData.phase" filterable allow-create placeholder="请选择或输入" style="width: 100%;">
          <el-option v-for="item in configOptions.phases" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="人月数">
        <el-input-number v-model="formData.personMonths" :min="0" :precision="1" placeholder="人月数"
          style="width: 100%;" />
      </el-form-item>
      <el-form-item label="外包费用（万元）">
        <el-input-number v-model="formDataOutsourceCostWan" :min="0" :precision="1" placeholder="外包费用（万元）"
          style="width: 100%;" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button v-if="hasPermission('function.update')" type="primary" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>

  <!-- 批量评估对话框 -->
  <el-dialog v-model="batchEvaluationDialogVisible" title="批量评估" width="700px" :close-on-click-modal="false">
    <el-alert type="info" :closable="false" style="margin-bottom: 15px;">
      <template #default>
        <div>检测到有 <strong>{{ evaluationModifications.length }}</strong> 条记录修改了人月或费用，需要填写评估理由。</div>
      </template>
    </el-alert>

    <el-form :model="batchEvaluationForm" label-width="120px">
      <el-form-item label="评估理由" required>
        <el-input v-model="batchEvaluationForm.reason" type="textarea" :rows="4" placeholder="请输入评估理由（将应用到所有修改的记录）"
          maxlength="500" show-word-limit />
      </el-form-item>
      <el-form-item>
        <el-checkbox v-model="batchEvaluationForm.autoAdopt">
          自动采纳这些评估记录（采纳后会自动归档）
        </el-checkbox>
      </el-form-item>
    </el-form>

    <el-divider />

    <div>
      <h4 style="margin-bottom: 10px;">修改记录预览：</h4>
      <el-table :data="evaluationModifications" border size="small">
        <el-table-column prop="functionName" label="功能名称" min-width="150" show-overflow-tooltip />
        <el-table-column label="人月数" width="120">
          <template #default="{ row }">
            <span v-if="row.personMonthsChange">
              <span style="text-decoration: line-through; color: #909399;">{{ row.oldPersonMonths ?? '-' }}</span>
              <span style="margin: 0 4px;">→</span>
              <span style="color: #67c23a; font-weight: bold;">{{ row.newPersonMonths ?? '-' }}</span>
            </span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="外包费用（万元）" width="150">
          <template #default="{ row }">
            <span v-if="row.outsourceCostChange">
              <span style="text-decoration: line-through; color: #909399;">{{ row.oldOutsourceCost ?
                (row.oldOutsourceCost / 10000).toFixed(2) : '-' }}</span>
              <span style="margin: 0 4px;">→</span>
              <span style="color: #67c23a; font-weight: bold;">{{ row.newOutsourceCost ? (row.newOutsourceCost /
                10000).toFixed(2) : '-' }}</span>
            </span>
            <span v-else>-</span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <template #footer>
      <el-button @click="batchEvaluationDialogVisible = false">取消</el-button>
      <el-button v-if="hasPermission('evaluation.create')" type="primary" @click="handleBatchEvaluation"
        :loading="loading" :disabled="loading || !batchEvaluationForm.reason?.trim()">
        确定并继续保存
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { Camera } from '@element-plus/icons-vue';
import PhoenixPage from '../components/PhoenixPage.vue';
import RefreshButton from '../components/RefreshButton.vue';
import { usePanoramaView } from './PanoramaView';

// 使用提取的业务逻辑
const {
  attributesExpanded,
  loading,
  showLegend,
  showPersonMonths,
  showOnlyOutsource,
  showAllPersonMonths,
  panoramaWidth,
  screenshotLoading,
  visibleYears,
  rowGroupBy,
  colGroupBy,
  dragOverCell,
  dialogVisible,
  dialogTitle,
  formData,
  batchEvaluationDialogVisible,
  evaluationModifications,
  batchEvaluationForm,
  panoramaTitle,
  panoramaSubtitle,
  rows,
  columns,
  configOptions,
  yearColorConfig,
  formDataOutsourceCostWan,
  functionStore,
  configStore,
  modificationStore,
  handleYearVisibilityChange,
  getTagIconForItem,
  getCellData,
  getRowLabel,
  getColumnLabel,
  getGroupLabel,
  handleRowGroupChange,
  handleColGroupChange,
  hasOutsourceCost,
  formatOutsourceCost,
  formatPersonMonths,
  handleRefresh,
  handleScreenshot,
  handleDragStart,
  handleDragOver,
  handleDragLeave,
  handleDragEnd,
  handleDrop,
  handleTagClick,
  handleSubmit,
  handleSaveAllChanges,
  handleRevertAllChanges,
  handleBatchEvaluation,
  getFieldChanges,
  getFunctionName,
  getYearColor,
  getContrastColor,
  getYearKey,
  hasPermission,
} = usePanoramaView();
</script>
<style scoped>
@import './PanoramaView.css';
</style>
