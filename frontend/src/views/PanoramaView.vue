<template>
  <PhoenixPage title="全景图" :attributes-expanded="attributesExpanded" :attributes-width="260" config-key="panorama-view"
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
      <el-button link type="primary" @click="handleRefresh" :loading="loading">
        <el-icon>
          <Refresh />
        </el-icon>
        刷新数据
      </el-button>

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
                      }" draggable="true" @dragstart="handleDragStart(item, $event)" @dragend="handleDragEnd"
                      @dblclick="handleTagClick(item)">
                      <span v-if="getTagIcon(item.tag)" class="tag-icon">{{ getTagIcon(item.tag) }}</span>
                      <span class="tag-text">{{ item.function }}</span>
                      <span v-if="!showOnlyOutsource && hasOutsourceCost(item)" class="outsource-icon"
                        title="有外包费用">¥</span>
                      <span v-if="showOnlyOutsource && hasOutsourceCost(item)" class="outsource-cost">
                        ¥{{ formatOutsourceCost(item.outsourceCost) }}万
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
        <!-- 修改状态（放在最前面） -->
        <h3>修改状态</h3>
        <div v-if="(modificationStore as any).hasUnsavedChanges" class="modification-status">
          <el-alert type="warning" :closable="false" show-icon>
            <template #title>
              <div style="display: flex; flex-direction: column; gap: 8px;">
                <span>有 {{ (modificationStore as any).modificationCount }} 条未保存的修改</span>
                <div style="display: flex; gap: 8px;">
                  <el-button type="primary" size="small" @click="handleSaveAllChanges" style="flex: 1;">
                    保存所有修改
                  </el-button>
                  <el-button type="danger" size="small" @click="handleRevertAllChanges" style="flex: 1;">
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
      <el-button type="primary" @click="handleSubmit">确定</el-button>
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

    <div style="max-height: 300px; overflow-y: auto;">
      <h4 style="margin-bottom: 10px;">修改记录预览：</h4>
      <el-table :data="evaluationModifications" border size="small" max-height="250">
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
      <el-button type="primary" @click="handleBatchEvaluation" :disabled="!batchEvaluationForm.reason?.trim()">
        确定并继续保存
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, onMounted, onUpdated, nextTick, computed, watch } from 'vue';
import { Refresh, Camera } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { message } from '../utils/message';
import html2canvas from 'html2canvas';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore, type ConfigData } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useModificationStore } from '../stores/modificationStore';
import { useAuthStore } from '../stores/authStore';
import { useOutputStore } from '../stores/outputStore';
import { getYearColor, getPanoramaConfig } from '../config/year-color.config';
import { getContrastColor } from '../utils/color';
import PhoenixPage from '../components/PhoenixPage.vue';
import { dataApi } from '../api/data';
import { evaluationApi } from '../api/evaluation';
import type { FunctionItem } from '../api/data';

const functionStore = useFunctionStore();
const configStore = useConfigStore();
const tabStore = useTabStore();
const modificationStore = useModificationStore();
const attributesExpanded = ref(true);
const loading = ref(false);
const showLegend = ref(true);
const showPersonMonths = computed({
  get: () => tabStore.showPersonMonths,
  set: (value: boolean) => {
    (tabStore as any).setShowPersonMonths(value);
  }
});
const showOnlyOutsource = computed({
  get: () => tabStore.showOnlyOutsource,
  set: (value: boolean) => {
    (tabStore as any).setShowOnlyOutsource(value);
    refreshKey.value++; // 触发重新渲染
  }
});
const showAllPersonMonths = computed({
  get: () => tabStore.showAllPersonMonths,
  set: (value: boolean) => {
    (tabStore as any).setShowAllPersonMonths(value);
    refreshKey.value++; // 触发重新渲染
  }
});
// 全景图宽度：优先从缓存读取，如果没有则从config读取默认值
const getInitialPanoramaWidth = (): number => {
  // 如果tabStore中有缓存的宽度且不为0，使用缓存值
  if (tabStore.panoramaWidth && tabStore.panoramaWidth > 0) {
    return tabStore.panoramaWidth;
  }
  // 否则从config读取默认值
  const panorama = (configStore.config as ConfigData).panorama;
  return (panorama && panorama.width) || getPanoramaConfig().width;
};
const panoramaWidth = ref(getInitialPanoramaWidth());
const refreshKey = ref(0); // 用于强制重新渲染
const screenshotLoading = ref(false);

// 年份可见性控制（从 store 恢复）
const visibleYears = ref<Record<string, boolean>>(tabStore.visibleYears || {});

// 初始化年份可见性
const initVisibleYears = () => {
  // 如果 store 中已有数据，使用 store 中的数据
  if (Object.keys(tabStore.visibleYears).length > 0) {
    visibleYears.value = { ...tabStore.visibleYears };
    return;
  }

  // 否则初始化默认值（默认2024年不勾选，其他年份勾选）
  const years: Record<string, boolean> = {};
  yearColorConfig.value.forEach(config => {
    const key = getYearKey(config.year);
    if (config.year === 'before' || (typeof config.year === 'number' && config.year <= 2024)) {
      years[key] = false;
    } else {
      years[key] = true;
    }
  });
  visibleYears.value = years;
  // 保存到 store
  (tabStore as any).setVisibleYears(years);
};

// 获取年份的 key
const getYearKey = (year: number | 'before' | 'after'): string => {
  if (year === 'before') return 'before';
  if (year === 'after') return 'after';
  return String(year);
};

// 检查年份是否可见
const isYearVisible = (year: number): boolean => {
  // 找到年份对应的配置
  const config = yearColorConfig.value.find(c => {
    if (c.year === 'before' && year <= 2024) return true;
    if (c.year === 'after' && year >= 2030) return true;
    if (typeof c.year === 'number' && c.year === year) return true;
    return false;
  });

  if (!config) return true; // 如果没有配置，默认显示

  const key = getYearKey(config.year);
  return visibleYears.value[key] !== false; // 默认显示
};

// 年份可见性变化处理
const handleYearVisibilityChange = () => {
  // 保存到 store
  (tabStore as any).setVisibleYears(visibleYears.value);
  refreshKey.value++; // 触发重新渲染
};
const tableCardRef = ref<any>();
type GroupByType = 'clientGroup' | 'targetYear' | 'competitor' | 'tag' | 'developGroup' | 'personMonths';

// 从 tabStore 恢复行列分组设置
const rowGroupBy = ref<GroupByType>(tabStore.rowGroupBy);
const colGroupBy = ref<GroupByType>(tabStore.colGroupBy);

// 拖拽相关
const draggedItem = ref<FunctionItem | null>(null);
const dragOverCell = ref<string | null>(null);

