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
      <el-button type="default" size="small" @click="handleRefresh" title="刷新">
        <el-icon>
          <Refresh />
        </el-icon>
        刷新
      </el-button>
      <el-button type="success" @click="handleImport">
        <el-icon>
          <Upload />
        </el-icon>
        导入计划
      </el-button>
      <el-button type="warning" @click="handleAutoArrange" :disabled="filteredPlans.length === 0">
        <el-icon>
          <Sort />
        </el-icon>
        自动排列
      </el-button>
      <el-button type="primary" @click="handleAdd">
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
                        draggable="true"
                        @dragstart="handleDragStart(plan, $event)"
                        @dragend="handleDragEnd"
                        @dblclick="handleEditPlan(plan)">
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
              <el-button type="primary" link size="small" @click="handleEditPlan(row)">编辑</el-button>
              <el-button type="danger" link size="small" @click="handleDeletePlan(row)">删除</el-button>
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
      <el-button type="primary" @click="handleImportSubmit" :disabled="selectedImportFunctions.filter(f => !hasPlanForFunction(f.id)).length === 0">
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
      <el-button type="primary" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, nextTick, onUnmounted, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import { message } from '../utils/message';
import { Plus, Refresh, ArrowDown, Upload, Sort, List, Grid, ArrowLeft, ArrowRight } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import type { FunctionItem } from '../api/data';
import PhoenixPage from '../components/PhoenixPage.vue';

// 计划数据模型
interface PlanItem {
  id: number;
  name?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  functionId?: number;
  functionName?: string;
  status?: string;
  progress?: number;
  remark?: string;
  color?: string;
  createdAt?: string;
  updatedAt?: string;
}

// 修改记录
interface PlanModification {
  planId: number;
  originalPlan: PlanItem;
  modifiedPlan: PlanItem;
  changes: {
    field: string;
    oldValue: any;
    newValue: any;
  }[];
}

const attributesExpanded = ref(true);
const functionStore = useFunctionStore();
const loading = ref(false);
const currentYear = ref(2026);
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

// 响应式宽度管理
const containerWidth = ref(0);
const leftColumnWidth = ref(200); // 左侧列宽度（可调整）
const MIN_LEFT_COLUMN_WIDTH = 150; // 左侧列最小宽度
const MAX_LEFT_COLUMN_WIDTH = 500; // 左侧列最大宽度
const MIN_TIMELINE_WIDTH = 600; // 时间轴列最小宽度
const MIN_TABLE_WIDTH = computed(() => leftColumnWidth.value + MIN_TIMELINE_WIDTH); // 最小宽度：动态左侧列 + 800px (时间轴列)

// 表格宽度控制（类似全景图）
const getInitialTableWidth = (): number => {
  try {
    const data = localStorage.getItem('planSchedule');
    if (data) {
      const parsed = JSON.parse(data);
      if (parsed.tableWidth && parsed.tableWidth >= MIN_TABLE_WIDTH.value) {
        return parsed.tableWidth;
      }
    }
  } catch (error) {
    console.error('加载表格宽度失败:', error);
  }
  return MIN_TABLE_WIDTH.value;
};
const tableWidth = ref(getInitialTableWidth());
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

// 修改记录
const modifications = ref<PlanModification[]>([]);
const originalPlans = ref<Map<number, PlanItem>>(new Map());

// 导入相关
const importDialogVisible = ref(false);
const importFilters = ref({
  targetYear: undefined as number | undefined,
  keyword: '',
});
const selectedImportFunctions = ref<FunctionItem[]>([]);

// 视图模式
const viewMode = ref<'timeline' | 'list'>('timeline');

// 计划列表
const plans = ref<PlanItem[]>([]);
const lastPlanId = ref(0);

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

// 从LocalStorage加载数据
const loadPlansFromStorage = () => {
  try {
    const data = localStorage.getItem('planSchedule');
    if (data) {
      const parsed = JSON.parse(data);
      plans.value = parsed.plans || [];
      lastPlanId.value = parsed.lastPlanId || 0;
      currentYear.value = parsed.currentYear || 2026;
      if (parsed.leftColumnWidth && parsed.leftColumnWidth >= MIN_LEFT_COLUMN_WIDTH && parsed.leftColumnWidth <= MAX_LEFT_COLUMN_WIDTH) {
        leftColumnWidth.value = parsed.leftColumnWidth;
      }
      if (parsed.viewMode && (parsed.viewMode === 'timeline' || parsed.viewMode === 'list')) {
        viewMode.value = parsed.viewMode;
      }
    }
  } catch (error) {
    console.error('加载计划数据失败:', error);
  }
};

