<template>
  <PhoenixPage title="年度计划排布" :attributes-expanded="attributesExpanded" :attributes-width="320" config-key="plan-schedule"
    @update:attributes-expanded="attributesExpanded = $event">
    <template #titleCenter>
      <div class="header-toolbar">
        <div class="year-selector-group">
          <el-button size="small" @click="handleYearDecrease" title="上一年">
            <el-icon>
              <ArrowLeft />
            </el-icon>
          </el-button>
          <el-select v-model="currentYear" placeholder="选择年份" style="width: 120px;" @change="handleYearChange">
            <el-option v-for="year in yearOptions" :key="year" :label="year + '年'" :value="year" />
          </el-select>
          <el-button size="small" @click="handleYearIncrease" title="下一年">
            <el-icon>
              <ArrowRight />
            </el-icon>
          </el-button>
        </div>
        <el-select v-model="filters.status" placeholder="计划状态" clearable style="width: 120px; margin-right: 10px; margin-left: 10px;" @change="handleFilterChange">
          <el-option label="未开始" value="未开始" />
          <el-option label="进行中" value="进行中" />
          <el-option label="已完成" value="已完成" />
          <el-option label="已取消" value="已取消" />
        </el-select>
      </div>
    </template>

    <template #titleActions>
      <span v-if="viewMode === 'timeline'" class="config-label">表格宽度(px)</span>
      <el-input-number 
        v-if="viewMode === 'timeline'"
        v-model="tableWidth" 
        :min="MIN_TABLE_WIDTH" 
        :max="5000" 
        :step="50" 
        size="small"
        style="width: 120px; margin-right: 10px;"
        @change="handleTableWidthChange"
      />
      <el-button-group style="margin-right: 10px;">
        <el-button :type="viewMode === 'timeline' ? 'primary' : 'default'" size="small" @click="viewMode = 'timeline'" title="时间轴视图">
          <el-icon>
            <Grid />
          </el-icon>
          时间轴
        </el-button>
        <el-button :type="viewMode === 'list' ? 'primary' : 'default'" size="small" @click="viewMode = 'list'" title="列表视图">
          <el-icon>
            <List />
          </el-icon>
          列表
        </el-button>
      </el-button-group>
      <el-button v-if="hasPermission('plan.view')" type="default" size="small" @click="handleRefresh" title="刷新">
        <el-icon>
          <Refresh />
        </el-icon>
        刷新
      </el-button>
      <el-button v-if="hasPermission('plan.save')" type="success" @click="handleImport">
        <el-icon>
          <Upload />
        </el-icon>
        导入计划
      </el-button>
      <el-button v-if="hasPermission('plan.save')" type="warning" @click="handleAutoArrange" :disabled="filteredPlans.length === 0">
        <el-icon>
          <Sort />
        </el-icon>
        自动排列
      </el-button>
      <el-button v-if="hasPermission('plan.save')" type="primary" @click="handleAdd">
        <el-icon>
          <Plus />
        </el-icon>
        添加计划
      </el-button>
    </template>

    <template #main>
      <!-- 时间轴视图 -->
      <div v-if="viewMode === 'timeline'" class="plan-schedule-container" ref="containerRef" v-loading="loading" :style="containerStyle">
        <!-- 使用table布局确保对齐 -->
        <table class="timeline-table" :class="{ 'scrollable': needsHorizontalScroll, 'resizing': isResizing }" :style="tableStyle" cellspacing="0" cellpadding="0">
              <colgroup>
                <col :style="leftColumnStyle" />
                <col :style="timelineColumnStyle" />
              </colgroup>
              <!-- 时间刻度表头 -->
              <thead class="timeline-header">
                <tr>
                  <th class="plan-name-header" :style="leftColumnStyle">
                    <span>计划名称</span>
                    <div class="resize-handle" @mousedown="handleResizeStart"></div>
                  </th>
                  <th class="timeline-header-cell" ref="timelineHeaderRef" :style="timelineColumnStyle">
                    <div class="timeline-months">
                      <div v-for="month in months" :key="month.value" class="timeline-month" :style="{ width: monthWidth + '%' }">
                        <div class="month-label">{{ month.label }}</div>
                        <div class="month-periods">
                          <div class="period-cell"></div>
                          <div class="period-cell"></div>
                          <div class="period-cell"></div>
                        </div>
                      </div>
                    </div>
                  </th>
                </tr>
              </thead>
              <!-- 计划条块区域（可滚动） -->
              <tbody class="timeline-body" ref="timelineBodyRef" @dragover="handleDragOver" @drop.prevent>
                <tr v-for="plan in filteredPlans" :key="plan.id" class="plan-row">
                  <td class="plan-name-cell" :style="leftColumnStyle">
                    <span>{{ plan.name }}</span>
                    <el-tag v-if="plan.functionId && isYearMismatch(plan)" type="danger" size="small" style="margin-left: 8px;">年份不一致</el-tag>
                  </td>
                  <td class="plan-timeline-cell" :style="timelineColumnStyle">
                    <!-- 简化的时间轴容器 -->
                    <div class="timeline-cell-wrapper">
                      <!-- 上中下旬分隔线背景 -->
                      <div class="period-grid">
                        <div v-for="month in months" :key="month.value" class="period-grid-month" :style="{ width: monthWidth + '%' }">
                          <div class="period-grid-line"></div>
                          <div class="period-grid-line"></div>
                        </div>
                      </div>
                      <!-- 计划条 -->
                      <div 
                        class="plan-bar" 
                        :style="getPlanBarStyle(plan)"
                        :draggable="canPlanSave"
                        @dragstart="handleDragStart(plan, $event)"
                        @dragend="handleDragEnd"
                        @dblclick="canPlanSave && handleEditPlan(plan)">
                        <div class="plan-bar-content">
                          <span class="plan-start-date">{{ formatDate(plan.startDate) }}</span>
                          <span class="plan-person-months" v-if="getPlanPersonMonths(plan)">{{ getPlanPersonMonths(plan) }}人月</span>
                          <span class="plan-end-date">{{ formatDate(plan.endDate) }}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
                <tr v-if="filteredPlans.length === 0">
                  <td colspan="2" class="empty-timeline">
                    <el-empty description="暂无计划，点击添加计划开始" />
                  </td>
                </tr>
              </tbody>
            </table>
      </div>
      
      <!-- 列表视图 -->
      <div v-else class="plan-list-container" v-loading="loading">
        <el-table :data="filteredPlans" stripe style="width: 100%" empty-text="暂无计划，点击添加计划开始">
          <el-table-column prop="name" label="计划名称" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span>{{ row.name }}</span>
              <el-tag v-if="row.functionId && isYearMismatch(row)" type="danger" size="small" style="margin-left: 8px;">年份不一致</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="startDate" label="开始时间" width="120">
            <template #default="{ row }">
              {{ row.startDate }}
            </template>
          </el-table-column>
          <el-table-column prop="endDate" label="结束时间" width="120">
            <template #default="{ row }">
              {{ row.endDate }}
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="getStatusTagType(row.status)" size="small">{{ row.status || '未开始' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="functionName" label="关联功能" min-width="150" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.functionName || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="targetYear" label="目标年份" width="100">
            <template #default="{ row }">
              <span v-if="getPlanTargetYear(row)">{{ getPlanTargetYear(row) }}年</span>
              <span v-else style="color: #909399;">-</span>
            </template>
          </el-table-column>
          <el-table-column prop="evaluator" label="评估人" width="100">
            <template #default="{ row }">
              <span v-if="getPlanEvaluator(row)">{{ getPlanEvaluator(row) }}</span>
              <span v-else style="color: #909399;">-</span>
            </template>
          </el-table-column>
          <el-table-column prop="remark" label="备注" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.remark || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button v-if="hasPermission('plan.save')" type="primary" link size="small" @click="handleEditPlan(row)">编辑</el-button>
              <el-button v-if="hasPermission('plan.save')" type="danger" link size="small" @click="handleDeletePlan(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </template>

    <template #attributes="{ toggleSection, isSectionExpanded }">
      <div class="attributes-panel">
        <!-- 筛选条件 -->
        <div class="attributes-section collapsible-section">
          <div class="section-header" @click="toggleSection('filters')">
            <h3>筛选条件</h3>
            <el-icon class="collapse-icon" :class="{ 'expanded': isSectionExpanded('filters', true) }">
              <ArrowDown />
            </el-icon>
          </div>
          <div class="section-content" v-show="isSectionExpanded('filters', true)">
            <!-- 功能筛选 -->
            <div class="filter-control-group">
              <div class="filter-control-label">关联功能：</div>
              <el-select v-model="filters.functionId" placeholder="选择功能" clearable @change="handleFilterChange" class="filter-select">
                <el-option v-for="func in functionOptions" :key="func.id" :label="func.function" :value="func.id" />
              </el-select>
            </div>
          </div>
        </div>

        <el-divider />

        <!-- 数据统计 -->
        <div class="attributes-section collapsible-section">
          <div class="section-header" @click="toggleSection('stats')">
            <h3>数据统计</h3>
            <el-icon class="collapse-icon" :class="{ 'expanded': isSectionExpanded('stats', true) }">
              <ArrowDown />
            </el-icon>
          </div>
          <div class="section-content" v-show="isSectionExpanded('stats', true)">
            <div class="stat-item">
              <span class="stat-label">总计划数：</span>
              <span class="stat-value">{{ plans.length }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">当前显示：</span>
              <span class="stat-value">{{ filteredPlans.length }}</span>
            </div>
          </div>
        </div>

        <el-divider />

        <!-- 变更日志 -->
        <div class="attributes-section" v-if="changeLogs.length > 0">
          <div class="section-header">
            <h3>变更日志</h3>
          </div>
          <div class="section-content">
            <div class="change-logs">
              <div v-for="log in changeLogs" :key="log.planId" class="change-log-item">
                <div class="change-log-header">
                  <div class="change-log-title">
                    <span class="plan-name">{{ log.planName }}</span>
                    <el-tag 
                      :type="getTagType(log.tag)" 
                      size="small" 
                      class="change-tag"
                    >
                      {{ log.tag }}
                    </el-tag>
                  </div>
                  <span class="change-time">{{ formatChangeTime(log.changeTime) }}</span>
                </div>
                <div class="change-details">
                  <div v-for="change in log.changes" :key="change.field" class="change-detail-item">
                    <span class="field-name">{{ getFieldName(change.field) }}：</span>
                    <span class="old-value">{{ formatChangeValue(change.field, change.oldValue) }}</span>
                    <el-icon class="arrow-icon"><ArrowRight /></el-icon>
                    <span class="new-value">{{ formatChangeValue(change.field, change.newValue) }}</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="change-actions">
              <el-button 
                v-if="hasPermission('plan.saveChanges')"
                type="primary" 
                size="default" 
                class="change-action-button"
                :loading="savingChanges"
                @click="handleSaveChanges"
              >
                <el-icon style="margin-right: 4px;">
                  <Upload />
                </el-icon>
                保存变更
              </el-button>
              <el-button 
                v-if="hasPermission('plan.save')"
                type="danger" 
                size="default" 
                class="change-action-button"
                @click="handleDiscardChanges"
              >
                <el-icon style="margin-right: 4px;">
                  <RefreshLeft />
                </el-icon>
                放弃变更
              </el-button>
            </div>
          </div>
        </div>

        <el-divider v-if="changeLogs.length > 0" />

        <!-- 历史变更记录 -->
        <div class="attributes-section collapsible-section">
          <div class="section-header" @click="toggleSection('history')">
            <h3>历史变更记录</h3>
            <el-icon class="collapse-icon" :class="{ 'expanded': isSectionExpanded('history', true) }">
              <ArrowDown />
            </el-icon>
          </div>
          <div class="section-content" v-show="isSectionExpanded('history', true)">
            <div v-if="historyLogs.length === 0" class="empty-history">
              <el-empty description="暂无历史变更记录" :image-size="80" />
            </div>
            <div v-else class="history-logs">
              <div v-for="log in historyLogs" :key="log.id" class="history-log-item">
                <div class="history-log-header">
                  <div class="history-log-title">
                    <span class="plan-name">{{ log.planName }}</span>
                    <el-tag 
                      :type="getTagType(log.tag)" 
                      size="small" 
                      class="change-tag"
                    >
                      {{ log.tag || '变更' }}
                    </el-tag>
                    <span class="change-user" v-if="log.changeUser">
                      <el-icon style="margin-right: 2px; font-size: 12px;"><User /></el-icon>
                      {{ log.changeUser }}
                    </span>
                  </div>
                  <span class="change-time">{{ formatChangeTime(log.changeTime) }}</span>
                </div>
                <div class="change-details">
                  <div v-for="change in log.changes" :key="change.field" class="change-detail-item">
                    <span class="field-name">{{ getFieldName(change.field) }}：</span>
                    <span class="old-value">{{ formatChangeValue(change.field, change.oldValue) }}</span>
                    <el-icon class="arrow-icon"><ArrowRight /></el-icon>
                    <span class="new-value">{{ formatChangeValue(change.field, change.newValue) }}</span>
                  </div>
                </div>
              </div>
            </div>
            <el-button 
              type="primary" 
              size="small" 
              style="width: 100%; margin-top: 12px;"
              :loading="loadingHistory"
              @click="handleLoadHistory"
            >
              <el-icon style="margin-right: 4px;">
                <Refresh />
              </el-icon>
              刷新历史记录
            </el-button>
          </div>
        </div>
      </div>
    </template>
  </PhoenixPage>

  <!-- 导入计划对话框 -->
  <el-dialog v-model="importDialogVisible" title="导入计划" width="800px">
    <div class="import-dialog-content">
      <div class="import-tips">
        <el-alert type="info" :closable="false" style="margin-bottom: 16px;">
          <template #title>
            <div>导入说明</div>
          </template>
          <template #default>
            <div style="font-size: 13px;">
              <p>• 选择要导入的功能，系统会根据人月数自动推荐计划时间</p>
              <p>• 一个功能ID只能有一个计划（如果已存在计划，将跳过）</p>
              <p>• 推荐规则：1人月 = 1个月计划时长</p>
            </div>
          </template>
        </el-alert>
      </div>

      <div class="import-filters">
        <el-select v-model="importFilters.targetYear" placeholder="选择目标年份" clearable style="width: 150px; margin-right: 10px;" @change="handleImportFilterChange">
          <el-option v-for="year in yearOptions" :key="year" :label="year + '年'" :value="year" />
        </el-select>
        <el-input v-model="importFilters.keyword" placeholder="搜索功能名称" clearable style="width: 200px;" @input="handleImportFilterChange" />
      </div>

      <el-table :data="importableFunctions" max-height="400" style="margin-top: 16px;" @selection-change="handleImportSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="function" label="功能名称" min-width="200" />
        <el-table-column prop="targetYear" label="目标年份" width="100" />
        <el-table-column prop="personMonths" label="人月数" width="100">
          <template #default="{ row }">
            <span>{{ row.personMonths ?? '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="推荐时长" width="120">
          <template #default="{ row }">
            <span>{{ getRecommendedDuration(row.personMonths) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="目标年份" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.targetYear === currentYear" type="success" size="small">{{ row.targetYear }}年</el-tag>
            <el-tag v-else type="danger" size="small">{{ row.targetYear }}年</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="已有计划" width="100">
          <template #default="{ row }">
            <el-tag v-if="hasPlanForFunction(row.id)" type="warning" size="small">已有计划</el-tag>
            <span v-else style="color: #909399;">-</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="import-summary" style="margin-top: 16px; padding: 12px; background-color: #f5f7fa; border-radius: 4px;">
        <div style="font-size: 13px; color: #606266;">
          <span>已选择：<strong>{{ selectedImportFunctions.length }}</strong> 个功能</span>
          <span style="margin-left: 20px;">可导入：<strong>{{ selectedImportFunctions.filter(f => !hasPlanForFunction(f.id)).length }}</strong> 个</span>
          <span style="margin-left: 20px;">已存在：<strong>{{ selectedImportFunctions.filter(f => hasPlanForFunction(f.id)).length }}</strong> 个</span>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button @click="importDialogVisible = false">取消</el-button>
      <el-button v-if="hasPermission('plan.save')" type="primary" @click="handleImportSubmit" :disabled="selectedImportFunctions.filter(f => !hasPlanForFunction(f.id)).length === 0">
        导入选中功能
      </el-button>
    </template>
  </el-dialog>

  <!-- 添加/编辑计划对话框 -->
  <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
    <el-form :model="formData" label-width="100px" :rules="formRules" ref="formRef">
      <el-form-item label="计划名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入计划名称" />
      </el-form-item>
      <el-form-item label="开始时间" prop="startDate">
        <el-date-picker v-model="formData.startDate" type="date" placeholder="选择开始时间" 
          format="YYYY-MM-DD" value-format="YYYY-MM-DD" style="width: 100%;" />
      </el-form-item>
      <el-form-item label="结束时间" prop="endDate">
        <el-date-picker v-model="formData.endDate" type="date" placeholder="选择结束时间" 
          format="YYYY-MM-DD" value-format="YYYY-MM-DD" style="width: 100%;" />
      </el-form-item>
      <el-form-item label="关联功能">
        <el-select v-model="formData.functionId" placeholder="选择关联功能" clearable filterable style="width: 100%;" @change="handleFunctionChange">
          <el-option v-for="func in functionOptions" :key="func.id" :label="func.function" :value="func.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="计划状态">
        <el-select v-model="formData.status" placeholder="选择状态" style="width: 100%;">
          <el-option label="未开始" value="未开始" />
          <el-option label="进行中" value="进行中" />
          <el-option label="已完成" value="已完成" />
          <el-option label="已取消" value="已取消" />
        </el-select>
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="formData.remark" type="textarea" :rows="3" placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button v-if="hasPermission('plan.save')" type="primary" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, nextTick, onUnmounted, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import { message } from '../utils/message';
import { Plus, Refresh, ArrowDown, Upload, Sort, List, Grid, ArrowLeft, ArrowRight, RefreshLeft, User } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { usePlanScheduleStore, type PlanItem } from '../stores/planScheduleStore';
import { useAuthStore } from '../stores/authStore';
import type { FunctionItem } from '../api/data';
import PhoenixPage from '../components/PhoenixPage.vue';
import { planScheduleApi } from '../api/planSchedule';
import { hasPermission } from '../utils/permission';

// 修改记录（预留功能，目前未使用）
// interface PlanModification {
//   planId: number;
//   originalPlan: PlanItem;
//   modifiedPlan: PlanItem;
//   changes: {
//     field: string;
//     oldValue: any;
//     newValue: any;
//   }[];
// }

const attributesExpanded = ref(true);
const functionStore = useFunctionStore();
const planScheduleStore = usePlanScheduleStore();
const authStore = useAuthStore();
const loading = ref(false);

// 权限检查 computed（避免在循环中重复调用函数）
const canPlanSave = computed(() => hasPermission('plan.save'));
const dialogVisible = ref(false);
const dialogTitle = ref('添加计划');
const editingPlanId = ref<number | null>(null);
const timelineHeaderRef = ref<HTMLElement | null>(null);
const timelineBodyRef = ref<HTMLElement | null>(null);
const containerRef = ref<HTMLElement | null>(null);
const draggedPlan = ref<PlanItem | null>(null);
const dragStartX = ref(0);
const dragOffsetX = ref(0); // 鼠标在计划条上的相对位置偏移量
const formRef = ref();

// 拖动优化：使用 requestAnimationFrame 节流
let rafId: number | null = null;
let pendingUpdate: { id: number; startDate: string; endDate: string } | null = null;
let lastUpdateTime = 0;
const UPDATE_THROTTLE_MS = 16; // 约 60fps

// 缓存计算结果
let cachedYearStart: Date | null = null;
let cachedYearEnd: Date | null = null;
let cachedYear: number | null = null;

// 变更日志相关
interface PlanChangeLog {
  planId: number;
  planName: string;
  originalPlan: PlanItem;
  modifiedPlan: PlanItem;
  changes: {
    field: string;
    oldValue: any;
    newValue: any;
  }[];
  changeTime: string;
  tag: '新增' | '删除' | '变更'; // 操作类型标签
}

const changeLogs = ref<PlanChangeLog[]>([]);
const originalPlans = ref<Map<number, PlanItem>>(new Map());
const savingChanges = ref(false);
const historyLogs = ref<any[]>([]);
const loadingHistory = ref(false);

// 从 store 获取状态
const currentYear = computed({
  get: () => planScheduleStore.currentYear,
  set: (value) => planScheduleStore.setCurrentYear(value),
});
const leftColumnWidth = computed({
  get: () => planScheduleStore.leftColumnWidth,
  set: (value) => planScheduleStore.setLeftColumnWidth(value),
});
const viewMode = computed({
  get: () => planScheduleStore.viewMode,
  set: (value) => planScheduleStore.setViewMode(value),
});
const tableWidth = computed({
  get: () => planScheduleStore.tableWidth,
  set: (value) => planScheduleStore.setTableWidth(value),
});
const plans = computed(() => planScheduleStore.plans);

// 响应式宽度管理
const containerWidth = ref(0);
const MIN_LEFT_COLUMN_WIDTH = 150; // 左侧列最小宽度
const MAX_LEFT_COLUMN_WIDTH = 500; // 左侧列最大宽度
const MIN_TIMELINE_WIDTH = 600; // 时间轴列最小宽度
const MIN_TABLE_WIDTH = computed(() => leftColumnWidth.value + MIN_TIMELINE_WIDTH); // 最小宽度：动态左侧列 + 800px (时间轴列)
const needsHorizontalScroll = computed(() => containerWidth.value > 0 && containerWidth.value < tableWidth.value);

// 容器固定宽度样式
const containerStyle = computed(() => {
  return {
    width: `${tableWidth.value}px`,
    minWidth: `${tableWidth.value}px`,
    maxWidth: `${tableWidth.value}px`,
  };
});

const tableStyle = computed(() => {
  // 始终使用固定宽度，而非自动宽度
  return {
    width: `${tableWidth.value}px`,
    minWidth: `${tableWidth.value}px`,
    maxWidth: `${tableWidth.value}px`,
  };
});

// 左侧列宽样式
const leftColumnStyle = computed(() => ({
  width: `${leftColumnWidth.value}px`,
  minWidth: `${leftColumnWidth.value}px`,
  maxWidth: `${leftColumnWidth.value}px`,
}));

// 时间轴列宽度（根据表格总宽度和左侧列宽度计算）
const timelineColumnWidth = computed(() => {
  const calculatedWidth = tableWidth.value - leftColumnWidth.value;
  // 确保时间轴列有最小宽度
  return Math.max(MIN_TIMELINE_WIDTH, calculatedWidth);
});

// 时间轴列样式
const timelineColumnStyle = computed(() => ({
  width: `${timelineColumnWidth.value}px`,
  minWidth: `${timelineColumnWidth.value}px`,
  maxWidth: `${timelineColumnWidth.value}px`,
}));

// 修改记录（预留功能，目前未使用）
// const modifications = ref<PlanModification[]>([]);
// const originalPlans = ref<Map<number, PlanItem>>(new Map());

// 导入相关
const importDialogVisible = ref(false);
const importFilters = ref({
  targetYear: undefined as number | undefined,
  keyword: '',
});
const selectedImportFunctions = ref<FunctionItem[]>([]);

// 筛选条件
const filters = ref({
  status: '',
  functionId: undefined as number | undefined,
});

// 表单数据
const formData = ref<Partial<PlanItem>>({
  name: '',
  startDate: '',
  endDate: '',
  functionId: undefined,
  status: '未开始',
  remark: '',
});

// 表单验证规则
const formRules = {
  name: [{ required: true, message: '请输入计划名称', trigger: 'blur' }],
  startDate: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endDate: [{ required: true, message: '请选择结束时间', trigger: 'change' }],
};

// 年份选项
const yearOptions = computed(() => {
  const current = new Date().getFullYear();
  const years = [];
  for (let i = current - 2; i <= current + 5; i++) {
    years.push(i);
  }
  return years;
});

// 月份数据
const months = computed(() => {
  const monthData = [];
  for (let i = 1; i <= 12; i++) {
    monthData.push({
      value: i,
      label: `${i}月`,
    });
  }
  return monthData;
});

// 月份宽度（每个月份占 1/12）
const monthWidth = computed(() => 100 / 12);

// 计算日期属于哪个旬（上旬1-10，中旬11-20，下旬21-31）
const getPeriod = (day: number): number => {
  if (day <= 10) return 0; // 上旬
  if (day <= 20) return 1; // 中旬
  return 2; // 下旬
};

// 计算日期在月份中的位置（0-2，表示上中下旬）
const getDatePosition = (date: Date): { month: number; period: number; dayInPeriod: number } => {
  const day = date.getDate();
  const period = getPeriod(day);
  const dayInPeriod = period === 0 ? day : (period === 1 ? day - 10 : day - 20);
  return {
    month: date.getMonth(),
    period,
    dayInPeriod,
  };
};

// 功能选项
const functionOptions = computed(() => {
  return functionStore.activeFunctionList.map(f => ({
    id: f.id!,
    function: f.function || '',
  }));
});

// 筛选后的计划
const filteredPlans = computed(() => {
  let result = plans.value.filter(plan => {
    const planYear = new Date(plan.startDate).getFullYear();
    return planYear === currentYear.value;
  });

  if (filters.value.status) {
    result = result.filter(plan => plan.status === filters.value.status);
  }

  if (filters.value.functionId) {
    result = result.filter(plan => plan.functionId === filters.value.functionId);
  }

  return result;
});

// 计算计划条块样式（基于上中下旬）
const getPlanBarStyle = (plan: PlanItem) => {
  try {
    // 确保日期字符串格式正确（YYYY-MM-DD）
    const startDateStr = plan.startDate.includes('T') ? plan.startDate.split('T')[0] : plan.startDate;
    const endDateStr = plan.endDate.includes('T') ? plan.endDate.split('T')[0] : plan.endDate;
    
    const start = new Date(startDateStr + 'T00:00:00');
    const end = new Date(endDateStr + 'T23:59:59');
    
    // 验证日期是否有效
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      console.warn('Invalid date:', plan.startDate, plan.endDate);
      return {
        left: '0%',
        width: '0%',
        backgroundColor: '#909399',
      };
    }
    
    // 确保日期在当前年份
    const startYear = start.getFullYear();
    const endYear = end.getFullYear();
    
    // 如果年份不匹配，调整到当前年份
    if (startYear !== currentYear.value) {
      start.setFullYear(currentYear.value);
    }
    if (endYear !== currentYear.value) {
      end.setFullYear(currentYear.value);
    }
    
    // 计算开始位置（月份 + 旬）
    const startPos = getDatePosition(start);
    const endPos = getDatePosition(end);
    
    // 计算总旬数（12个月 * 3旬 = 36旬）
    const totalPeriods = 36;
    
    // 计算开始旬的位置（从年初开始，month 是 0-11）
    const startPeriodIndex = startPos.month * 3 + startPos.period;
    
    // 计算结束旬的位置
    const endPeriodIndex = endPos.month * 3 + endPos.period;
    
    // 计算持续旬数（至少1旬）
    const durationPeriods = Math.max(1, endPeriodIndex - startPeriodIndex + 1);
    
    // 计算百分比位置
    const left = Math.max(0, Math.min(100, (startPeriodIndex / totalPeriods) * 100));
    const width = Math.max(2.78, Math.min(100, (durationPeriods / totalPeriods) * 100)); // 至少1旬的宽度（2.78%）

    // 根据状态设置颜色（使用更鲜明的颜色）
    const colors: Record<string, string> = {
      '未开始': '#909399',
      '进行中': '#409eff',
      '已完成': '#67c23a',
      '已取消': '#f56c6c',
    };

    const bgColor = colors[plan.status || '未开始'] || '#909399';

    return {
      left: `${left}%`,
      width: `${width}%`,
      backgroundColor: bgColor,
      opacity: 1, /* 确保完全不透明 */
    };
  } catch (error) {
    console.error('Error calculating plan bar style:', error, plan);
    return {
      left: '0%',
      width: '0%',
      backgroundColor: '#909399',
    };
  }
};

// 格式化日期
const formatDate = (dateStr: string) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return `${date.getMonth() + 1}/${date.getDate()}`;
};

// 表格宽度变化
const handleTableWidthChange = () => {
  // Pinia 会自动持久化，无需手动保存
};

// 年份变化
const handleYearChange = () => {
  // Pinia 会自动持久化，无需手动保存
};

// 年份减少（上一年）
const handleYearDecrease = () => {
  const minYear = Math.min(...yearOptions.value);
  if (currentYear.value > minYear) {
    currentYear.value--;
    handleYearChange();
  } else {
    message.warning(`已是最早年份（${minYear}年）`);
  }
};

// 年份增加（下一年）
const handleYearIncrease = () => {
  const maxYear = Math.max(...yearOptions.value);
  if (currentYear.value < maxYear) {
    currentYear.value++;
    handleYearChange();
  } else {
    message.warning(`已是最新年份（${maxYear}年）`);
  }
};

// 筛选变化
const handleFilterChange = () => {
  // 筛选逻辑已在 computed 中处理
};

// 刷新
const handleRefresh = async () => {
  // 保存当前的视图模式，确保刷新后不会被覆盖
  const currentViewMode = planScheduleStore.viewMode;
  
  try {
    // 从数据库重新加载数据
    loading.value = true;
    const res = await planScheduleApi.loadPlanSchedule();
    
    if (res.data.code === 200 && res.data.data) {
      const backendData = res.data.data;
      
      // 过滤掉已逻辑删除的记录（deletedAt 有值的记录）
      const validPlans = (backendData.plans || []).filter((plan: any) => {
        // 如果计划有 deletedAt 字段且不为 null/undefined，则过滤掉
        return plan.deletedAt === null || plan.deletedAt === undefined;
      });
      
      // 更新 store 中的数据
      planScheduleStore.setPlans(validPlans);
      if (backendData.lastPlanId !== undefined) {
        planScheduleStore.setLastPlanId(backendData.lastPlanId);
      }
      if (backendData.currentYear !== undefined) {
        planScheduleStore.setCurrentYear(backendData.currentYear);
      }
      if (backendData.leftColumnWidth !== undefined) {
        planScheduleStore.setLeftColumnWidth(backendData.leftColumnWidth);
      }
      // 刷新时不覆盖当前的 viewMode，保持用户当前选择的视图模式
      // if (backendData.viewMode !== undefined) {
      //   planScheduleStore.setViewMode(backendData.viewMode);
      // }
      // 恢复刷新前的视图模式
      planScheduleStore.setViewMode(currentViewMode);
      if (backendData.tableWidth !== undefined) {
        planScheduleStore.setTableWidth(backendData.tableWidth);
      }
      
      // 更新 localStorage（只保存未删除的记录）
      const storeData = {
        plans: validPlans,
        lastPlanId: backendData.lastPlanId || 0,
        currentYear: backendData.currentYear || planScheduleStore.currentYear,
        leftColumnWidth: backendData.leftColumnWidth || planScheduleStore.leftColumnWidth,
        viewMode: currentViewMode, // 保持刷新前的视图模式
        tableWidth: backendData.tableWidth || planScheduleStore.tableWidth,
      };
      localStorage.setItem('plan-schedule-store', JSON.stringify(storeData));
      
      // 清空变更日志（因为数据已从数据库重新加载）
      changeLogs.value = [];
      originalPlans.value.clear();
      
      // 等待 DOM 更新后同步列宽
      await nextTick();
      syncColumnWidths();
      
      message.success('已刷新');
    } else {
      // 如果数据库没有数据，尝试从旧版 localStorage 迁移数据
      planScheduleStore.initializeFromLegacyStorage();
      // 恢复刷新前的视图模式
      planScheduleStore.setViewMode(currentViewMode);
      message.success('已刷新');
    }
  } catch (error: any) {
    console.error('刷新失败:', error);
    // 如果刷新失败，尝试从旧版 localStorage 迁移数据
    planScheduleStore.initializeFromLegacyStorage();
    // 恢复刷新前的视图模式
    planScheduleStore.setViewMode(currentViewMode);
    message.warning('刷新失败，已从本地存储加载数据');
  } finally {
    loading.value = false;
  }
};

// 添加计划
const handleAdd = () => {
  editingPlanId.value = null;
  dialogTitle.value = '添加计划';
  formData.value = {
    name: '',
    startDate: `${currentYear.value}-01-01`,
    endDate: `${currentYear.value}-12-31`,
    functionId: undefined,
    status: '未开始',
    remark: '',
  };
  dialogVisible.value = true;
};

// 编辑计划
const handleEditPlan = (plan: PlanItem) => {
  editingPlanId.value = plan.id;
  dialogTitle.value = '编辑计划';
  formData.value = {
    name: plan.name,
    startDate: plan.startDate,
    endDate: plan.endDate,
    functionId: plan.functionId,
    status: plan.status || '未开始',
    remark: plan.remark || '',
  };
  
  // 保存原始计划信息（用于生成变更日志）
  if (!originalPlans.value.has(plan.id)) {
    originalPlans.value.set(plan.id, { ...plan });
  }
  
  dialogVisible.value = true;
};

// 删除计划
const handleDeletePlan = async (plan: PlanItem) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除计划"${plan.name}"吗？此操作不可恢复。`,
      '确认删除',
      {
        type: 'warning',
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
      }
    );

    // 保存原始计划信息，用于生成变更日志和恢复
    const originalPlan = { ...plan };
    
    // 保存到原始计划映射中（用于恢复）
    if (!originalPlans.value.has(plan.id)) {
      originalPlans.value.set(plan.id, originalPlan);
    }
    
    const success = planScheduleStore.deletePlan(plan.id);
    if (success) {
      // 生成删除操作的变更日志
      const changeLog: PlanChangeLog = {
        planId: originalPlan.id,
        planName: originalPlan.name || '未命名计划',
        originalPlan: originalPlan,
        modifiedPlan: {
          id: originalPlan.id,
          name: '',
          startDate: '',
          endDate: '',
          status: '已删除',
        } as PlanItem, // 删除后的状态为空
        changes: [
          {
            field: 'name',
            oldValue: originalPlan.name,
            newValue: '',
          },
          {
            field: 'startDate',
            oldValue: originalPlan.startDate,
            newValue: '',
          },
          {
            field: 'endDate',
            oldValue: originalPlan.endDate,
            newValue: '',
          },
        ],
        changeTime: new Date().toISOString(),
        tag: '删除', // 删除操作标记为删除
      };
      
      // 添加到变更日志列表（不立即保存到数据库）
      changeLogs.value.push(changeLog);
      
      // 更新 localStorage（删除操作后立即更新，避免刷新时加载旧数据）
      const storeData = {
        plans: planScheduleStore.plans,
        lastPlanId: planScheduleStore.lastPlanId,
        currentYear: planScheduleStore.currentYear,
        leftColumnWidth: planScheduleStore.leftColumnWidth,
        viewMode: planScheduleStore.viewMode,
        tableWidth: planScheduleStore.tableWidth,
      };
      localStorage.setItem('plan-schedule-store', JSON.stringify(storeData));
      
      message.success('计划已删除，请点击"保存变更"按钮保存到数据库');
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除计划失败:', error);
    }
  }
};

// 获取状态标签类型
const getStatusTagType = (status: string | undefined): string => {
  const statusMap: Record<string, string> = {
    '未开始': 'info',
    '进行中': 'warning',
    '已完成': 'success',
    '已取消': 'danger',
  };
  return statusMap[status || '未开始'] || 'info';
};

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return;

  await formRef.value.validate((valid: boolean) => {
    if (!valid) return;

    const startDate = new Date(formData.value.startDate!);
    const endDate = new Date(formData.value.endDate!);

    if (endDate < startDate) {
      message.error('结束时间不能早于开始时间');
      return;
    }

    const func = functionOptions.value.find(f => f.id === formData.value.functionId);
    // 如果有关联功能，使用功能名称；否则使用输入的名称
    const planName = func?.function || formData.value.name!;
    
    // 从关联功能中获取 targetYear 和 developGroup
    const relatedFunc = formData.value.functionId ? functionStore.activeFunctionList.find(f => f.id === formData.value.functionId) : null;
    const targetYear = relatedFunc?.targetYear;
    const developGroup = relatedFunc?.developGroup;

    if (editingPlanId.value) {
      // 编辑
      const planId = editingPlanId.value;
      const originalPlan = originalPlans.value.get(planId) || planScheduleStore.plans.find(p => p.id === planId);
      
      // 如果还没有保存原始计划，先保存
      if (!originalPlans.value.has(planId) && originalPlan) {
        originalPlans.value.set(planId, { ...originalPlan });
      }
      
      const updatedPlan = planScheduleStore.updatePlan(planId, {
        name: planName,
        startDate: formData.value.startDate!,
        endDate: formData.value.endDate!,
        functionId: formData.value.functionId,
        functionName: func?.function,
        targetYear: targetYear,
        developGroup: developGroup,
        status: formData.value.status || '未开始',
        remark: formData.value.remark,
      });
      
      if (updatedPlan && originalPlan) {
        // 生成变更日志
        const changes: { field: string; oldValue: any; newValue: any }[] = [];
        
        // 比较所有字段的变更
        if (originalPlan.name !== updatedPlan.name) {
          changes.push({
            field: 'name',
            oldValue: originalPlan.name,
            newValue: updatedPlan.name,
          });
        }
        if (originalPlan.startDate !== updatedPlan.startDate) {
          changes.push({
            field: 'startDate',
            oldValue: originalPlan.startDate,
            newValue: updatedPlan.startDate,
          });
        }
        if (originalPlan.endDate !== updatedPlan.endDate) {
          changes.push({
            field: 'endDate',
            oldValue: originalPlan.endDate,
            newValue: updatedPlan.endDate,
          });
        }
        if (originalPlan.status !== updatedPlan.status) {
          changes.push({
            field: 'status',
            oldValue: originalPlan.status,
            newValue: updatedPlan.status,
          });
        }
        if (originalPlan.remark !== updatedPlan.remark) {
          changes.push({
            field: 'remark',
            oldValue: originalPlan.remark,
            newValue: updatedPlan.remark,
          });
        }
        if (originalPlan.functionId !== updatedPlan.functionId) {
          changes.push({
            field: 'functionId',
            oldValue: originalPlan.functionId,
            newValue: updatedPlan.functionId,
          });
        }
        
        // 如果有变更，生成变更日志
        if (changes.length > 0) {
          const changeLog: PlanChangeLog = {
            planId: updatedPlan.id,
            planName: updatedPlan.name || '未命名计划',
            originalPlan: { ...originalPlan },
            modifiedPlan: { ...updatedPlan },
            changes,
            changeTime: new Date().toISOString(),
            tag: '变更', // 编辑操作标记为变更
          };
          
          // 查找是否已有该计划的变更日志
          const existingLogIndex = changeLogs.value.findIndex(log => log.planId === planId);
          
          if (existingLogIndex >= 0) {
            // 更新现有日志
            changeLogs.value[existingLogIndex] = changeLog;
          } else {
            // 添加新日志
            changeLogs.value.push(changeLog);
          }
        }
        
        message.success('计划更新成功，请点击"保存变更"按钮保存到数据库');
      } else {
        message.success('计划更新成功');
      }
    } else {
      // 添加
      const newPlan = planScheduleStore.addPlan({
        name: planName,
        startDate: formData.value.startDate!,
        endDate: formData.value.endDate!,
        functionId: formData.value.functionId,
        functionName: func?.function,
        targetYear: targetYear,
        developGroup: developGroup,
        status: formData.value.status || '未开始',
        remark: formData.value.remark,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      
      // 为添加的计划生成变更日志
      if (newPlan) {
        const changeLog: PlanChangeLog = {
          planId: newPlan.id,
          planName: newPlan.name || '未命名计划',
          originalPlan: {
            id: newPlan.id,
            name: '',
            startDate: '',
            endDate: '',
            status: '未开始',
          } as PlanItem, // 原始状态为空（新增）
          modifiedPlan: { ...newPlan },
          changes: [
            {
              field: 'name',
              oldValue: '',
              newValue: newPlan.name,
            },
            {
              field: 'startDate',
              oldValue: '',
              newValue: newPlan.startDate,
            },
            {
              field: 'endDate',
              oldValue: '',
              newValue: newPlan.endDate,
            },
          ],
          changeTime: new Date().toISOString(),
          tag: '新增', // 添加操作标记为新增
        };
        
        // 添加到变更日志列表
        changeLogs.value.push(changeLog);
      }
      
      message.success('计划添加成功');
    }

    dialogVisible.value = false;
  });
};

// 计算鼠标位置对应的日期（对齐到旬）
const calculateDateFromPosition = (x: number, cellWidth: number): { startDate: Date; endDate: Date } => {
  const percentage = Math.max(0, Math.min(100, (x / cellWidth) * 100));
  
  // 计算新的开始日期（基于36个旬）
  const totalPeriods = 36; // 12个月 * 3旬
  const periodIndex = Math.floor((percentage / 100) * totalPeriods);
  const clampedPeriodIndex = Math.max(0, Math.min(totalPeriods - 1, periodIndex));
  
  // 计算月份和旬
  const month = Math.floor(clampedPeriodIndex / 3);
  const period = clampedPeriodIndex % 3;
  
  // 计算该旬的开始日期（上旬1日，中旬11日，下旬21日）
  const day = period === 0 ? 1 : (period === 1 ? 11 : 21);
  const newStartDate = new Date(currentYear.value, month, day);
  
  return { startDate: newStartDate, endDate: newStartDate };
};

// 拖动开始
const handleDragStart = (plan: PlanItem, event: DragEvent) => {
  draggedPlan.value = plan;
  dragStartX.value = event.clientX;
  
  // 记录鼠标在计划条上的相对位置偏移量
  const planBar = event.target as HTMLElement;
  const planBarRect = planBar.getBoundingClientRect();
  dragOffsetX.value = event.clientX - planBarRect.left;
  
  // 保存原始值（如果还没有保存）
  if (!originalPlans.value.has(plan.id)) {
    originalPlans.value.set(plan.id, { ...plan });
  }
  
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
  }
};

// 执行实际的更新操作（节流后）
const performDragUpdate = () => {
  if (!pendingUpdate || !draggedPlan.value) {
    rafId = null;
    return;
  }

  const update = pendingUpdate;
  pendingUpdate = null;
  rafId = null;

  // 检查日期是否真的改变了
  const currentPlan = planScheduleStore.plans.find(p => p.id === update.id);
  if (currentPlan && currentPlan.startDate === update.startDate && currentPlan.endDate === update.endDate) {
    return; // 日期没有改变，跳过更新
  }

  // 更新计划
  planScheduleStore.updatePlan(update.id, {
    startDate: update.startDate,
    endDate: update.endDate,
  });

  // 记录变更日志
  recordPlanChange(update.id, update.startDate, update.endDate);
};

// 记录计划变更
const recordPlanChange = (planId: number, newStartDate: string, newEndDate: string) => {
  const originalPlan = originalPlans.value.get(planId);
  if (!originalPlan) return;

  const currentPlan = planScheduleStore.plans.find(p => p.id === planId);
  if (!currentPlan) return;

  // 检查是否有实际变更
  const hasChange = originalPlan.startDate !== newStartDate || originalPlan.endDate !== newEndDate;
  if (!hasChange) return;

  // 构建变更列表
  const changes: { field: string; oldValue: any; newValue: any }[] = [];
  
  if (originalPlan.startDate !== newStartDate) {
    changes.push({
      field: 'startDate',
      oldValue: originalPlan.startDate,
      newValue: newStartDate,
    });
  }
  
  if (originalPlan.endDate !== newEndDate) {
    changes.push({
      field: 'endDate',
      oldValue: originalPlan.endDate,
      newValue: newEndDate,
    });
  }

  if (changes.length === 0) return;

  // 查找是否已有该计划的变更日志
  const existingLogIndex = changeLogs.value.findIndex(log => log.planId === planId);
  
  const changeLog: PlanChangeLog = {
    planId,
    planName: currentPlan.name || '未命名计划',
    originalPlan: { ...originalPlan },
    modifiedPlan: { ...currentPlan },
    changes,
    changeTime: new Date().toISOString(),
    tag: '变更', // 拖动操作标记为变更
  };

  if (existingLogIndex >= 0) {
    // 更新现有日志
    changeLogs.value[existingLogIndex] = changeLog;
  } else {
    // 添加新日志
    changeLogs.value.push(changeLog);
  }
};

// 拖动过程中（实时更新，使用节流优化）
const handleDragOver = (event: DragEvent) => {
  if (!draggedPlan.value) return;
  
  event.preventDefault();
  event.stopPropagation();
  
  // 找到时间轴单元格（从当前事件目标向上查找，或者从事件目标向上查找）
  const currentTarget = event.currentTarget as HTMLElement;
  const timelineCell = currentTarget?.parentElement?.closest('.plan-timeline-cell') as HTMLElement || 
                       (event.target as HTMLElement).closest('.plan-timeline-cell') as HTMLElement;
  if (!timelineCell) return;

  const cellRect = timelineCell.getBoundingClientRect();
  // 计算鼠标在时间轴单元格中的位置
  const mouseX = event.clientX - cellRect.left;
  // 使用鼠标位置减去偏移量，得到计划条新的开始位置
  const newStartX = mouseX - dragOffsetX.value;
  const cellWidth = cellRect.width;
  
  // 确保新位置在有效范围内（允许稍微超出边界，但会被后续逻辑限制）
  if (newStartX < -cellWidth || newStartX > cellWidth * 2) return;
  
  // 计算新的开始日期（基于计划条的开始位置，而不是鼠标位置）
  const clampedStartX = Math.max(0, Math.min(cellWidth, newStartX));
  const { startDate: newStartDate } = calculateDateFromPosition(clampedStartX, cellWidth);
  
  // 计算持续时间（保持原有的持续时间）
  const oldStart = new Date(draggedPlan.value.startDate);
  const oldEnd = new Date(draggedPlan.value.endDate);
  const duration = (oldEnd.getTime() - oldStart.getTime()) / (1000 * 60 * 60 * 24);

  // 计算新的结束日期
  const newEndDate = new Date(newStartDate.getTime() + duration * 24 * 60 * 60 * 1000);
  
  // 缓存年份边界日期（避免重复创建）
  if (cachedYear !== currentYear.value) {
    cachedYear = currentYear.value;
    cachedYearStart = new Date(currentYear.value, 0, 1);
    cachedYearEnd = new Date(currentYear.value, 11, 31);
  }
  const yearStart = cachedYearStart!;
  const yearEnd = cachedYearEnd!;
  
  // 确保结束日期不超过年底
  if (newEndDate > yearEnd) {
    newEndDate.setTime(yearEnd.getTime());
    // 如果结束日期被限制，需要调整开始日期
    const adjustedStartDate = new Date(newEndDate.getTime() - duration * 24 * 60 * 60 * 1000);
    if (adjustedStartDate >= yearStart) {
      newStartDate.setTime(adjustedStartDate.getTime());
    }
  }
  
  // 确保开始日期不早于年初
  if (newStartDate < yearStart) {
    newStartDate.setTime(yearStart.getTime());
    // 如果开始日期被限制，需要调整结束日期
    const adjustedEndDate = new Date(newStartDate.getTime() + duration * 24 * 60 * 60 * 1000);
    if (adjustedEndDate <= yearEnd) {
      newEndDate.setTime(adjustedEndDate.getTime());
    }
  }

  // 格式化日期
  const formatDateStr = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const newStartDateStr = formatDateStr(newStartDate);
  const newEndDateStr = formatDateStr(newEndDate);

  // 检查日期是否真的改变了
  if (draggedPlan.value.startDate === newStartDateStr && draggedPlan.value.endDate === newEndDateStr) {
    return; // 日期没有改变，跳过更新
  }

  // 保存待更新的数据
  pendingUpdate = {
    id: draggedPlan.value.id,
    startDate: newStartDateStr,
    endDate: newEndDateStr,
  };

  // 使用 requestAnimationFrame 节流更新
  const now = Date.now();
  if (now - lastUpdateTime >= UPDATE_THROTTLE_MS) {
    lastUpdateTime = now;
    if (rafId === null) {
      rafId = requestAnimationFrame(performDragUpdate);
    }
  }
};

// 拖动结束
const handleDragEnd = () => {
  if (!draggedPlan.value) return;
  
  // 取消待处理的更新
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  
  // 执行最后一次更新（如果有待处理的更新）
  if (pendingUpdate) {
    performDragUpdate();
  }
  
  // Pinia 会自动持久化，无需手动保存
  draggedPlan.value = null;
  pendingUpdate = null;
};

// 注意：以下函数为预留功能，目前未使用
// 更新修改记录
// const updateModification = (plan: PlanItem) => { ... }

// 接受修改
// const acceptModification = (modification: PlanModification) => { ... }

// 撤销修改
// const rejectModification = (modification: PlanModification) => { ... }

// 检查功能是否已有计划
const hasPlanForFunction = (functionId: number | undefined): boolean => {
  if (!functionId) return false;
  return planScheduleStore.hasPlanForFunction(functionId, currentYear.value);
};

// 检查计划年份和功能年份是否一致
const isYearMismatch = (plan: PlanItem): boolean => {
  if (!plan.functionId) return false;
  
  const func = functionStore.activeFunctionList.find(f => f.id === plan.functionId);
  if (!func || !func.targetYear) return false;
  
  const planYear = new Date(plan.startDate).getFullYear();
  return planYear !== func.targetYear;
};

// 获取计划的人月数
const getPlanPersonMonths = (plan: PlanItem): number | null => {
  if (!plan.functionId) return null;
  
  const func = functionStore.activeFunctionList.find(f => f.id === plan.functionId);
  if (!func || !func.personMonths) return null;
  
  const personMonths = typeof func.personMonths === 'string' ? parseFloat(func.personMonths) : func.personMonths;
  return isNaN(personMonths) || personMonths <= 0 ? null : personMonths;
};

// 获取计划的目标年份
const getPlanTargetYear = (plan: PlanItem): number | null => {
  if (!plan.functionId) return null;
  
  const func = functionStore.activeFunctionList.find(f => f.id === plan.functionId);
  return func?.targetYear || null;
};

// 获取计划的评估人
const getPlanEvaluator = (plan: PlanItem): string | null => {
  if (!plan.functionId) return null;
  
  const func = functionStore.activeFunctionList.find(f => f.id === plan.functionId);
  return func?.adoptedEvaluator || null;
};

// 根据人月数推荐计划时长（1人月 = 1个月）
const getRecommendedDuration = (personMonths: number | null | undefined): string => {
  if (!personMonths || personMonths <= 0) return '-';
  const months = Math.ceil(personMonths);
  if (months === 1) return '1个月';
  return `${months}个月`;
};

// 根据人月数计算计划日期
const calculatePlanDates = (personMonths: number | null | undefined, year: number): { startDate: string; endDate: string } => {
  const months = personMonths ? Math.ceil(personMonths) : 1;
  
  // 默认从年初开始
  const startDate = new Date(year, 0, 1);
  const endDate = new Date(year, months - 1, new Date(year, months, 0).getDate());
  
  const formatDateStr = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  
  return {
    startDate: formatDateStr(startDate),
    endDate: formatDateStr(endDate),
  };
};

// 可导入的功能列表
const importableFunctions = computed(() => {
  let functions = functionStore.activeFunctionList;
  
  // 默认只显示目标年份与当前年份一致的功能
  functions = functions.filter(f => f.targetYear === currentYear.value);
  
  // 按目标年份筛选（如果用户选择了其他年份，则显示该年份的功能，但导入时会检查）
  if (importFilters.value.targetYear && importFilters.value.targetYear !== currentYear.value) {
    functions = functions.filter(f => f.targetYear === importFilters.value.targetYear);
  }
  
  // 按关键词搜索
  if (importFilters.value.keyword) {
    const keyword = importFilters.value.keyword.toLowerCase();
    functions = functions.filter(f => f.function?.toLowerCase().includes(keyword));
  }
  
  return functions;
});

// 导入筛选变化
const handleImportFilterChange = () => {
  // 筛选逻辑已在 computed 中处理
};

// 导入选择变化
const handleImportSelectionChange = (selection: FunctionItem[]) => {
  selectedImportFunctions.value = selection;
};

// 打开导入对话框
const handleImport = () => {
  importDialogVisible.value = true;
  importFilters.value.targetYear = currentYear.value;
  importFilters.value.keyword = '';
  selectedImportFunctions.value = [];
};

// 提交导入
const handleImportSubmit = async () => {
  // 过滤：只导入目标年份与当前年份一致的功能
  const functionsToImport = selectedImportFunctions.value.filter(f => {
    // 检查年份是否一致
    if (f.targetYear !== currentYear.value) {
      return false;
    }
    // 检查是否已有计划
    return !hasPlanForFunction(f.id);
  });
  
  // 检查是否有年份不一致的功能
  const yearMismatchFunctions = selectedImportFunctions.value.filter(f => f.targetYear !== currentYear.value);
  
  if (functionsToImport.length === 0) {
    if (yearMismatchFunctions.length > 0) {
      message.warning(`所选功能的目标年份与当前年份（${currentYear.value}年）不一致，无法导入`);
    } else {
      message.warning('没有可导入的功能（所选功能都已存在计划）');
    }
    return;
  }
  
  let importedCount = 0;
  let skippedCount = 0;
  const importedPlans: PlanItem[] = []; // 记录导入的计划，用于生成变更日志
  
  for (const func of functionsToImport) {
    // 检查是否已有计划（再次确认）
    if (hasPlanForFunction(func.id)) {
      skippedCount++;
      continue;
    }
    
    // 确保年份一致
    if (func.targetYear !== currentYear.value) {
      skippedCount++;
      continue;
    }
    
    // 计算推荐日期
    const { startDate, endDate } = calculatePlanDates(func.personMonths, currentYear.value);
    
    // 创建计划（使用功能名称作为计划名称）
    const newPlan = planScheduleStore.addPlan({
      name: func.function || `功能 ${func.id}`, // 使用功能名称
      startDate,
      endDate,
      functionId: func.id,
      functionName: func.function,
      targetYear: func.targetYear,
      developGroup: func.developGroup,
      status: '未开始',
      remark: `从功能导入，人月数：${func.personMonths ?? '-'}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    
    if (newPlan) {
      importedPlans.push(newPlan);
    }
    
    importedCount++;
  }
  
  // 为导入的计划生成变更日志
  if (importedPlans.length > 0) {
    const changeTime = new Date().toISOString();
    for (const plan of importedPlans) {
      // 导入操作视为新增计划，记录所有字段
      const changeLog: PlanChangeLog = {
        planId: plan.id,
        planName: plan.name || '未命名计划',
        originalPlan: {
          id: plan.id,
          name: '',
          startDate: '',
          endDate: '',
          status: '未开始',
        } as PlanItem, // 原始状态为空（新增）
        modifiedPlan: { ...plan },
        changes: [
          {
            field: 'name',
            oldValue: '',
            newValue: plan.name,
          },
          {
            field: 'startDate',
            oldValue: '',
            newValue: plan.startDate,
          },
          {
            field: 'endDate',
            oldValue: '',
            newValue: plan.endDate,
          },
        ],
        changeTime,
        tag: '新增', // 导入操作标记为新增
      };
      
      // 添加到变更日志列表
      changeLogs.value.push(changeLog);
    }
  }
  
  // Pinia 会自动持久化，无需手动保存
  importDialogVisible.value = false;
  
  let successMessage = '';
  if (importedCount > 0) {
    successMessage = `成功导入 ${importedCount} 个计划`;
    if (skippedCount > 0) {
      successMessage += `，跳过 ${skippedCount} 个`;
    }
    if (yearMismatchFunctions.length > 0) {
      successMessage += `，${yearMismatchFunctions.length} 个功能年份不一致已过滤`;
    }
    message.success(successMessage);
  } else {
    if (yearMismatchFunctions.length > 0) {
      message.warning(`所选功能的目标年份与当前年份（${currentYear.value}年）不一致，无法导入`);
    } else {
      message.warning('没有成功导入任何计划');
    }
  }
};

// 关联功能变化时，自动更新计划名称
const handleFunctionChange = (functionId: number | undefined) => {
  if (functionId) {
    const func = functionOptions.value.find(f => f.id === functionId);
    if (func && func.function) {
      formData.value.name = func.function; // 自动使用功能名称
    }
  }
};

// 自动排列计划
const handleAutoArrange = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要自动排列当前年份（${currentYear.value}年）的所有计划吗？\n\n系统将根据人月数从年初开始连续排列所有计划。`,
      '确认自动排列',
      {
        type: 'warning',
        confirmButtonText: '确定排列',
        cancelButtonText: '取消',
      }
    );

    // 获取当前年份的所有计划
    const yearPlans = plans.value.filter(plan => {
      const planYear = new Date(plan.startDate).getFullYear();
      return planYear === currentYear.value;
    });

    if (yearPlans.length === 0) {
      message.warning('当前年份没有计划');
      return;
    }

    // 按人月数和targetYear处理
    const plansWithPersonMonths = yearPlans.map(plan => {
      let personMonths = 1; // 默认1人月
      let targetYear = currentYear.value; // 默认使用当前年份
      
      if (plan.functionId) {
        const func = functionStore.activeFunctionList.find(f => f.id === plan.functionId);
        if (func) {
          // 获取人月数
          if (func.personMonths) {
            personMonths = typeof func.personMonths === 'string' ? parseFloat(func.personMonths) : func.personMonths;
            if (isNaN(personMonths) || personMonths <= 0) {
              personMonths = 1;
            }
          }
          // 获取目标年份（如果功能有targetYear，使用功能的targetYear）
          if (func.targetYear) {
            targetYear = func.targetYear;
          }
        }
      }
      return { plan, personMonths, targetYear };
    });

    // 保存所有要排列的计划的原始状态（用于生成变更日志）
    plansWithPersonMonths.forEach(({ plan }) => {
      if (!originalPlans.value.has(plan.id)) {
        originalPlans.value.set(plan.id, { ...plan });
      }
    });

    // 按targetYear分组，然后按人月数降序排序
    plansWithPersonMonths.sort((a, b) => {
      // 先按targetYear排序
      if (a.targetYear !== b.targetYear) {
        return a.targetYear - b.targetYear;
      }
      // targetYear相同，按人月数降序排序
      return b.personMonths - a.personMonths;
    });

    // 只排列当前年份的计划，但根据targetYear来排列到对应年份
    // 从年初开始排列（使用当前年份）
    let currentDate = new Date(currentYear.value, 0, 1); // 当前年份的1月1日
    const yearEnd = new Date(currentYear.value, 11, 31); // 当前年份的12月31日

    plansWithPersonMonths.forEach(({ plan, personMonths, targetYear }) => {
      const months = Math.ceil(personMonths);
      
      // 计算结束日期（使用targetYear，但限制在当前年份范围内）
      const arrangeYear = targetYear === currentYear.value ? targetYear : currentYear.value;
      const arrangeStartDate = new Date(arrangeYear, currentDate.getMonth(), currentDate.getDate());
      const endDate = new Date(arrangeStartDate);
      endDate.setMonth(endDate.getMonth() + months);
      endDate.setDate(endDate.getDate() - 1); // 减去1天，因为开始日期也算一天

      // 确保不超过当前年份的年底
      if (endDate > yearEnd) {
        endDate.setTime(yearEnd.getTime());
      }
      
      // 确保开始日期不早于当前年份的年初
      if (arrangeStartDate < new Date(currentYear.value, 0, 1)) {
        arrangeStartDate.setTime(new Date(currentYear.value, 0, 1).getTime());
      }

      // 格式化日期
      const formatDateStr = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      // 更新计划（使用当前年份，但根据targetYear的逻辑排列）
      const index = plans.value.findIndex(p => p.id === plan.id);
      if (index !== -1) {
        // 如果有关联功能，确保名称和功能名称一致
        let planName = plan.name;
        if (plan.functionId) {
          const func = functionStore.activeFunctionList.find(f => f.id === plan.functionId);
          if (func && func.function) {
            planName = func.function;
          }
        }

        // 从关联功能中获取 targetYear 和 developGroup
        const func = plan.functionId ? functionStore.activeFunctionList.find(f => f.id === plan.functionId) : null;
        const targetYear = func?.targetYear ?? plan.targetYear;
        const developGroup = func?.developGroup ?? plan.developGroup;
        
        // 保存原始计划状态（如果还没有保存）
        const originalPlan = originalPlans.value.get(plan.id) || { ...plan };
        if (!originalPlans.value.has(plan.id)) {
          originalPlans.value.set(plan.id, originalPlan);
        }
        
        const newStartDateStr = formatDateStr(arrangeStartDate);
        const newEndDateStr = formatDateStr(endDate);
        
        // 更新计划
        const updatedPlan = planScheduleStore.updatePlan(plan.id, {
          name: planName,
          startDate: newStartDateStr,
          endDate: newEndDateStr,
          targetYear: targetYear,
          developGroup: developGroup,
        });
        
        // 检查是否有变更，如果有则生成变更日志
        if (updatedPlan) {
          const changes: { field: string; oldValue: any; newValue: any }[] = [];
          
          // 比较开始日期
          if (originalPlan.startDate !== newStartDateStr) {
            changes.push({
              field: 'startDate',
              oldValue: originalPlan.startDate,
              newValue: newStartDateStr,
            });
          }
          
          // 比较结束日期
          if (originalPlan.endDate !== newEndDateStr) {
            changes.push({
              field: 'endDate',
              oldValue: originalPlan.endDate,
              newValue: newEndDateStr,
            });
          }
          
          // 比较计划名称（如果有关联功能，名称可能会变化）
          if (originalPlan.name !== planName) {
            changes.push({
              field: 'name',
              oldValue: originalPlan.name,
              newValue: planName,
            });
          }
          
          // 如果有变更，生成变更日志
          if (changes.length > 0) {
            const changeLog: PlanChangeLog = {
              planId: updatedPlan.id,
              planName: updatedPlan.name || '未命名计划',
              originalPlan: { ...originalPlan },
              modifiedPlan: { ...updatedPlan },
              changes,
              changeTime: new Date().toISOString(),
              tag: '变更', // 自动排列操作标记为变更
            };
            
            // 查找是否已有该计划的变更日志
            const existingLogIndex = changeLogs.value.findIndex(log => log.planId === updatedPlan.id);
            
            if (existingLogIndex >= 0) {
              // 更新现有日志
              changeLogs.value[existingLogIndex] = changeLog;
            } else {
              // 添加新日志
              changeLogs.value.push(changeLog);
            }
            
            // 更新 originalPlans 映射，以便后续操作使用最新状态
            originalPlans.value.set(updatedPlan.id, { ...updatedPlan });
          }
        }
      }

      // 下一个计划的开始日期 = 当前计划的结束日期 + 1天
      currentDate = new Date(endDate);
      currentDate.setDate(currentDate.getDate() + 1);

      // 如果超过当前年份的年底，停止排列
      if (currentDate > yearEnd) {
        return;
      }
    });

    // Pinia 会自动持久化，无需手动保存
    message.success(`已自动排列 ${plansWithPersonMonths.length} 个计划`);
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('自动排列失败:', error);
    }
  }
};

// 同步滚动：时间轴头部和计划条区域
const syncScroll = () => {
  if (timelineHeaderRef.value && timelineBodyRef.value) {
    const bodyScrollLeft = timelineBodyRef.value.scrollLeft;
    const headerCell = timelineHeaderRef.value as HTMLElement;
    if (headerCell) {
      headerCell.scrollLeft = bodyScrollLeft;
    }
  }
};

// 同步表头和表体的列宽
const syncColumnWidths = () => {
  if (timelineHeaderRef.value && timelineBodyRef.value) {
    const headerCell = timelineHeaderRef.value as HTMLElement;
    const headerCellWidth = headerCell.offsetWidth;
    
    // 找到所有 plan-timeline-cell
    const timelineCells = timelineBodyRef.value.querySelectorAll('.plan-timeline-cell') as NodeListOf<HTMLElement>;
    timelineCells.forEach(cell => {
      cell.style.width = `${headerCellWidth}px`;
      cell.style.minWidth = `${headerCellWidth}px`;
      
      // 确保 period-grid 也有正确的宽度
      const periodGrid = cell.querySelector('.period-grid') as HTMLElement;
      if (periodGrid) {
        periodGrid.style.width = `${headerCellWidth}px`;
      }
    });
  }
};

// 更新容器宽度
const updateContainerWidth = () => {
  if (containerRef.value) {
    containerWidth.value = containerRef.value.offsetWidth;
  }
};

// ResizeObserver 实例
let resizeObserver: ResizeObserver | null = null;

// 窗口 resize 处理函数（需要命名以便移除监听器）
const handleResize = () => {
  updateContainerWidth();
  syncColumnWidths();
};

// 左侧列宽调整相关
const isResizing = ref(false);
const resizeStartX = ref(0);
const resizeStartWidth = ref(0);

// 开始调整列宽
const handleResizeStart = (event: MouseEvent) => {
  isResizing.value = true;
  resizeStartX.value = event.clientX;
  resizeStartWidth.value = leftColumnWidth.value;
  
  document.addEventListener('mousemove', handleResizeMove);
  document.addEventListener('mouseup', handleResizeEnd);
  event.preventDefault();
};

// 调整列宽过程中
const handleResizeMove = (event: MouseEvent) => {
  if (!isResizing.value) return;
  
  const deltaX = event.clientX - resizeStartX.value;
  const newWidth = Math.max(MIN_LEFT_COLUMN_WIDTH, Math.min(MAX_LEFT_COLUMN_WIDTH, resizeStartWidth.value + deltaX));
  leftColumnWidth.value = newWidth;
  
  // 同步更新列宽
  nextTick(() => {
    syncColumnWidths();
  });
};

// 结束调整列宽
const handleResizeEnd = () => {
  isResizing.value = false;
  document.removeEventListener('mousemove', handleResizeMove);
  document.removeEventListener('mouseup', handleResizeEnd);
  
  // Pinia 会自动持久化，无需手动保存
};

// 监听 filteredPlans 变化，同步列宽
watch(filteredPlans, () => {
  nextTick(() => {
    syncColumnWidths();
  });
}, { deep: true });

// 监听视图模式变化（Pinia 会自动持久化）
watch(viewMode, () => {
  // Pinia 会自动持久化，无需手动保存
});

// 格式化变更时间
const formatChangeTime = (timeStr: string): string => {
  const date = new Date(timeStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (seconds < 60) {
    return `${seconds}秒前`;
  } else if (minutes < 60) {
    return `${minutes}分钟前`;
  } else if (hours < 24) {
    return `${hours}小时前`;
  } else {
    return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
};

// 获取字段名称
const getFieldName = (field: string): string => {
  const fieldMap: Record<string, string> = {
    startDate: '开始日期',
    endDate: '结束日期',
    name: '计划名称',
    status: '状态',
    remark: '备注',
  };
  return fieldMap[field] || field;
};

// 格式化变更值
const formatChangeValue = (field: string, value: any): string => {
  if (field === 'startDate' || field === 'endDate') {
    if (!value) return '-';
    const date = new Date(value);
    return date.toLocaleDateString('zh-CN');
  }
  return value || '-';
};

// 获取当前用户名
const getCurrentUsername = (): string => {
  return authStore.user?.username || '未知用户';
};

// 获取标签类型（用于 el-tag 的 type 属性）
const getTagType = (tag: '新增' | '删除' | '变更' | undefined): string => {
  if (!tag) return 'info';
  switch (tag) {
    case '新增':
      return 'success';
    case '删除':
      return 'danger';
    case '变更':
      return 'warning';
    default:
      return 'info';
  }
};

// 保存变更
const handleSaveChanges = async () => {
  if (changeLogs.value.length === 0) {
    message.warning('没有待保存的变更');
    return;
  }

  try {
    savingChanges.value = true;
    
    // 获取当前用户名
    const currentUser = getCurrentUsername();
    
    // 准备变更日志数据
    const logsToSave = changeLogs.value.map(log => ({
      planId: log.planId,
      planName: log.planName,
      changes: log.changes,
      changeTime: log.changeTime,
      changeUser: currentUser,
      tag: log.tag, // 包含操作类型标签
    }));

    message.info(`正在保存 ${changeLogs.value.length} 条变更记录到数据库...`);

    // 1. 保存变更到数据库（更新计划数据）
    const dataToSave = {
      plans: planScheduleStore.plans,
      lastPlanId: planScheduleStore.lastPlanId,
      currentYear: planScheduleStore.currentYear,
      leftColumnWidth: planScheduleStore.leftColumnWidth,
      viewMode: planScheduleStore.viewMode,
      tableWidth: planScheduleStore.tableWidth,
    };

    const saveRes = await planScheduleApi.savePlanSchedule(dataToSave);
    
    if (saveRes.data.code !== 200) {
      message.error(saveRes.data.message || '保存计划数据失败');
      return;
    }

    // 2. 保存变更日志到数据库
    const logRes = await planScheduleApi.saveChangeLogs(logsToSave, currentUser);
    
    if (logRes.data.code === 200) {
      // 手动持久化 plans 和 lastPlanId 到 localStorage
      const storeData = {
        plans: planScheduleStore.plans,
        lastPlanId: planScheduleStore.lastPlanId,
        currentYear: planScheduleStore.currentYear,
        leftColumnWidth: planScheduleStore.leftColumnWidth,
        viewMode: planScheduleStore.viewMode,
        tableWidth: planScheduleStore.tableWidth,
      };
      localStorage.setItem('plan-schedule-store', JSON.stringify(storeData));
      
      message.success(`成功保存 ${changeLogs.value.length} 条变更记录`);
      // 清空变更日志和原始值记录
      changeLogs.value = [];
      originalPlans.value.clear();
      // 刷新历史记录
      await handleLoadHistory();
    } else {
      message.error(logRes.data.message || '保存变更日志失败');
    }
  } catch (error: any) {
    console.error('保存变更失败:', error);
    const errorMessage = error.response?.data?.message || error.message || '保存失败';
    message.error(`保存失败: ${errorMessage}`);
  } finally {
    savingChanges.value = false;
  }
};

// 放弃变更
const handleDiscardChanges = async () => {
  if (changeLogs.value.length === 0) {
    message.warning('没有待放弃的变更');
    return;
  }

  try {
    await ElMessageBox.confirm(
      `确定要放弃 ${changeLogs.value.length} 条变更记录吗？此操作将恢复所有计划到拖动前的状态。`,
      '确认放弃变更',
      {
        type: 'warning',
        confirmButtonText: '确定放弃',
        cancelButtonText: '取消',
      }
    );

    // 恢复所有变更的计划到原始状态
    for (const log of changeLogs.value) {
      const originalPlan = originalPlans.value.get(log.planId);
      if (originalPlan) {
        // 如果是删除操作，需要恢复计划
        if (log.tag === '删除') {
          planScheduleStore.addPlan({
            name: originalPlan.name,
            startDate: originalPlan.startDate,
            endDate: originalPlan.endDate,
            functionId: originalPlan.functionId,
            functionName: originalPlan.functionName,
            targetYear: originalPlan.targetYear,
            developGroup: originalPlan.developGroup,
            status: originalPlan.status,
            remark: originalPlan.remark,
            createdAt: originalPlan.createdAt,
            updatedAt: originalPlan.updatedAt,
          });
        } else if (log.tag === '新增') {
          // 如果是新增操作，需要删除计划
          planScheduleStore.deletePlan(log.planId);
        } else {
          // 如果是变更操作，恢复原始值
          planScheduleStore.updatePlan(log.planId, {
            startDate: originalPlan.startDate,
            endDate: originalPlan.endDate,
            name: originalPlan.name,
            status: originalPlan.status,
            remark: originalPlan.remark,
          });
        }
      }
    }

    // 手动持久化恢复后的状态到 localStorage
    const storeData = {
      plans: planScheduleStore.plans,
      lastPlanId: planScheduleStore.lastPlanId,
      currentYear: planScheduleStore.currentYear,
      leftColumnWidth: planScheduleStore.leftColumnWidth,
      viewMode: planScheduleStore.viewMode,
      tableWidth: planScheduleStore.tableWidth,
    };
    localStorage.setItem('plan-schedule-store', JSON.stringify(storeData));

    // 清空变更日志和原始值记录
    changeLogs.value = [];
    originalPlans.value.clear();
    
    message.success('已放弃所有变更');
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('放弃变更失败:', error);
    }
  }
};

// 加载历史变更记录
const handleLoadHistory = async () => {
  try {
    loadingHistory.value = true;
    const res = await planScheduleApi.getChangeLogs();
    
    if (res.data.code === 200 && res.data.data) {
      historyLogs.value = res.data.data;
    } else {
      message.warning(res.data.message || '获取历史变更记录失败');
    }
  } catch (error: any) {
    // 如果是网络错误（后端未运行），静默处理
    if (error.request && !error.response) {
      // 后端未运行，清空历史记录，不显示错误
      historyLogs.value = [];
      if (import.meta.env.DEV) {
        console.warn('后端服务未运行，无法加载历史变更记录');
      }
    } else {
      // 其他错误（如 401, 500 等），显示错误消息
      console.error('加载历史变更记录失败:', error);
      const errorMessage = error.response?.data?.message || error.message || '加载失败';
      message.error(`加载失败: ${errorMessage}`);
    }
  } finally {
    loadingHistory.value = false;
  }
};


// 初始化
onMounted(async () => {
  // 尝试从旧版 localStorage 迁移数据（如果存在）
  planScheduleStore.initializeFromLegacyStorage();
  
  // 尝试从 localStorage 加载 plans 和 lastPlanId（因为现在它们不会自动持久化）
  try {
    const storedData = localStorage.getItem('plan-schedule-store');
    if (storedData) {
      const parsed = JSON.parse(storedData);
      if (parsed.plans && Array.isArray(parsed.plans)) {
        // 过滤掉已逻辑删除的记录（deletedAt 有值的记录）
        const validPlans = parsed.plans.filter((plan: any) => {
          return plan.deletedAt === null || plan.deletedAt === undefined;
        });
        planScheduleStore.setPlans(validPlans);
      }
      if (parsed.lastPlanId !== undefined && typeof parsed.lastPlanId === 'number') {
        planScheduleStore.setLastPlanId(parsed.lastPlanId);
      }
    }
  } catch (error) {
    console.warn('从 localStorage 加载计划数据失败:', error);
  }
  
  
  // 初始化时加载历史变更记录
  await handleLoadHistory();
  
  // 初始化容器宽度
  updateContainerWidth();
  
  // 使用ResizeObserver监听容器宽度变化
  if (containerRef.value && window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => {
      updateContainerWidth();
    });
    resizeObserver.observe(containerRef.value);
  }
  
  // 监听计划条区域的滚动，同步到时间轴头部
  if (timelineBodyRef.value) {
    timelineBodyRef.value.addEventListener('scroll', syncScroll);
  }
  
  // 同步列宽
  await nextTick();
  syncColumnWidths();
  // 监听窗口大小变化，重新同步列宽
  window.addEventListener('resize', handleResize);
});

// 清理
onUnmounted(() => {
  if (resizeObserver && containerRef.value) {
    resizeObserver.unobserve(containerRef.value);
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  window.removeEventListener('resize', handleResize);
  if (timelineBodyRef.value) {
    timelineBodyRef.value.removeEventListener('scroll', syncScroll);
  }
  // 清理列宽调整事件监听器
  document.removeEventListener('mousemove', handleResizeMove);
  document.removeEventListener('mouseup', handleResizeEnd);
});
</script>

<style scoped>
.plan-schedule-container {
  /* 宽度由 containerStyle 内联样式控制（固定宽度） */
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow-x: auto; /* 横向超出时显示滚动条 */
  overflow-y: hidden; /* 纵向不滚动 */
  position: relative;
}

.timeline-table {
  /* 宽度由 tableStyle 内联样式控制（固定宽度） */
  border-collapse: collapse;
  table-layout: fixed;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 100%;
  flex-shrink: 0; /* 防止被压缩 */
}

.timeline-table.resizing {
  user-select: none;
  cursor: col-resize;
}

.timeline-table.resizing * {
  cursor: col-resize !important;
}

.timeline-header {
  display: table-header-group;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  flex-shrink: 0;
}

.timeline-body {
  display: block;
  flex: 1;
  overflow-y: auto;
  overflow-x: auto;
  width: 100%;
  min-height: 0; /* 重要：允许flex子元素缩小 */
}

.timeline-body tr {
  display: table;
  width: 100%;
  table-layout: fixed;
}

.timeline-body td {
  display: table-cell;
}

.timeline-body table {
  width: 100%;
  min-width: 100%;
}

/* 确保表头和表体的第一列宽度一致（使用动态宽度） */
.timeline-header .plan-name-header,
.timeline-body .plan-name-cell {
  box-sizing: border-box;
}

/* 确保计划时间轴单元格有正确的宽度 */
.timeline-body .plan-timeline-cell {
  width: auto;
  min-width: 0;
}

.timeline-header {
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
}

.plan-name-header {
  background-color: #f5f7fa;
  border-right: 1px solid #e4e7ed;
  padding: 8px 12px;
  text-align: left;
  font-size: 13px;
  font-weight: 500;
  color: #303133;
  position: sticky;
  left: 0;
  z-index: 10;
  vertical-align: top;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.plan-name-header > span {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resize-handle {
  position: absolute;
  right: -4px;
  top: 0;
  bottom: 0;
  width: 8px;
  cursor: col-resize;
  z-index: 11;
  background-color: transparent;
  user-select: none;
}

.resize-handle:hover {
  background-color: rgba(64, 158, 255, 0.2);
}

.resize-handle::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 1px;
  background-color: #dcdfe6;
  transform: translateX(-50%);
}

.timeline-header-cell {
  padding: 0;
  background-color: #f5f7fa;
  overflow-x: hidden;
  overflow-y: hidden;
  vertical-align: top;
  /* 宽度由 colgroup 的 timelineColumnStyle 控制（固定宽度） */
}

.timeline-months {
  display: flex;
  width: 100%;
  max-width: 100%;
}

.timeline-month {
  border-right: 1px solid #e4e7ed;
  padding: 0;
  display: flex;
  flex-direction: column;
}

.month-label {
  font-size: 12px;
  font-weight: 500;
  color: #303133;
  text-align: center;
  padding: 4px 0;
  border-bottom: 1px solid #e4e7ed;
  background-color: #f5f7fa;
  white-space: nowrap;
}

.month-periods {
  display: flex;
  flex-direction: row;
  border-top: 1px solid #e4e7ed;
  height: 12px;
}

.period-cell {
  flex: 1;
  border-right: 1px dashed #d3d4d6;
  background-color: #fafafa;
}

.period-cell:last-child {
  border-right: none;
}

.period-cell:last-child {
  border-right: none;
}


.plan-row {
  border-bottom: 1px solid #e4e7ed;
}

.plan-name-cell {
  padding: 8px 12px;
  border-right: 1px solid #e4e7ed;
  background-color: #fafafa;
  font-size: 13px;
  font-weight: 500;
  color: #303133;
  vertical-align: middle;
  position: sticky;
  left: 0;
  z-index: 5;
  white-space: nowrap;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plan-timeline-cell {
  position: relative;
  min-height: 40px;
  height: 40px;
  padding: 0;
  overflow: visible;
  /* 宽度由 colgroup 的 timelineColumnStyle 控制（固定宽度） */
  box-sizing: border-box;
  background-color: transparent; /* 确保背景透明，不遮挡计划条 */
}

/* 上中下旬分隔线网格 */
.period-grid {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  pointer-events: none;
  z-index: 0;
  width: 100%;
  height: 100%;
}

.period-grid-month {
  position: relative;
  height: 100%;
  border-right: 1px solid #e4e7ed;
}

.period-grid-line {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 0;
  border-left: 1px dashed #d3d4d6;
}

.period-grid-line:nth-child(1) {
  left: 33.33%;
}

.period-grid-line:nth-child(2) {
  left: 66.66%;
}

.plan-bar {
  position: absolute;
  top: 4px;
  bottom: 4px;
  height: calc(100% - 8px);
  min-height: 32px; /* 确保有最小高度 */
  border-radius: 4px;
  cursor: move;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
  z-index: 10; /* 提高 z-index，确保在最上层 */
  min-width: 20px; /* 确保计划条有最小宽度 */
  box-sizing: border-box;
  border: 1px solid rgba(0, 0, 0, 0.2); /* 添加边框以便调试 */
  background-image: repeating-linear-gradient(
    to right,
    transparent,
    transparent calc(33.33% - 1px),
    rgba(255, 255, 255, 0.3) calc(33.33% - 1px),
    rgba(255, 255, 255, 0.3) 33.33%,
    transparent 33.33%,
    transparent calc(66.66% - 1px),
    rgba(255, 255, 255, 0.3) calc(66.66% - 1px),
    rgba(255, 255, 255, 0.3) 66.66%
  );
}

.plan-bar:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  transform: translateY(-1px);
}

.plan-bar-content {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  color: white;
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3); /* 添加文字阴影提高可读性 */
  width: 100%;
  padding: 0 4px;
  box-sizing: border-box;
}

.plan-start-date {
  flex-shrink: 0;
  font-size: 11px;
  opacity: 0.95;
}

.plan-end-date {
  flex-shrink: 0;
  font-size: 11px;
  opacity: 0.95;
  margin-left: auto;
}

.plan-person-months {
  flex: 1;
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  opacity: 1;
  margin: 0 4px;
}

.empty-timeline {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  min-height: 300px;
}

.header-toolbar {
  display: flex;
  align-items: center;
}

.year-selector-group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.attributes-panel {
  width: 100%;
  min-width: fit-content;
}

.attributes-section {
  flex-shrink: 0;
}

.collapsible-section {
  margin-bottom: 10px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  user-select: none;
  padding: 2px 0;
  transition: background-color 0.2s;
  border-radius: 4px;
  padding-left: 8px;
  padding-right: 8px;
  margin: -8px -8px 2px -8px;
}

.section-header:hover {
  background-color: #f5f7fa;
}

.section-header h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  flex: 1;
}

.collapse-icon {
  font-size: 14px;
  color: #909399;
  transition: transform 0.3s;
  flex-shrink: 0;
}

.collapse-icon.expanded {
  transform: rotate(180deg);
}

.section-content {
  padding-top: 8px;
}

.filter-control-group {
  margin-bottom: 12px;
}

.filter-control-label {
  font-size: 13px;
  color: #606266;
  margin-bottom: 4px;
  font-weight: 500;
}

.filter-select {
  width: 100%;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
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

.plan-list-container {
  width: 100%;
  height: 100%;
  padding: 16px;
  overflow: auto;
}


.change-logs {
  max-height: 400px;
  overflow-y: auto;
  margin-bottom: 12px;
}

.change-log-item {
  padding: 8px;
  margin-bottom: 8px;
  background-color: #f5f7fa;
  border-radius: 4px;
  border-left: 3px solid #409eff;
}

.change-log-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.change-log-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.change-tag {
  margin-left: 4px;
  flex-shrink: 0;
}

.plan-name {
  font-weight: 500;
  color: #303133;
  font-size: 13px;
}

.change-time {
  font-size: 12px;
  color: #909399;
}

.change-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.change-detail-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}

.field-name {
  color: #606266;
  min-width: 60px;
}

.old-value {
  color: #909399;
  text-decoration: line-through;
}

.arrow-icon {
  color: #409eff;
  font-size: 12px;
}

.new-value {
  color: #67c23a;
  font-weight: 500;
}

.change-actions {
  display: flex;
  gap: 10px;
  margin-top: 12px;
}

.change-action-button {
  flex: 1;
  min-width: 0;
}

.history-logs {
  max-height: 400px;
  overflow-y: auto;
  margin-bottom: 12px;
}

.history-log-item {
  padding: 8px;
  margin-bottom: 8px;
  background-color: #fafafa;
  border-radius: 4px;
  border-left: 3px solid #67c23a;
}

.history-log-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  gap: 8px;
}

.history-log-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.history-log-header .plan-name {
  font-weight: 500;
  color: #303133;
  font-size: 13px;
}

.change-user {
  font-size: 12px;
  color: #409eff;
  font-weight: 500;
  padding: 2px 6px;
  background-color: #ecf5ff;
  border-radius: 3px;
  display: flex;
  align-items: center;
  white-space: nowrap;
}

.empty-history {
  padding: 20px 0;
  text-align: center;
}
</style>