// 编辑对话框相关
const dialogVisible = ref(false);
const dialogTitle = ref('编辑功能');
const editingId = ref<number | null>(null);
const formData = ref<Partial<FunctionItem>>({});
const authStore = useAuthStore();

// 批量评估相关
const batchEvaluationDialogVisible = ref(false);
const evaluationModifications = ref<Array<{
  id: number;
  functionName: string;
  personMonthsChange: boolean;
  oldPersonMonths?: number | null;
  newPersonMonths?: number | null;
  outsourceCostChange: boolean;
  oldOutsourceCost?: number | null;
  newOutsourceCost?: number | null;
}>>([]);
const batchEvaluationForm = ref({
  reason: '',
  autoAdopt: true, // 默认自动采纳
});

// 从Pinia store获取配置选项
const configOptions = computed(() => ({
  clientGroups: configStore.config.clientGroups || [],
  competitors: configStore.config.competitors || [],
  tags: configStore.config.tags || [],
  developGroups: configStore.config.developGroups || [],
  phases: configStore.config.phases || [],
}));

// 年份颜色配置（从 configStore 读取）
const yearColorConfig = computed(() => {
  const colors = configStore.config.yearColors || [];
  // 如果配置为空，返回空数组（getYearColor 会使用默认颜色）
  return colors;
});

// 全景图标题和副标题
const panoramaTitle = computed(() => {
  const panorama = (configStore.config as ConfigData).panorama;
  return (panorama && panorama.title) || '';
});

const panoramaSubtitle = computed(() => {
  const panorama = (configStore.config as ConfigData).panorama;
  return (panorama && panorama.subtitle) || '';
});

// 获取所有唯一的行分类（根据 rowGroupBy 选择）
const rows = computed(() => {
  refreshKey.value; // 依赖 refreshKey 来触发重新计算
  rowGroupBy.value; // 依赖 rowGroupBy 来触发重新计算
  showOnlyOutsource.value; // 依赖只显示有外包的选项来触发重新计算
  showAllPersonMonths.value; // 依赖显示全部人月选项来触发重新计算

  return getGroupValues(rowGroupBy.value);
});

// 获取所有唯一的列分类（根据 colGroupBy 选择）
const columns = computed(() => {
  refreshKey.value; // 依赖 refreshKey 来触发重新计算
  colGroupBy.value; // 依赖 colGroupBy 来触发重新计算
  showOnlyOutsource.value; // 依赖只显示有外包的选项来触发重新计算
  showAllPersonMonths.value; // 依赖显示全部人月选项来触发重新计算

  const values = getGroupValues(colGroupBy.value);

  return values;
});

// 根据分组类型获取值列表
const getGroupValues = (groupBy: GroupByType): (string | number)[] => {
  // 基础过滤函数：年份可见性和外包费用过滤
  const baseFilter = (item: FunctionItem) => {
    // 年份可见性过滤
    if (item.targetYear && !isYearVisible(item.targetYear)) {
      return false;
    }
    // 如果勾选了"只显示有外包的条目"，过滤掉没有外包费用的数据
    if (showOnlyOutsource.value && !hasOutsourceCost(item)) {
      return false;
    }
    return true;
  };

  if (groupBy === 'targetYear') {
    const years = [...new Set(functionStore.activeFunctionList
      .filter(item => item.targetYear && baseFilter(item))
      .map(item => item.targetYear)
      .filter(Boolean))];
    return years.sort((a, b) => (a || 0) - (b || 0));
  } else if (groupBy === 'clientGroup') {
    const groups = [...new Set(functionStore.activeFunctionList
      .filter(baseFilter)
      .map(item => item.clientGroup)
      .filter(Boolean))];
    return groups.sort();
  } else if (groupBy === 'competitor') {
    const competitors = [...new Set(functionStore.activeFunctionList
      .filter(baseFilter)
      .map(item => item.competitor)
      .filter(Boolean))];
    return competitors.sort();
  } else if (groupBy === 'tag') {
    const tags = [...new Set(functionStore.activeFunctionList
      .filter(baseFilter)
      .map(item => item.tag)
      .filter(Boolean))];
    return tags.sort();
  } else if (groupBy === 'developGroup') {
    const groups = [...new Set(functionStore.activeFunctionList
      .filter(baseFilter)
      .map(item => item.developGroup)
      .filter(Boolean))];
    return groups.sort();
  } else if (groupBy === 'personMonths') {
    if (showAllPersonMonths.value) {
      // 显示全部人月：1-12人月 + 多于12人月（包括没有记录的人月）
      const allCategories: string[] = [];
      for (let i = 1; i <= 12; i++) {
        allCategories.push(`${i}人月`);
      }
      allCategories.push('多于12人月');
      return allCategories;
    } else {
      // 只显示存在的人月分类
      const personMonthCategories = new Set<string>();
      functionStore.activeFunctionList
        .filter(baseFilter)
        .forEach(item => {
          const pm = item.personMonths;
          if (pm != null && pm !== undefined) {
            const num = typeof pm === 'string' ? parseFloat(pm) : pm;
            if (!isNaN(num) && num > 0) {
              if (num <= 12) {
                personMonthCategories.add(`${Math.ceil(num)}人月`);
              } else {
                personMonthCategories.add('多于12人月');
              }
            }
          }
        });
      // 排序：1人月到12人月，然后是多于12人月
      const sorted = Array.from(personMonthCategories).sort((a, b) => {
        if (a === '多于12人月') return 1;
        if (b === '多于12人月') return -1;
        const aNum = parseInt(a);
        const bNum = parseInt(b);
        return aNum - bNum;
      });
      return sorted;
    }
  }
  return [];
};


// 创建单元格数据的 computed map，确保响应式
const cellDataMap = computed(() => {
  refreshKey.value; // 依赖 refreshKey 来触发重新计算
  rowGroupBy.value; // 依赖 rowGroupBy 来触发重新计算
  colGroupBy.value; // 依赖 colGroupBy 来触发重新计算
  visibleYears.value; // 依赖年份可见性来触发重新计算
  showOnlyOutsource.value; // 依赖只显示有外包的选项来触发重新计算
  showAllPersonMonths.value; // 依赖显示全部人月选项来触发重新计算

  const map = new Map<string, FunctionItem[]>();
  functionStore.activeFunctionList.forEach(item => {
    // 过滤掉未勾选年份的数据
    if (item.targetYear && !isYearVisible(item.targetYear)) {
      return;
    }

    // 如果勾选了"只显示有外包的条目"，过滤掉没有外包费用的数据
    if (showOnlyOutsource.value && !hasOutsourceCost(item)) {
      return;
    }

    const rowValue = getItemValue(item, rowGroupBy.value);
    const colValue = getItemValue(item, colGroupBy.value);
    const key = `${rowValue}-${colValue}`;
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key)!.push(item);
  });
  return map;
});