// 保存到LocalStorage
const savePlansToStorage = () => {
  try {
    const data = {
      plans: plans.value,
      lastPlanId: lastPlanId.value,
      currentYear: currentYear.value,
      leftColumnWidth: leftColumnWidth.value,
      viewMode: viewMode.value,
      tableWidth: tableWidth.value,
    };
    localStorage.setItem('planSchedule', JSON.stringify(data));
  } catch (error) {
    console.error('保存计划数据失败:', error);
  }
};

// 表格宽度变化
const handleTableWidthChange = () => {
  savePlansToStorage();
};

// 年份变化
const handleYearChange = () => {
  savePlansToStorage();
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
const handleRefresh = () => {
  loadPlansFromStorage();
  message.success('已刷新');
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

    const index = plans.value.findIndex(p => p.id === plan.id);
    if (index !== -1) {
      plans.value.splice(index, 1);
      savePlansToStorage();
      message.success('计划删除成功');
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

    if (editingPlanId.value) {
      // 编辑
      const index = plans.value.findIndex(p => p.id === editingPlanId.value);
      if (index !== -1) {
        const existingPlan = plans.value[index];
        if (!existingPlan) return;
        
        const func = functionOptions.value.find(f => f.id === formData.value.functionId);
        // 如果有关联功能，使用功能名称；否则使用输入的名称
        const planName = func?.function || formData.value.name!;
        const updatedPlan: PlanItem = {
          id: existingPlan.id,
          name: planName,
          startDate: formData.value.startDate || existingPlan.startDate,
          endDate: formData.value.endDate || existingPlan.endDate,
          functionId: formData.value.functionId,
          functionName: func?.function,
          status: formData.value.status || existingPlan.status || '未开始',
          remark: formData.value.remark,
          createdAt: existingPlan.createdAt,
          updatedAt: new Date().toISOString(),
        };
        plans.value[index] = updatedPlan;
        message.success('计划更新成功');
      }
    } else {
      // 添加
      lastPlanId.value++;
      const func = functionOptions.value.find(f => f.id === formData.value.functionId);
      // 如果有关联功能，使用功能名称；否则使用输入的名称
      const planName = func?.function || formData.value.name!;
      const newPlan: PlanItem = {
        id: lastPlanId.value,
        name: planName, // 确保名称和功能名称一致
        startDate: formData.value.startDate!,
        endDate: formData.value.endDate!,
        functionId: formData.value.functionId,
        functionName: func?.function,
        status: formData.value.status || '未开始',
        remark: formData.value.remark,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      plans.value.push(newPlan);
      message.success('计划添加成功');
    }

    savePlansToStorage();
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

// 拖动过程中（实时更新）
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
  
  // 确保结束日期不超过年底
  const yearEnd = new Date(currentYear.value, 11, 31);
  if (newEndDate > yearEnd) {
    newEndDate.setTime(yearEnd.getTime());
    // 如果结束日期被限制，需要调整开始日期
    const adjustedStartDate = new Date(newEndDate.getTime() - duration * 24 * 60 * 60 * 1000);
    if (adjustedStartDate >= new Date(currentYear.value, 0, 1)) {
      newStartDate.setTime(adjustedStartDate.getTime());
    }
  }
  
  // 确保开始日期不早于年初
  const yearStart = new Date(currentYear.value, 0, 1);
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

  // 实时更新计划（不保存，只在拖动结束时保存）
  const index = plans.value.findIndex(p => p.id === draggedPlan.value!.id);
  if (index !== -1) {
    const existingPlan = plans.value[index];
    if (!existingPlan) return;
    
    plans.value[index] = {
      ...existingPlan,
      startDate: formatDateStr(newStartDate),
      endDate: formatDateStr(newEndDate),
    };
  }
};

// 拖动结束
const handleDragEnd = (event: DragEvent) => {
  if (!draggedPlan.value) return;
  
  // 保存到存储
  savePlansToStorage();
  
  draggedPlan.value = null;
};

// 更新修改记录
const updateModification = (plan: PlanItem) => {
  const original = originalPlans.value.get(plan.id);
  if (!original) return;
  
  const changes: { field: string; oldValue: any; newValue: any }[] = [];
  
  // 检查所有字段的变化
  if (original.name !== plan.name) {
    changes.push({
      field: 'name',
      oldValue: original.name || '-',
      newValue: plan.name || '-',
    });
  }
  
  if (original.startDate !== plan.startDate) {
    changes.push({
      field: 'startDate',
      oldValue: original.startDate || '-',
      newValue: plan.startDate || '-',
    });
  }
  
  if (original.endDate !== plan.endDate) {
    changes.push({
      field: 'endDate',
      oldValue: original.endDate || '-',
      newValue: plan.endDate || '-',
    });
  }
  
  if (original.functionId !== plan.functionId) {
    const oldFunc = original.functionId ? functionOptions.value.find(f => f.id === original.functionId) : null;
    const newFunc = plan.functionId ? functionOptions.value.find(f => f.id === plan.functionId) : null;
    changes.push({
      field: 'functionId',
      oldValue: oldFunc?.function || '-',
      newValue: newFunc?.function || '-',
    });
  }
  
  if (original.status !== plan.status) {
    changes.push({
      field: 'status',
      oldValue: original.status || '-',
      newValue: plan.status || '-',
    });
  }
  
  if (original.remark !== plan.remark) {
    changes.push({
      field: 'remark',
      oldValue: original.remark || '-',
      newValue: plan.remark || '-',
    });
  }
  
  if (changes.length > 0) {
    const existingIndex = modifications.value.findIndex(m => m.planId === plan.id);
    const modification: PlanModification = {
      planId: plan.id,
      originalPlan: original,
      modifiedPlan: { ...plan },
      changes,
    };
    
    if (existingIndex >= 0) {
      modifications.value[existingIndex] = modification;
    } else {
      modifications.value.push(modification);
    }
  } else {
    // 如果没有变化，移除修改记录
    const index = modifications.value.findIndex(m => m.planId === plan.id);
    if (index >= 0) {
      modifications.value.splice(index, 1);
      originalPlans.value.delete(plan.id);
    }
  }
};

// 接受修改
const acceptModification = (modification: PlanModification) => {
  // 清除修改记录
  const index = modifications.value.findIndex(m => m.planId === modification.planId);
  if (index >= 0) {
    modifications.value.splice(index, 1);
  }
  originalPlans.value.delete(modification.planId);
  
  // 保存到存储
  savePlansToStorage();
};

// 撤销修改
const rejectModification = (modification: PlanModification) => {
  // 恢复原始值
  const index = plans.value.findIndex(p => p.id === modification.planId);
  if (index >= 0) {
    plans.value[index] = { ...modification.originalPlan };
  }
  
  // 清除修改记录
  const modIndex = modifications.value.findIndex(m => m.planId === modification.planId);
  if (modIndex >= 0) {
    modifications.value.splice(modIndex, 1);
  }
  originalPlans.value.delete(modification.planId);
  
  // 保存到存储
  savePlansToStorage();
};

// 检查功能是否已有计划
const hasPlanForFunction = (functionId: number | undefined): boolean => {
  if (!functionId) return false;
  // 检查当前年份是否有该功能的计划
  return plans.value.some(plan => {
    const planYear = new Date(plan.startDate).getFullYear();
    return plan.functionId === functionId && planYear === currentYear.value;
  });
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
    lastPlanId.value++;
    const newPlan: PlanItem = {
      id: lastPlanId.value,
      name: func.function || `功能 ${func.id}`, // 使用功能名称
      startDate,
      endDate,
      functionId: func.id,
      functionName: func.function,
      status: '未开始',
      remark: `从功能导入，人月数：${func.personMonths ?? '-'}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    plans.value.push(newPlan);
    importedCount++;
  }
  
  savePlansToStorage();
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

        const existingPlan = plans.value[index];
        if (!existingPlan) return;
        
        const updatedPlan: PlanItem = {
          ...existingPlan,
          name: planName,
          startDate: formatDateStr(arrangeStartDate),
          endDate: formatDateStr(endDate),
          updatedAt: new Date().toISOString(),
        };
        plans.value[index] = updatedPlan;
      }

      // 下一个计划的开始日期 = 当前计划的结束日期 + 1天
      currentDate = new Date(endDate);
      currentDate.setDate(currentDate.getDate() + 1);

      // 如果超过当前年份的年底，停止排列
      if (currentDate > yearEnd) {
        return;
      }
    });

    savePlansToStorage();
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
  
  // 保存到 localStorage
  savePlansToStorage();
};

// 监听 filteredPlans 变化，同步列宽
watch(filteredPlans, () => {
  nextTick(() => {
    syncColumnWidths();
  });
}, { deep: true });

// 监听视图模式变化，保存到 localStorage
watch(viewMode, () => {
  savePlansToStorage();
});

// 初始化
onMounted(() => {
  loadPlansFromStorage();
  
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
  nextTick(() => {
    syncColumnWidths();
    // 监听窗口大小变化，重新同步列宽
    window.addEventListener('resize', handleResize);
  });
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
</style>

