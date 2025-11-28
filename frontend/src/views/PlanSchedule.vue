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
      <RefreshButton @click="handleRefresh" permission="plan.view" />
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
import { Plus, Refresh, ArrowDown, Upload, Sort, List, Grid, ArrowLeft, ArrowRight, RefreshLeft, User } from '@element-plus/icons-vue';
import PhoenixPage from '../components/PhoenixPage.vue';
import RefreshButton from '../components/RefreshButton.vue';
import { usePlanSchedule } from './PlanSchedule';

// 使用提取的业务逻辑
const {
  attributesExpanded,
  loading,
  dialogVisible,
  dialogTitle,
  editingPlanId,
  timelineHeaderRef,
  timelineBodyRef,
  containerRef,
  formRef,
  changeLogs,
  savingChanges,
  historyLogs,
  loadingHistory,
  importDialogVisible,
  importFilters,
  selectedImportFunctions,
  filters,
  formData,
  isResizing,
  canPlanSave,
  currentYear,
  leftColumnWidth,
  viewMode,
  tableWidth,
  plans,
  MIN_TABLE_WIDTH,
  needsHorizontalScroll,
  containerStyle,
  tableStyle,
  leftColumnStyle,
  timelineColumnStyle,
  yearOptions,
  months,
  monthWidth,
  functionOptions,
  filteredPlans,
  importableFunctions,
  getPlanBarStyle,
  formatDate,
  handleTableWidthChange,
  handleYearChange,
  handleYearDecrease,
  handleYearIncrease,
  handleFilterChange,
  handleRefresh,
  handleAdd,
  handleEditPlan,
  handleDeletePlan,
  getStatusTagType,
  handleSubmit,
  handleDragStart,
  handleDragOver,
  handleDragEnd,
  isYearMismatch,
  getPlanPersonMonths,
  getPlanTargetYear,
  getPlanEvaluator,
  getRecommendedDuration,
  handleImportFilterChange,
  handleImportSelectionChange,
  handleImport,
  handleImportSubmit,
  handleFunctionChange,
  handleAutoArrange,
  handleResizeStart,
  formatChangeTime,
  getFieldName,
  formatChangeValue,
  getTagType,
  handleSaveChanges,
  handleDiscardChanges,
  handleLoadHistory,
  hasPermission,
  hasPlanForFunction,
  formRules,
} = usePlanSchedule();
</script>

<style scoped>
@import './PlanSchedule.css';
</style>