// 将人月值转换为分类字符串
const convertPersonMonthsToCategory = (personMonths: number | string | null | undefined): string => {
  if (personMonths == null || personMonths === undefined) return '';
  const num = typeof personMonths === 'string' ? parseFloat(personMonths) : personMonths;
  if (isNaN(num) || num <= 0) return '';
  if (num <= 12) {
    return `${Math.ceil(num)}人月`;
  } else {
    return '多于12人月';
  }
};

// 获取数据项中指定字段的值
const getItemValue = (item: FunctionItem, groupBy: GroupByType): string | number => {
  if (groupBy === 'targetYear') return item.targetYear || '';
  if (groupBy === 'clientGroup') return item.clientGroup || '';
  if (groupBy === 'competitor') return item.competitor || '';
  if (groupBy === 'tag') return item.tag || '';
  if (groupBy === 'developGroup') return item.developGroup || '';
  if (groupBy === 'personMonths') return convertPersonMonthsToCategory(item.personMonths);
  return '';
};

// 获取单元格数据
const getCellData = (row: string | number, col: string | number): FunctionItem[] => {
  const key = `${row}-${col}`;
  return cellDataMap.value.get(key) || [];
};

// 获取行标签显示文本
const getRowLabel = (row: string | number): string => {
  if (rowGroupBy.value === 'targetYear') {
    return `${row}年`;
  } else {
    return String(row);
  }
};

// 获取列标签显示文本
const getColumnLabel = (col: string | number): string => {
  if (colGroupBy.value === 'targetYear') {
    return `${col}年`;
  } else {
    return String(col);
  }
};

// 获取分组标签文本（用于属性面板显示）
const getGroupLabel = (groupBy: GroupByType): string => {
  const labelMap: Record<GroupByType, string> = {
    'clientGroup': '自定义分组',
    'targetYear': '目标年份',
    'competitor': '对标软件',
    'tag': '标签',
    'developGroup': '开发分组',
    'personMonths': '人月',
  };
  return labelMap[groupBy] || String(groupBy);
};

// 行分类改变时的处理
const handleRowGroupChange = () => {
  // 如果行和列选择了相同的分类，自动调整列分类
  if (rowGroupBy.value === colGroupBy.value) {
    // 默认切换到 competitor
    if (rowGroupBy.value !== 'competitor') {
      colGroupBy.value = 'competitor';
    } else {
      colGroupBy.value = 'clientGroup';
    }
  }
  // 保存到 tabStore
  (tabStore as any).setRowGroupBy(rowGroupBy.value);
  (tabStore as any).setColGroupBy(colGroupBy.value);
};

// 列分类改变时的处理
const handleColGroupChange = () => {
  // 如果行和列选择了相同的分类，自动调整行分类
  if (rowGroupBy.value === colGroupBy.value) {
    // 默认切换到 clientGroup
    if (colGroupBy.value !== 'clientGroup') {
      rowGroupBy.value = 'clientGroup';
    } else {
      rowGroupBy.value = 'targetYear';
    }
  }
  // 保存到 tabStore
  (tabStore as any).setRowGroupBy(rowGroupBy.value);
  (tabStore as any).setColGroupBy(colGroupBy.value);
};

// 根据 tag 获取对应的图标
const getTagIcon = (tag: string | undefined): string | undefined => {
  if (!tag) return undefined;
  const tagIcon = configStore.config.tagIcons.find(item => item.tag === tag);
  return tagIcon?.icon;
};

// 格式化人月数显示
const formatPersonMonths = (personMonths: number | string | null | undefined): string => {
  if (personMonths == null || personMonths === '') return '';
  // 转换为数字
  const num = typeof personMonths === 'string' ? parseFloat(personMonths) : personMonths;
  if (isNaN(num)) return '';
  // 如果是整数，不显示小数；如果有小数，保留1位小数
  if (Number.isInteger(num)) {
    return num.toString();
  }
  return num.toFixed(1);
};

// 判断是否有外包费用
const hasOutsourceCost = (item: FunctionItem): boolean => {
  return (item.outsourceCost ?? 0) > 0;
};

// 格式化外包费用显示（元转万元，保留1位小数）
const formatOutsourceCost = (cost: number | null | undefined): string => {
  if (cost === null || cost === undefined || cost === 0) {
    return '0.0';
  }
  const wan = cost / 10000;
  return wan.toFixed(1);
};

// 外包费用万元输入的计算属性（用于编辑对话框）
const formDataOutsourceCostWan = computed({
  get: () => {
    const cost = formData.value.outsourceCost ?? 0;
    return cost / 10000;
  },
  set: (value: number) => {
    formData.value.outsourceCost = value * 10000;
  }
});

// 刷新视图（重新渲染）
const handleRefresh = async () => {
  // 如果有未保存的修改，提示用户
  if ((modificationStore as any).hasUnsavedChanges) {
    try {
      await ElMessageBox.confirm(
        `您有 ${(modificationStore as any).modificationCount} 条未保存的修改，刷新后这些修改将丢失。是否先保存修改？`,
        '提示',
        {
          type: 'warning',
          confirmButtonText: '先保存',
          cancelButtonText: '直接刷新',
          distinguishCancelAndClose: true,
        }
      );
      // 用户选择先保存
      await handleSaveAllChanges();
      refreshKey.value++; // 触发重新渲染
      message.success('视图已刷新');
    } catch (error: any) {
      // 用户选择直接刷新或取消
      if (error === 'cancel') {
        // 用户选择直接刷新，清除未保存的修改
        (modificationStore as any).clearAllModifications();
        refreshKey.value++; // 触发重新渲染
        message.success('视图已刷新');
      }
      // 如果是关闭对话框，不做任何操作
    }
  } else {
    refreshKey.value++; // 触发重新渲染
    message.success('视图已刷新');
  }
};

// 截图功能
const handleScreenshot = async () => {
  screenshotLoading.value = true;
  try {
    let cardElement: HTMLElement | null = null;

    // 尝试多种方式获取 el-card 元素
    if (tableCardRef.value) {
      // Element Plus 组件引用方式
      if ((tableCardRef.value as any).$el) {
        cardElement = (tableCardRef.value as any).$el;
      } else if (tableCardRef.value instanceof HTMLElement) {
        cardElement = tableCardRef.value;
      }
    }

    // 如果 ref 方式失败，尝试通过类名查找
    if (!cardElement) {
      const cardElements = document.querySelectorAll('.table-card');
      if (cardElements.length > 0) {
        cardElement = cardElements[0] as HTMLElement;
      }
    }

    if (!cardElement) {
      console.error('无法找到卡片元素');
      message.error('无法找到表格元素，请刷新页面重试');
      return;
    }

    // 获取表格元素以确定完整尺寸
    const tableElement = cardElement.querySelector('.group-table') as HTMLElement;

    // 获取完整内容的尺寸
    let fullWidth = cardElement.scrollWidth || cardElement.offsetWidth;
    let fullHeight = cardElement.scrollHeight || cardElement.offsetHeight;

    if (tableElement) {
      // 使用表格的实际尺寸
      const tableWidth = tableElement.scrollWidth || tableElement.offsetWidth;
      const tableHeight = tableElement.scrollHeight || tableElement.offsetHeight;
      fullWidth = Math.max(fullWidth, tableWidth);
      fullHeight = Math.max(fullHeight, tableHeight);
    }

    // 直接使用 html2canvas 截图整个元素
    // 使用 onclone 回调来临时移除滚动限制，让 html2canvas 能看到完整内容
    const canvas = await html2canvas(cardElement, {
      backgroundColor: '#ffffff',
      scale: 2, // 2倍清晰度
      useCORS: true,
      logging: false,
      allowTaint: true,
      width: fullWidth,
      height: fullHeight,
      windowWidth: fullWidth,
      windowHeight: fullHeight,
      scrollX: 0,
      scrollY: 0,
      onclone: (clonedDoc) => {
        // 在克隆的文档中，临时移除滚动限制，让 html2canvas 能看到完整内容
        const clonedCard = clonedDoc.querySelector('.table-card') as HTMLElement;
        if (clonedCard) {
          const clonedBody = clonedCard.querySelector('.el-card__body') as HTMLElement;
          const clonedWrapper = clonedCard.querySelector('.table-wrapper') as HTMLElement;

          // 移除所有滚动限制
          if (clonedBody) {
            clonedBody.style.overflow = 'visible';
            clonedBody.style.maxHeight = 'none';
            clonedBody.style.height = 'auto';
          }
          if (clonedWrapper) {
            clonedWrapper.style.overflow = 'visible';
            clonedWrapper.style.maxHeight = 'none';
            clonedWrapper.style.height = 'auto';
          }
          clonedCard.style.overflow = 'visible';
          clonedCard.style.maxHeight = 'none';
          clonedCard.style.height = 'auto';

          // 确保表格也能完整显示
          const clonedTable = clonedCard.querySelector('.group-table') as HTMLElement;
          if (clonedTable) {
            clonedTable.style.height = 'auto';
          }
        }
      },
    });

    // 转换为图片并下载
    const dataURL = canvas.toDataURL('image/png');

    const link = document.createElement('a');
    const now = new Date();
    const dateStr = now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');
    link.download = `全景图_${dateStr}.png`;
    link.href = dataURL;
    link.click();

    message.success('截图已保存');
  } catch (error) {
    console.error('截图失败:', error);
    message.error('截图失败，请重试');
  } finally {
    screenshotLoading.value = false;
  }
};

// defineExpose 将在所有函数定义后调用（见文件末尾）

// 拖拽开始
const handleDragStart = (item: FunctionItem, event: DragEvent) => {
  draggedItem.value = item;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(item.id || ''));
  }
};

// 拖拽悬停
const handleDragOver = (row: string | number, col: string | number) => {
  dragOverCell.value = `${row}-${col}`;
};

// 拖拽离开
const handleDragLeave = () => {
  dragOverCell.value = null;
};

// 拖拽结束
const handleDragEnd = () => {
  // 如果拖拽没有成功放下，清理状态
  if (dragOverCell.value === null) {
    draggedItem.value = null;
  }
};

// 拖拽放下
const handleDrop = (targetRow: string | number, targetCol: string | number) => {
  dragOverCell.value = null;

  if (!draggedItem.value) {
    return;
  }

  const item = draggedItem.value;

  // 根据当前行和列分类方式确定源值和目标值
  const sourceRow = getItemValue(item, rowGroupBy.value);
  const sourceCol = getItemValue(item, colGroupBy.value);
  const targetRowValue = targetRow;
  const targetColValue = targetCol;

  // 如果拖拽到同一个单元格，不处理
  if (sourceRow === targetRowValue && sourceCol === targetColValue) {
    draggedItem.value = null;
    return;
  }

  // 构建更新对象
  const updateData: Partial<FunctionItem> = {};

  // 将人月分类字符串转换为数字值
  const convertPersonMonthsCategoryToValue = (category: string | number): number | undefined => {
    if (typeof category === 'number') return category;
    const str = String(category);
    if (str === '多于12人月') {
      return 13; // 设置为13，表示多于12
    }
    const match = str.match(/^(\d+)人月$/);
    if (match && match[1]) {
      return parseInt(match[1]);
    }
    return undefined;
  };

  // 更新行对应的字段
  if (rowGroupBy.value === 'targetYear') {
    updateData.targetYear = targetRowValue as number;
  } else if (rowGroupBy.value === 'clientGroup') {
    updateData.clientGroup = String(targetRowValue);
  } else if (rowGroupBy.value === 'competitor') {
    updateData.competitor = String(targetRowValue);
  } else if (rowGroupBy.value === 'tag') {
    updateData.tag = String(targetRowValue);
  } else if (rowGroupBy.value === 'developGroup') {
    updateData.developGroup = String(targetRowValue);
  } else if (rowGroupBy.value === 'personMonths') {
    const pmValue = convertPersonMonthsCategoryToValue(targetRowValue);
    if (pmValue !== undefined) {
      updateData.personMonths = pmValue;
    }
  }

  // 更新列对应的字段
  if (colGroupBy.value === 'targetYear') {
    updateData.targetYear = targetColValue as number;
  } else if (colGroupBy.value === 'clientGroup') {
    updateData.clientGroup = String(targetColValue);
  } else if (colGroupBy.value === 'competitor') {
    updateData.competitor = String(targetColValue);
  } else if (colGroupBy.value === 'tag') {
    updateData.tag = String(targetColValue);
  } else if (colGroupBy.value === 'developGroup') {
    updateData.developGroup = String(targetColValue);
  } else if (colGroupBy.value === 'personMonths') {
    const pmValue = convertPersonMonthsCategoryToValue(targetColValue);
    if (pmValue !== undefined) {
      updateData.personMonths = pmValue;
    }
  }

  // 前端修改数据：更新前端缓存并记录修改
  if (item.id) {
    // 优先从 modificationStore 中获取原始值（第一次拖动前的值）
    // 如果还没有记录过，才从 functionStore 中获取（此时还没有更新缓存）
    // 这样可以确保多次拖动时，始终使用第一次拖动前的原始值
    let originalItem = (modificationStore as any).getOriginalItem(item.id);
    if (!originalItem) {
      originalItem = functionStore.functionList.find(f => f.id === item.id);
    }

    // 使用 modificationStore 记录修改，同时保存原始值（只在第一次时保存）
    (modificationStore as any).addModification(item.id, updateData, originalItem);

    // 更新前端缓存
    const updatedItem = { ...item, ...updateData };
    (functionStore as any).updateFunctionInCache(updatedItem);

    // 立即触发刷新（因为 updateFunctionInCache 直接修改数组元素，不会触发响应式）
    refreshKey.value++;

    message.success('已移动，请记得保存');
  }

  draggedItem.value = null;
};

// 标签点击事件（双击）- 打开编辑对话框
const handleTagClick = (item: FunctionItem) => {
  dialogTitle.value = '编辑功能';
  editingId.value = item.id || null;
  formData.value = {
    ...item,
    outsourceCost: item.outsourceCost ?? 0,
  };
  dialogVisible.value = true;
};

// 提交编辑 - 先记录到 modificationStore，然后根据是否有评估相关字段决定是否弹出评估对话框
const handleSubmit = async () => {
  if (!formData.value.function) {
    message.warning('功能名称不能为空');
    return;
  }

  if (!editingId.value) {
    message.error('无法获取功能ID');
    return;
  }

  // 检查是否有 personMonths 或 outsourceCost 的修改
  const originalItem = functionStore.functionList.find(item => item.id === editingId.value);
  if (originalItem) {
    const hasPersonMonthsChange = formData.value.personMonths !== undefined &&
      (originalItem.personMonths ?? 0) !== (formData.value.personMonths ?? 0);
    const hasOutsourceCostChange = formData.value.outsourceCost !== undefined &&
      (originalItem.outsourceCost ?? 0) !== (formData.value.outsourceCost ?? 0);

    if (hasPersonMonthsChange || hasOutsourceCostChange) {
      // 如果有评估相关的修改，先记录所有字段的修改到 modificationStore，然后弹出评估对话框
      (modificationStore as any).addModification(editingId.value, formData.value);

      // 关闭编辑对话框
      dialogVisible.value = false;

      // 弹出批量评估对话框
      evaluationModifications.value = [{
        id: editingId.value,
        functionName: originalItem.function || `功能 ${editingId.value}`,
        personMonthsChange: hasPersonMonthsChange,
        oldPersonMonths: originalItem.personMonths ?? null,
        newPersonMonths: formData.value.personMonths ?? null,
        outsourceCostChange: hasOutsourceCostChange,
        oldOutsourceCost: originalItem.outsourceCost ?? null,
        newOutsourceCost: formData.value.outsourceCost ?? null,
      }];
      batchEvaluationForm.value = {
        reason: '',
        autoAdopt: true,
      };
      batchEvaluationDialogVisible.value = true;
      return;
    }
  }

  // 没有评估相关的修改，直接保存
  try {
    const outputStore = useOutputStore();
    const updateFields = Object.keys(formData.value).filter(key => 
      !['id', 'createdAt', 'updatedAt', 'deletedAt'].includes(key)
    ).join(', ');
    outputStore.addOutput(`📤 [全景图编辑] 发送更新数据 (${updateFields.split(',').length} 个字段): ${updateFields}`, 'info');
    
    const res = await dataApi.updateFunction(editingId.value, formData.value, authStore.username || undefined);
    if (res.data.code === 200 && res.data.data) {
      const updatedItem = res.data.data;
      
      // 检查后端返回的 _noChange 标记（前后端双保险）
      if ((updatedItem as any)?._noChange) {
        outputStore.addOutput(`ℹ️ [全景图编辑] 数据与数据库一致，无需更新`, 'info');
        message.info(res.data.message || '数据与数据库一致，无需更新');
        dialogVisible.value = false;
        return;
      }
      
      // 更新前端缓存
      (functionStore as any).updateFunctionInCache(updatedItem);
      outputStore.addOutput(`✅ [全景图编辑] 更新功能成功: ID ${updatedItem.id}, 名称: ${updatedItem.function}`, 'success');
      message.success(res.data.message || '更新成功');
      dialogVisible.value = false;
      // 刷新视图
      handleRefresh();
    } else {
      outputStore.addOutput(`❌ [全景图编辑] 更新失败: ${res.data.message || '未知错误'}`, 'error');
      message.error(res.data.message || '更新失败');
    }
  } catch (error: any) {
    const outputStore = useOutputStore();
    const errorMessage = error.response?.data?.message || error.message || '更新失败';
    outputStore.addOutput(`❌ [全景图编辑] 更新失败: ${errorMessage}`, 'error');
    message.error(errorMessage);
    console.error('更新功能失败:', error);
  }
};

// 保存所有拖拽修改
const handleSaveAllChanges = async () => {
  if (!(modificationStore as any).hasUnsavedChanges) {
    message.info('没有需要保存的修改');
    return;
  }

  // 检查是否有 personMonths 或 outsourceCost 的修改
  const modifications = (modificationStore as any).modifiedItemsArray as Array<[number, Partial<FunctionItem>]>;
  const evaluationItems: Array<{
    id: number;
    functionName: string;
    personMonthsChange: boolean;
    oldPersonMonths?: number | null;
    newPersonMonths?: number | null;
    outsourceCostChange: boolean;
    oldOutsourceCost?: number | null;
    newOutsourceCost?: number | null;
  }> = [];

  for (const [id, updateData] of modifications) {
    // 优先从 modificationStore 中获取原始值（这是拖拽前的值）
    const originalItem = (modificationStore as any).getOriginalItem(id) ||
      functionStore.functionList.find(item => item.id === id);
    if (!originalItem) continue;

    // 更严格的比较：只有当 updateData 中明确包含该字段时才检测
    // 使用原始值进行比较（而不是当前缓存中的值）
    const hasPersonMonthsChange = updateData.personMonths !== undefined &&
      (originalItem.personMonths ?? 0) !== (updateData.personMonths ?? 0);

    const hasOutsourceCostChange = updateData.outsourceCost !== undefined &&
      (originalItem.outsourceCost ?? 0) !== (updateData.outsourceCost ?? 0);

    if (hasPersonMonthsChange || hasOutsourceCostChange) {
      evaluationItems.push({
        id,
        functionName: originalItem.function || `功能 ${id}`,
        personMonthsChange: hasPersonMonthsChange,
        oldPersonMonths: originalItem.personMonths ?? null,
        newPersonMonths: updateData.personMonths ?? null,
        outsourceCostChange: hasOutsourceCostChange,
        oldOutsourceCost: originalItem.outsourceCost ?? null,
        newOutsourceCost: updateData.outsourceCost ?? null,
      });
    }
  }

  // 如果有评估相关的修改，先弹出评估对话框
  if (evaluationItems.length > 0) {
    evaluationModifications.value = evaluationItems;
    batchEvaluationForm.value = {
      reason: '',
      autoAdopt: true,
    };
    batchEvaluationDialogVisible.value = true;
    return;
  }

  // 没有评估相关的修改，直接保存
  await saveAllModifications();
};

// 执行批量评估并保存
const handleBatchEvaluation = async () => {
  if (!batchEvaluationForm.value.reason?.trim()) {
    message.warning('请填写评估理由');
    return;
  }

  if (!authStore.username) {
    message.error('请先登录');
    return;
  }

  try {
    batchEvaluationDialogVisible.value = false;
    const loadingMessage = ElMessage({
      message: '正在创建评估记录...',
      type: 'info',
      duration: 0,
    });

    const evaluationPromises: Promise<any>[] = [];

    // 为每条修改创建评估记录
    for (const item of evaluationModifications.value) {
      const modification = (modificationStore as any).getModification(item.id);
      if (!modification) continue;

      // 创建评估记录
      const evaluationPromise = evaluationApi.createEvaluation({
        functionId: item.id,
        evaluator: authStore.username!,
        personMonths: modification.personMonths !== undefined ? modification.personMonths : undefined,
        outsourceCost: modification.outsourceCost !== undefined ? modification.outsourceCost : undefined,
        reason: batchEvaluationForm.value.reason,
      }).then(async (res) => {
        if (res.data.code === 200 && res.data.data) {
          const evaluation = res.data.data;

          // 如果自动采纳，更新功能的 adoptedEvaluationId
          if (batchEvaluationForm.value.autoAdopt) {
            modification.adoptedEvaluationId = evaluation.id;
            // 如果采纳，需要归档评估记录
            await evaluationApi.updateEvaluation(evaluation.id, {
              status: 'archived',
            });
          }

          return { success: true, id: item.id, evaluationId: evaluation.id };
        } else {
          return { success: false, id: item.id, error: res.data.message };
        }
      }).catch(error => {
        return { success: false, id: item.id, error: error.message };
      });

      evaluationPromises.push(evaluationPromise);
    }

    const evaluationResults = await Promise.all(evaluationPromises);
    const evaluationSuccessCount = evaluationResults.filter((r: any) => r.success).length;

    loadingMessage.close();

    if (evaluationSuccessCount === 0) {
      message.error('创建评估记录失败，请重试');
      return;
    }

    if (evaluationSuccessCount < evaluationModifications.value.length) {
      message.warning(`成功创建 ${evaluationSuccessCount} 条评估记录，${evaluationModifications.value.length - evaluationSuccessCount} 条失败`);
    } else {
      message.success(`成功创建 ${evaluationSuccessCount} 条评估记录`);
    }

    // 评估完成后，继续保存所有修改（包括评估相关的和其他修改）
    await saveAllModifications();
  } catch (error: any) {
    message.error('批量评估失败：' + (error.message || '未知错误'));
    console.error('批量评估失败:', error);
  }
};

// 保存所有修改（不包含评估逻辑）
const saveAllModifications = async () => {
  try {
    const savePromises: Promise<any>[] = [];
    const errors: string[] = [];

    // 批量保存所有修改（会记录 action）
    for (const [id, updateData] of (modificationStore as any).modifiedItemsArray) {
      const promise = dataApi.updateFunction(id, updateData, authStore.username || undefined)
        .then(res => {
          if (res.data.code === 200 && res.data.data) {
            // 更新前端缓存
            (functionStore as any).updateFunctionInCache(res.data.data);
            return { success: true, id };
          } else {
            errors.push(`ID ${id}: ${res.data.message || '更新失败'}`);
            return { success: false, id, error: res.data.message };
          }
        })
        .catch(error => {
          const errorMessage = error.response?.data?.message || error.message || '更新失败';
          errors.push(`ID ${id}: ${errorMessage}`);
          return { success: false, id, error: errorMessage };
        });

      savePromises.push(promise);
    }

    const results = await Promise.all(savePromises);
    const successCount = results.filter((r: any) => r.success).length;
    const failCount = results.filter((r: any) => !r.success).length;

    if (failCount === 0) {
      // 全部成功
      (modificationStore as any).clearAllModifications();
      message.success(`成功保存 ${successCount} 条修改`);
      handleRefresh();
    } else {
      // 部分失败
      message.warning(`保存完成：成功 ${successCount} 条，失败 ${failCount} 条`);
      if (successCount > 0) {
        // 清除成功的记录
        results.forEach((r: any) => {
          if (r.success) {
            (modificationStore as any).clearModification(r.id);
          }
        });
        handleRefresh();
      }
      console.error('保存失败的项目:', errors);
    }
  } catch (error: any) {
    message.error('保存失败：' + (error.message || '未知错误'));
    console.error('保存所有修改失败:', error);
  }
};

// 获取字段变更列表（只显示实际修改的字段）
const getFieldChanges = (id: number, updateData: Partial<FunctionItem>) => {
  const originalItem = (modificationStore as any).getOriginalItem(id);
  if (!originalItem) {
    // 如果没有原始值，显示所有修改的字段
    return Object.entries(updateData).map(([key, value]) => ({
      key,
      label: getFieldLabel(key),
      oldValue: '-',
      newValue: formatFieldValue(key, value),
    }));
  }

  const changes: Array<{
    key: string;
    label: string;
    oldValue: string;
    newValue: string;
  }> = [];

  // 字段名映射（中文标签）
  const fieldLabels: Record<string, string> = {
    function: '功能名称',
    competitor: '对标软件',
    targetYear: '目标年份',
    clientGroup: '自定义分组',
    tag: '标签',
    developGroup: '开发分组',
    phase: '阶段',
    personMonths: '人月数',
    outsourceCost: '外包费用（万元）',
    fatherFunctionId: '父功能ID',
    fatherFunction: '父功能',
    adoptedEvaluationId: '采纳评估ID',
  };

  // 遍历所有修改的字段，只显示实际有变化的
  for (const [key, newValue] of Object.entries(updateData)) {
    const oldValue = (originalItem as any)[key];

    // 比较值是否真的改变了
    const hasChanged = (() => {
      if (oldValue === undefined && newValue === undefined) return false;
      if (oldValue === null && newValue === null) return false;
      if (oldValue === newValue) return false;

      // 对于数字类型，进行数值比较
      if (typeof oldValue === 'number' && typeof newValue === 'number') {
        return oldValue !== newValue;
      }

      // 对于字符串，进行字符串比较
      return String(oldValue ?? '') !== String(newValue ?? '');
    })();

    if (hasChanged) {
      changes.push({
        key,
        label: fieldLabels[key] || key,
        oldValue: formatFieldValue(key, oldValue),
        newValue: formatFieldValue(key, newValue),
      });
    }
  }

  return changes;
};

// 格式化字段值用于显示
const formatFieldValue = (key: string, value: any): string => {
  if (value === null || value === undefined) {
    return '-';
  }

  // 外包费用转换为万元
  if (key === 'outsourceCost' && typeof value === 'number') {
    return (value / 10000).toFixed(2);
  }

  // 人月数显示
  if (key === 'personMonths' && typeof value === 'number') {
    return value.toString();
  }

  return String(value);
};

// 获取字段标签
const getFieldLabel = (key: string): string => {
  const fieldLabels: Record<string, string> = {
    function: '功能名称',
    competitor: '对标软件',
    targetYear: '目标年份',
    clientGroup: '自定义分组',
    tag: '标签',
    developGroup: '开发分组',
    phase: '阶段',
    personMonths: '人月数',
    outsourceCost: '外包费用（万元）',
    fatherFunctionId: '父功能ID',
    fatherFunction: '父功能',
    adoptedEvaluationId: '采纳评估ID',
  };
  return fieldLabels[key] || key;
};

// 获取功能名称（优先从原始值获取，如果没有则从当前列表获取）
const getFunctionName = (id: number): string => {
  // 优先从原始值获取（因为可能已经修改了功能名称）
  const originalItem = (modificationStore as any).getOriginalItem(id);
  if (originalItem?.function) {
    return originalItem.function;
  }

  // 如果原始值中没有，从当前列表获取
  const currentItem = functionStore.functionList.find(item => item.id === id);
  return currentItem?.function || '';
};

// 撤销所有修改
const handleRevertAllChanges = async () => {
  if (!(modificationStore as any).hasUnsavedChanges) {
    message.info('没有需要撤销的修改');
    return;
  }

  try {
    await ElMessageBox.confirm(
      `确定要撤销所有 ${(modificationStore as any).modificationCount} 条未保存的修改吗？撤销后将恢复为原始数据。`,
      '确认撤销',
      {
        confirmButtonText: '确定撤销',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    // 重新从后端加载数据，恢复原始数据
    await functionStore.loadFromBackend();

    // 清除所有修改记录
    (modificationStore as any).clearAllModifications();

    // 刷新视图
    handleRefresh();

    message.success('已撤销所有修改，数据已恢复为原始状态');
  } catch (error: any) {
    // 用户取消操作
    if (error === 'cancel') {
      return;
    }
    // 其他错误
    message.error('撤销失败：' + (error.message || '未知错误'));
    console.error('撤销所有修改失败:', error);
  }
};

// 监听 store 数据变化，自动刷新视图（使用防抖避免频繁刷新）
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
const triggerRefresh = () => {
  // 清除之前的定时器
  if (refreshTimer) {
    clearTimeout(refreshTimer);
  }
  // 延迟刷新，避免频繁更新
  refreshTimer = setTimeout(() => {
    refreshKey.value++;
    refreshTimer = null;
  }, 50); // 50ms 防抖，减少延迟感
};

// 监听数据长度变化（新增/删除时）
watch(
  () => functionStore.activeFunctionList.length,
  () => {
    triggerRefresh();
  }
);

// 监听数据引用变化（当数据被替换时，比如从后端重新加载）
watch(
  () => functionStore.functionList,
  () => {
    triggerRefresh();
  },
  { immediate: false }
);

// 监听全景图宽度变化，保存到 tabStore
watch(
  panoramaWidth,
  (newWidth) => {
    if (newWidth > 0) {
      (tabStore as any).setPanoramaWidth(newWidth);
    }
  }
);

// 监听配置加载，如果缓存中没有宽度，使用config中的默认值
watch(
  () => {
    const panorama = (configStore.config as ConfigData).panorama;
    return panorama && panorama.width;
  },
  (configWidth) => {
    // 如果tabStore中没有缓存的宽度（为0），且config中有宽度值，则使用config的值
    if (configWidth && configWidth > 0 && (!tabStore.panoramaWidth || tabStore.panoramaWidth === 0)) {
      panoramaWidth.value = configWidth;
      (tabStore as any).setPanoramaWidth(configWidth);
    }
  },
  { immediate: true }
);

// 监听年份颜色配置变化，初始化年份可见性
watch(
  () => yearColorConfig.value,
  (newConfig) => {
    if (newConfig && newConfig.length > 0 && Object.keys(visibleYears.value).length === 0) {
      initVisibleYears();
    }
  },
  { immediate: true }
);

// 监听全景图宽度变化，更新单元格列数
watch(
  () => panoramaWidth.value,
  () => {
    updateCellColumns();
  }
);

// 监听行和列数据变化，更新单元格列数
watch(
  () => [rows.value, columns.value],
  () => {
    updateCellColumns();
  }
);

// 更新单元格的列数类名（根据宽度动态调整）
const updateCellColumns = () => {
  nextTick(() => {
    const cells = document.querySelectorAll('.cell');
    cells.forEach((cell) => {
      const cellContent = cell.querySelector('.cell-content') as HTMLElement;
      if (cellContent) {
        const cellWidth = cell.getBoundingClientRect().width;
        if (cellWidth >= 300) {
          cellContent.classList.add('two-columns');
        } else {
          cellContent.classList.remove('two-columns');
        }
      }
    });
  });
};

// ResizeObserver 用于监听单元格宽度变化
let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  // 如果 tagIcons 或 yearColors 为空，强制重新加载（可能是旧缓存）
  if (!configStore.config.tagIcons || configStore.config.tagIcons.length === 0 ||
    !configStore.config.yearColors || configStore.config.yearColors.length === 0) {
    (configStore as any).forceReloadConfig();
  } else if (!configStore.loaded) {
    (configStore as any).loadConfig();
  }

  // 初始化年份可见性
  if (yearColorConfig.value && yearColorConfig.value.length > 0) {
    initVisibleYears();
  }

  // 初始化单元格列数
  updateCellColumns();

  // 使用 ResizeObserver 监听单元格宽度变化
  resizeObserver = new ResizeObserver(() => {
    updateCellColumns();
  });

  nextTick(() => {
    const cells = document.querySelectorAll('.cell');
    cells.forEach((cell) => {
      resizeObserver?.observe(cell);
    });
  });
});

onUpdated(() => {
  // 当数据更新时，重新更新单元格列数
  updateCellColumns();

  // 重新观察新的单元格
  nextTick(() => {
    const cells = document.querySelectorAll('.cell');
    cells.forEach((cell) => {
      resizeObserver?.observe(cell);
    });
  });
});

// 暴露方法供父组件调用（必须在所有函数定义之后）
defineExpose({
  handleSaveAllChanges,
  refresh: handleRefresh,
});
</script>

<style scoped>
/* 修改 PhoenixPage 主内容区的 padding */
:deep(.phoenix-main) {
  padding: 10px !important;
}

.table-card {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  max-height: 100%;
  overflow: auto;
}

.table-card :deep(.el-card__body) {
  padding: 10px;
  display: flex;
  flex-direction: column;
  overflow: visible;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.config-label {
  font-size: 12px;
  color: #606266;
  margin-right: 10px;
}

.roof-header {
  display: table-header-group;
}

.roof-header th {
  border: none !important;
  padding: 0 !important;
}

.roof-cell-content {
  background: linear-gradient(135deg, #1565c0 0%, #0d47a1 100%);
  padding: 5px;
  min-height: 120px;
  text-align: bottom;
  color: #fff;
  position: relative;
  clip-path: polygon(50% 0%, 0% 100%, 100% 100%);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
}

.roof-title {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 10px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  letter-spacing: 1px;
  display: block;
}

.roof-subtitle {
  font-size: 16px;
  opacity: 0.95;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  font-weight: 500;
  display: block;
}

.category-header {
  display: table-header-group;
}

.category-cell {
  background: linear-gradient(135deg, #1565c0 0%, #0d47a1 100%);
  color: #fff;
  padding: 12px 16px;
  text-align: center;
  font-weight: 600;
  font-size: 14px;
  border: 1px solid #0d47a1;
  vertical-align: middle;
  position: sticky;
  top: 0;
  z-index: 10;
}


.category-cell div {
  line-height: 1.4;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 2px;
}

.legend {
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
  margin-top: 20px;
}

.legend-section {
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.legend-section:last-child {
  margin-bottom: 0;
}

.legend-title {
  font-weight: 600;
  color: #606266;
  white-space: nowrap;
  flex-shrink: 0;
}

.legend-items {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.legend-item .tag-icon {
  font-size: 18px;
  line-height: 1;
}

.table-wrapper {
  flex: 1;
  overflow: hidden;
  /* 不显示滚动条，让表格压缩 */
  width: 100%;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
}

.group-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 24px 24px;
  background: #fff;
  table-layout: fixed;
  /* 固定布局，让列宽可以压缩 */
}

.group-table th,
.group-table td {
  border: 1px solid #e0e0e0;
  padding: 8px;
  text-align: left;
  vertical-align: top;
}

.first-column-header {
  background-color: #e8f4fd !important;
  font-weight: 600;
  width: 36px;
  min-width: 36px;
  max-width: 36px;
  position: sticky;
  left: 0;
  z-index: 20;
  text-align: center;
  padding: 8px;
  vertical-align: middle !important;
  writing-mode: vertical-rl;
  text-orientation: mixed;
}

.first-column-cell {
  background-color: #e8f4fd !important;
  width: 36px;
  min-width: 36px;
  max-width: 36px;
  left: 0;
  z-index: 10;
  vertical-align: middle !important;
}

.first-column-content {
  font-weight: 600;
  writing-mode: vertical-rl;
  text-orientation: mixed;
  text-align: center;
  line-height: 1.2;
}

.header-text-vertical {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.header-text-vertical span {
  line-height: 1.2;
  font-size: 12px;
}

.sticky-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background-color: #f5f7fa;
}

.sticky-left {
  position: sticky;
  left: 0;
  z-index: 15;
}

.col-header {
  background-color: #f5f7fa;
  font-weight: 600;
  text-align: center;
  position: sticky;
  top: 0;
  z-index: 10;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sticky-corner {
  position: sticky;
  left: 0;
  top: 0;
  z-index: 30;
  background-color: #f5f7fa;
}

.empty-tip {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 300px;
}

.cell {
  background-color: #fff;
  overflow: visible;
  height: auto;
  transition: background-color 0.2s;
}

.cell.drag-over {
  background-color: #e3f2fd;
  border: 2px dashed #409eff;
}

.cell-content {
  display: grid;
  /* 默认单列布局 */
  grid-template-columns: 1fr;
  gap: 4px;
  align-items: start;
  min-height: auto;
}

/* 当单元格宽度 >= 200px 时，显示两列 */
.cell-content.two-columns {
  grid-template-columns: repeat(2, 1fr);
}

.cell-content .function-tag {
  width: 100%;
  max-width: 100%;
  margin: 0;
  box-sizing: border-box;
}

.empty-cell {
  color: #c0c4cc;
  font-style: italic;
}

.group-table tbody tr:hover {
  background-color: #f5f7fa;
}


.group-table tbody tr:hover .sticky-left {
  background-color: #e8f4fd !important;
}

.function-tag {
  margin: 0;
  padding: 10px 12px;
  font-size: 13px;
  border-radius: 4px;
  cursor: move;
  transition: all 0.2s;
  border: none;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  min-height: 36px;
  box-sizing: border-box;
  font-weight: 500;
  user-select: none;
}

.function-tag:active {
  cursor: grabbing;
  opacity: 0.7;
  transform: scale(0.95);
}

.function-tag:hover {
  opacity: 0.85;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
}

.tag-icon {
  font-size: 14px;
  line-height: 1;
  flex-shrink: 0;
}

.tag-text {
  flex: 1;
  word-wrap: break-word;
  word-break: break-all;
  white-space: normal;
  line-height: 1.4;
  overflow-wrap: break-word;
}

.outsource-icon {
  font-size: 14px;
  line-height: 1;
  flex-shrink: 0;
  font-weight: 600;
  margin-left: 4px;
}

.outsource-cost {
  font-size: 12px;
  line-height: 1;
  flex-shrink: 0;
  font-weight: 600;
  margin-left: 4px;
  white-space: nowrap;
}

.attributes-panel h3 {
  margin: 0 0 15px 0;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2px;
  padding: 2px 0;
}

.setting-label {
  font-size: 13px;
  color: #606266;
  margin-right: 10px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
  padding: 4px 0;
}

.stat-label {
  font-size: 13px;
  color: #606266;
}

.stat-value {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
}

.attributes-panel .el-button {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 0 !important;
}

.attributes-panel .el-button .el-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

.attributes-panel .el-button span {
  flex: 1;
  text-align: left;
}

.modification-status {
  margin-bottom: 15px;
}

.modified-items-list {
  max-height: 200px;
  overflow-y: auto;
  padding: 8px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.modified-item {
  padding: 6px 8px;
  margin-bottom: 6px;
  background-color: #fff;
  border-radius: 4px;
  font-size: 12px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.modified-item:last-child {
  margin-bottom: 0;
}

.modified-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.field-change {
  color: #606266;
  font-size: 11px;
}

.no-modifications {
  padding: 8px 0;
  text-align: center;
}
</style>
