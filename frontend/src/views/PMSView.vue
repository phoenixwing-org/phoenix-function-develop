<template>
  <PhoenixPage title="PMS - 项目排期管理" :attributes-expanded="attributesExpanded" :attributes-width="320"
    config-key="pms-view" @update:attributes-expanded="attributesExpanded = $event">

    <template #titleCenter>
      <div class="header-search-toolbar">
        <el-input v-model="searchKeyword" placeholder="搜索功能名称" style="width: 300px; margin-right: 10px;" clearable
          @input="loadGanttData" />
        <el-select v-model="filters.developGroup" placeholder="开发分组" clearable style="width: 150px; margin-right: 10px;"
          @change="loadGanttData">
          <el-option v-for="item in developGroupOptions" :key="item" :label="item" :value="item" />
        </el-select>
        <el-select v-model="filters.targetYears" multiple placeholder="年份" clearable style="width: 150px; margin-right: 10px;"
          @change="handleFilterChange">
          <el-option v-for="year in targetYearOptions" :key="year" :label="`${year}年`" :value="year" />
        </el-select>
        <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始日期"
          end-placeholder="结束日期" format="YYYY-MM-DD" value-format="YYYY-MM-DD" @change="handleDateRangeChange"
          style="width: 300px;" />
      </div>
    </template>

    <template #titleActions>
      <el-button v-if="hasPermission('plan.view')" type="default" size="small" @click="handleRefresh" title="刷新">
        <el-icon>
          <Refresh />
        </el-icon>
        刷新
      </el-button>
      <el-button v-if="hasPermission('excel.export')" type="primary" @click="exportGanttData">
        <el-icon>
          <Download />
        </el-icon>
        导出
      </el-button>
    </template>

     <template #main>
       <!-- 视图切换按钮行 -->
       <div class="gantt-wrapper">
         <div class="view-type-bar">
          <el-radio-group v-model="viewType" size="small" @change="handleViewTypeChange">
            <el-radio-button label="month">月视图</el-radio-button>
            <el-radio-button label="year">年视图</el-radio-button>
          </el-radio-group>
           <div class="scroll-controls">
             <el-button type="default" size="small" :icon="ArrowLeft" @click="scrollLeft" title="向左滚动" />
             <el-button type="default" size="small" :icon="ArrowRight" @click="scrollRight" title="向右滚动" />
           </div>
         </div>
         <div class="gantt-container">
          <!-- 自定义甘特图 -->
          <div class="custom-gantt" v-loading="loading" ref="ganttScrollRef">
            <!-- 甘特图头部 - 日期行 -->
            <div class="gantt-header">
              <div class="task-name-header">功能名称</div>
              <div class="timeline-header">
                <template v-for="date in dateRangeArray" :key="date.dateString">
                  <!-- 年份单元格（可点击展开月份） -->
                  <div v-if="viewType === 'year' && !date.isExpanded" class="date-cell date-cell-year"
                    :class="{ 'expanded': isYearExpanded(date.year) }" :data-view="viewType"
                    @click="toggleYearExpand(date.year)">
                    <div class="date-display">
                      <div class="date-year">{{ date.year }}年</div>
                      <el-icon class="expand-icon" :class="{ 'expanded': isYearExpanded(date.year) }">
                        <ArrowDown />
                      </el-icon>
                    </div>
                  </div>

                  <!-- 展开的月份单元格和日期单元格（年视图下） -->
                  <template v-if="viewType === 'year' && date.isExpanded">
                    <template v-for="month in date.months" :key="`${date.year}-${month.month}`">
                      <!-- 月份单元格 -->
                      <div class="date-cell date-cell-month"
                        :data-view="'month'"
                        @click.stop="month.month === 1 ? toggleYearExpand(date.year) : null">
                        <div class="date-display">
                          <div v-if="month.month === 1" class="date-month-year-group">
                            <div class="date-month">{{ month.month }}月</div>
                            <div class="date-year-small">{{ date.year }}年</div>
                            <el-icon class="expand-icon expanded" style="margin-left: 4px;">
                              <ArrowDown />
                            </el-icon>
                          </div>
                          <div v-else class="date-month">{{ month.month }}月</div>
                        </div>
                      </div>
                    </template>
                  </template>

                  <!-- 月份单元格（月视图下） -->
                  <div v-if="viewType === 'month' && !date.isExpanded" class="date-cell date-cell-month"
                    :data-view="viewType">
                    <div class="date-display">
                      <div class="date-month-year-group">
                        <div class="date-month">{{ date.month }}月</div>
                        <div class="date-year-small">{{ date.year }}年</div>
                      </div>
                    </div>
                  </div>

                </template>
              </div>
            </div>

            <!-- 甘特图内容 -->
            <div class="gantt-body">
              <div v-for="task in ganttData" :key="task.id" class="gantt-row">
                <!-- 任务名称 -->
                <div class="task-name">{{ task.name }}</div>

                <!-- 时间线 -->
                <div class="timeline">
                  <template v-for="date in dateRangeArray" :key="date.dateString">
                    <!-- 年份单元格（年视图下） -->
                    <div v-if="viewType === 'year' && !date.isExpanded" class="date-cell date-cell-year" :class="{
                      'expanded': isYearExpanded(date.year),
                      [task.status]: isDateInTaskRange(date, task)
                    }" :data-view="viewType" :title="getCellTitle(task, date)"></div>

                    <!-- 展开的月份单元格（年视图下） -->
                    <template v-if="viewType === 'year' && date.isExpanded">
                      <div v-for="month in date.months" :key="`${date.year}-${month.month}`"
                        class="date-cell date-cell-month" :class="{
                          'expanded': isMonthExpanded(date.year, month.month),
                          [task.status]: isDateInTaskRange(month, task)
                        }" :data-view="'month'" :title="getCellTitle(task, month)"
                        @click.stop="month.month === 1 ? toggleYearExpand(date.year) : toggleMonthExpand(date.year, month.month)"></div>
                    </template>

                    <!-- 月份单元格（月视图下） -->
                    <div v-if="viewType === 'month' && !date.isExpanded" class="date-cell date-cell-month" :class="{
                      'expanded': isMonthExpanded(date.year, date.month),
                      [task.status]: isDateInTaskRange(date, task)
                    }" :data-view="viewType" :title="getCellTitle(task, date)"></div>
                  </template>
                </div>
              </div>
            </div>

            <!-- 如果没有数据时显示提示 -->
            <div v-if="ganttData.length === 0 && !loading" class="no-data">
              <el-empty description="暂无排期数据" />
            </div>
          </div>
        </div>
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
            <!-- 开发分组筛选 -->
            <div class="filter-control-group">
              <div class="filter-control-label">开发分组：</div>
              <el-select v-model="filters.developGroups" multiple placeholder="选择开发分组" clearable
                @change="handleFilterChange" class="filter-select">
                <el-option v-for="group in developGroupOptions" :key="group" :label="group" :value="group" />
              </el-select>
            </div>

            <!-- 年份筛选 -->
            <div class="filter-control-group">
              <div class="filter-control-label">年份：</div>
              <el-select v-model="filters.targetYears" multiple placeholder="选择年份" clearable @change="handleFilterChange"
                class="filter-select">
                <el-option v-for="year in targetYearOptions" :key="year" :label="`${year}年`" :value="year" />
              </el-select>
            </div>

            <!-- 状态筛选 -->
            <div class="filter-control-group">
              <div class="filter-control-label">状态：</div>
              <el-select v-model="filters.status" multiple placeholder="选择状态" clearable @change="handleFilterChange"
                class="filter-select">
                <el-option label="未开始" value="not_started" />
                <el-option label="进行中" value="in_progress" />
                <el-option label="已完成" value="completed" />
                <el-option label="已超期" value="delayed" />
              </el-select>
            </div>

            <!-- 当前激活的筛选条件显示 -->
            <el-divider style="margin: 15px 0;" />
            <div class="filter-info">
              <div class="filter-item" v-if="searchKeyword">
                <span class="filter-label">搜索关键词：</span>
                <el-tag size="small" closable @close="searchKeyword = ''">{{ searchKeyword }}</el-tag>
              </div>
              <div class="filter-item" v-if="filters.developGroups.length > 0">
                <span class="filter-label">开发分组：</span>
                <el-tag v-for="group in filters.developGroups" :key="group" size="small" closable
                  @close="filters.developGroups = filters.developGroups.filter(g => g !== group)"
                  style="margin-right: 5px;">
                  {{ group }}
                </el-tag>
              </div>
              <div class="filter-item" v-if="filters.targetYears.length > 0">
                <span class="filter-label">年份：</span>
                <el-tag v-for="year in filters.targetYears" :key="year" size="small" closable
                  @close="filters.targetYears = filters.targetYears.filter(y => y !== year)" style="margin-right: 5px;">
                  {{ year }}年
                </el-tag>
              </div>
              <div class="filter-item" v-if="filters.status.length > 0">
                <span class="filter-label">状态：</span>
                <el-tag v-for="status in filters.status" :key="status" size="small" closable
                  @close="removeStatusFilter(status)" style="margin-right: 5px;">
                  {{ getStatusText(status) }}
                </el-tag>
              </div>
              <div v-if="!hasActiveFilters" class="no-filter">
                <span style="color: #909399; font-size: 12px;">暂无筛选条件</span>
              </div>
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
              <span class="stat-label">总任务数：</span>
              <span class="stat-value">{{ ganttData.length }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">未开始：</span>
              <span class="stat-value not-started">{{ notStartedCount }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">进行中：</span>
              <span class="stat-value in-progress">{{ inProgressCount }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">已完成：</span>
              <span class="stat-value completed">{{ completedCount }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">已超期：</span>
              <span class="stat-value delayed">{{ delayedCount }}</span>
            </div>
          </div>
        </div>

        <el-divider />

        <!-- 图例说明 -->
        <div class="attributes-section">
          <div class="section-header">
            <h3>图例说明</h3>
          </div>
          <div class="section-content">
            <div class="legend-item">
              <div class="legend-color not-started"></div>
              <span class="legend-label">未开始</span>
            </div>
            <div class="legend-item">
              <div class="legend-color in-progress"></div>
              <span class="legend-label">进行中</span>
            </div>
            <div class="legend-item">
              <div class="legend-color completed"></div>
              <span class="legend-label">已完成</span>
            </div>
            <div class="legend-item">
              <div class="legend-color delayed"></div>
              <span class="legend-label">已超期</span>
            </div>
            <div class="legend-item">
              <div class="legend-color weekend"></div>
              <span class="legend-label">周末</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </PhoenixPage>

</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { Refresh, Download, ArrowDown, ArrowLeft, ArrowRight } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { usePlanScheduleStore } from '../stores/planScheduleStore';
import PhoenixPage from '../components/PhoenixPage.vue';
import ExcelJS from 'exceljs';
import { hasPermission } from '../utils/permission';

const attributesExpanded = ref(true);
const functionStore = useFunctionStore();
const planScheduleStore = usePlanScheduleStore();
const loading = ref(false);
const searchKeyword = ref('');

// 筛选条件
const filters = ref({
  developGroup: '',
  developGroups: [] as string[],
  status: [] as string[],
  targetYears: [] as number[],
});

const dateRange = ref<string[]>([]);

// 视图类型：month(月视图)、year(年视图)
const viewType = ref<'month' | 'year'>('month');

// 展开状态管理
const expandedYears = ref<Set<number>>(new Set());
const expandedMonths = ref<Map<number, Set<number>>>(new Map()); // key: year, value: Set<month>

// 甘特图数据
const ganttData = ref<any[]>([]);
const dateRangeArray = ref<any[]>([]);

// 甘特图滚动容器引用
const ganttScrollRef = ref<HTMLElement | null>(null);

// 计算属性：筛选选项
const developGroupOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList
    .map(item => item.developGroup)
    .filter((x): x is string => Boolean(x)))];
});

// 计算属性：年份选项
const targetYearOptions = computed(() => {
  return [...new Set<number>(functionStore.activeFunctionList
    .map(item => item.targetYear)
    .filter((x): x is number => x !== null && x !== undefined && !isNaN(x)))
  ].sort((a, b) => b - a); // 降序排列，最新的年份在前
});

// 计算属性：统计信息
const notStartedCount = computed(() => {
  return ganttData.value.filter(item => item.status === 'not_started').length;
});

const inProgressCount = computed(() => {
  return ganttData.value.filter(item => item.status === 'in_progress').length;
});

const completedCount = computed(() => {
  return ganttData.value.filter(item => item.status === 'completed').length;
});

const delayedCount = computed(() => {
  return ganttData.value.filter(item => item.status === 'delayed').length;
});

const hasActiveFilters = computed(() => {
  return !!(
    searchKeyword.value ||
    filters.value.developGroup ||
    filters.value.developGroups.length > 0 ||
    filters.value.status.length > 0 ||
    filters.value.targetYears.length > 0 ||
    dateRange.value.length > 0
  );
});

// 状态文本映射
const getStatusText = (status: string) => {
  const map: { [key: string]: string } = {
    'not_started': '未开始',
    'in_progress': '进行中',
    'completed': '已完成',
    'delayed': '已超期'
  };
  return map[status] || status;
};

// 处理筛选变化
const handleFilterChange = () => {
  loadGanttData();
};

// 删除状态筛选
const removeStatusFilter = (statusToRemove: string) => {
  filters.value.status = filters.value.status.filter(s => s !== statusToRemove);
  loadGanttData();
};

// 处理日期范围变化
const handleDateRangeChange = () => {
  loadGanttData();
};

// 处理视图类型变化
const handleViewTypeChange = async () => {
  // 切换视图时清空展开状态
  expandedYears.value.clear();
  expandedMonths.value.clear();
  
  // 切换视图时，如果没有用户选择的日期范围，清空日期范围以便重新计算
  // 注意：不清空用户手动选择的日期范围
  await loadGanttData();
  
  // 等待DOM更新后，滚动到当前时间位置
  await nextTick();
  scrollToCurrentTime();
};

// 切换年份展开状态
const toggleYearExpand = (year: number) => {
  if (expandedYears.value.has(year)) {
    expandedYears.value.delete(year);
    // 同时折叠该年的所有月份
    expandedMonths.value.delete(year);
  } else {
    expandedYears.value.add(year);
  }
  loadGanttData();
};

// 切换月份展开状态
const toggleMonthExpand = (year: number, month: number) => {
  if (!expandedMonths.value.has(year)) {
    expandedMonths.value.set(year, new Set());
  }
  const monthSet = expandedMonths.value.get(year)!;
  if (monthSet.has(month)) {
    monthSet.delete(month);
  } else {
    monthSet.add(month);
  }
  // 强制触发响应式更新
  expandedMonths.value = new Map(expandedMonths.value);
  loadGanttData();
};

// 检查年份是否展开
const isYearExpanded = (year: number): boolean => {
  return expandedYears.value.has(year);
};

// 检查月份是否展开
const isMonthExpanded = (year: number, month: number): boolean => {
  return expandedMonths.value.get(year)?.has(month) ?? false;
};

// 生成日期范围数组（根据视图类型）
const generateDateRange = (startDate: Date, endDate: Date) => {
  if (viewType.value === 'month') {
    // 月视图：每月一个单元格，如果展开则包含该月的日期
    const dates = [];
    const currentDate = new Date(startDate);
    currentDate.setDate(1); // 设置为月初

    while (currentDate <= endDate) {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;
      const dateString = `${year}-${String(month).padStart(2, '0')}`;

      // 计算该月的第一天和最后一天
      const monthStart = new Date(year, month - 1, 1);
      const monthEnd = new Date(year, month, 0);

      const monthItem: any = {
        date: new Date(monthStart),
        dateString,
        day: 1,
        month,
        year,
        isWeekend: false,
        startDate: monthStart,
        endDate: monthEnd,
        isExpanded: false
      };

      dates.push(monthItem);

      // 移动到下一个月
      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    return dates;
  } else {
    // 年视图：每年一个单元格，如果展开则包含该年的月份
    const dates = [];
    // 确保从startDate所在的年份开始，到endDate所在的年份结束
    const startYear = new Date(startDate).getFullYear();
    const endYear = new Date(endDate).getFullYear();
    
    for (let year = startYear; year <= endYear; year++) {
      const dateString = `${year}`;

      // 计算该年的第一天和最后一天
      const yearStart = new Date(year, 0, 1);
      const yearEnd = new Date(year, 11, 31);

      const isExpanded = isYearExpanded(year);

      const yearItem: any = {
        date: new Date(yearStart),
        dateString,
        day: 1,
        month: 1,
        year,
        isWeekend: false,
        startDate: yearStart,
        endDate: yearEnd,
        isExpanded
      };

      // 如果年份被展开，生成该年的所有月份
      if (isExpanded) {
        const months = [];
        for (let m = 1; m <= 12; m++) {
          const monthStart = new Date(year, m - 1, 1);
          const monthEnd = new Date(year, m, 0);

          const monthItem: any = {
            date: new Date(monthStart),
            dateString: `${year}-${String(m).padStart(2, '0')}`,
            day: 1,
            month: m,
            year,
            isWeekend: false,
            startDate: monthStart,
            endDate: monthEnd,
            isExpanded: false
          };

          months.push(monthItem);
        }
        yearItem.months = months;
      }

      dates.push(yearItem);
    }

    return dates;
  }
};

// 判断日期是否在任务范围内（根据视图类型和实际单元格类型）
const isDateInTaskRange = (dateItem: any, task: any) => {
  if (!task.start || !task.end) {
    return false;
  }

  const taskStart = new Date(task.start);
  const taskEnd = new Date(task.end);

  // 根据dateItem的实际类型判断（可能是年、月、日）
  let rangeStart: Date;
  let rangeEnd: Date;

  // 判断是否为单个日期单元格：startDate 和 endDate 是同一天，或者有day属性且没有days属性
  const isSingleDay = (dateItem.startDate && dateItem.endDate && 
    new Date(dateItem.startDate).toDateString() === new Date(dateItem.endDate).toDateString()) ||
    (dateItem.day !== undefined && dateItem.days === undefined && dateItem.months === undefined);

  // 判断单元格类型：优先判断年份单元格（未展开）
  // 年份单元格（未展开）：有year属性，且没有months属性，且isExpanded为false或undefined
  if (dateItem.year !== undefined && dateItem.months === undefined && (!dateItem.isExpanded || dateItem.isExpanded === false)) {
    // 年份单元格（未展开）：使用年份的开始和结束日期，确保使用本地时间创建
    if (dateItem.startDate instanceof Date) {
      rangeStart = new Date(dateItem.startDate.getFullYear(), dateItem.startDate.getMonth(), dateItem.startDate.getDate());
    } else if (typeof dateItem.startDate === 'string') {
      // 如果是字符串格式，解析为本地时间
      const startParts = dateItem.startDate.split('-').map(Number);
      if (startParts.length === 3 && startParts[0] && startParts[1] && startParts[2]) {
        rangeStart = new Date(startParts[0], startParts[1] - 1, startParts[2]);
      } else {
        const d = new Date(dateItem.startDate);
        rangeStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      }
    } else {
      const d = new Date(dateItem.startDate);
      rangeStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
    
    if (dateItem.endDate instanceof Date) {
      rangeEnd = new Date(dateItem.endDate.getFullYear(), dateItem.endDate.getMonth(), dateItem.endDate.getDate());
    } else if (typeof dateItem.endDate === 'string') {
      // 如果是字符串格式，解析为本地时间
      const endParts = dateItem.endDate.split('-').map(Number);
      if (endParts.length === 3 && endParts[0] && endParts[1] && endParts[2]) {
        rangeEnd = new Date(endParts[0], endParts[1] - 1, endParts[2]);
      } else {
        const d = new Date(dateItem.endDate);
        rangeEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      }
    } else {
      const d = new Date(dateItem.endDate);
      rangeEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
  }
  // 判断是否为单个日期单元格
  else if (isSingleDay && dateItem.date) {
    // 日期单元格：使用单个日期
    let cellDate: Date;
    if (dateItem.date instanceof Date) {
      cellDate = dateItem.date;
    } else if (typeof dateItem.date === 'string') {
      // 如果是字符串格式，解析为本地时间
      const dateParts = dateItem.date.split('-').map(Number);
      if (dateParts.length === 3 && dateParts[0] && dateParts[1] && dateParts[2]) {
        cellDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
      } else {
        cellDate = new Date(dateItem.date);
      }
    } else {
      cellDate = new Date(dateItem.date);
    }
    rangeStart = new Date(cellDate.getFullYear(), cellDate.getMonth(), cellDate.getDate());
    rangeEnd = new Date(cellDate.getFullYear(), cellDate.getMonth(), cellDate.getDate());
  }
  // 判断月份单元格：有month属性，且没有months属性，且不是单个日期
  else if (dateItem.month !== undefined && dateItem.months === undefined && !isSingleDay) {
    // 月份单元格（无论是否展开，都使用月份的开始和结束日期）
    if (dateItem.startDate instanceof Date) {
      rangeStart = new Date(dateItem.startDate.getFullYear(), dateItem.startDate.getMonth(), dateItem.startDate.getDate());
    } else {
      const d = new Date(dateItem.startDate);
      rangeStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
    if (dateItem.endDate instanceof Date) {
      rangeEnd = new Date(dateItem.endDate.getFullYear(), dateItem.endDate.getMonth(), dateItem.endDate.getDate());
    } else {
      const d = new Date(dateItem.endDate);
      rangeEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
  }
  // 年份展开后的月份单元格：有year和month属性，且months是数组
  else if (dateItem.year !== undefined && dateItem.months !== undefined && dateItem.month !== undefined) {
    // 年份展开后的月份单元格
    if (dateItem.startDate instanceof Date) {
      rangeStart = new Date(dateItem.startDate.getFullYear(), dateItem.startDate.getMonth(), dateItem.startDate.getDate());
    } else {
      const d = new Date(dateItem.startDate);
      rangeStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
    if (dateItem.endDate instanceof Date) {
      rangeEnd = new Date(dateItem.endDate.getFullYear(), dateItem.endDate.getMonth(), dateItem.endDate.getDate());
    } else {
      const d = new Date(dateItem.endDate);
      rangeEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
  }
  else {
    // 默认使用startDate和endDate
    if (dateItem.startDate) {
      const d = new Date(dateItem.startDate);
      rangeStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    } else if (dateItem.date) {
      const d = new Date(dateItem.date);
      rangeStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    } else {
      return false;
    }
    if (dateItem.endDate) {
      const d = new Date(dateItem.endDate);
      rangeEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    } else if (dateItem.date) {
      const d = new Date(dateItem.date);
      rangeEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    } else {
      rangeEnd = rangeStart;
    }
  }

  // 确保日期对象有效
  if (isNaN(rangeStart.getTime()) || isNaN(rangeEnd.getTime()) || isNaN(taskStart.getTime()) || isNaN(taskEnd.getTime())) {
    return false;
  }

  // 重置时间为0点，避免时间比较问题
  rangeStart.setHours(0, 0, 0, 0);
  rangeEnd.setHours(23, 59, 59, 999);
  taskStart.setHours(0, 0, 0, 0);
  taskEnd.setHours(23, 59, 59, 999);

  // 判断是否有重叠：任务的开始时间在范围内，或任务的结束时间在范围内，或任务完全包含范围
  // 只要任务的时间范围与单元格的时间范围有任何重叠，就应该高亮
  return (taskStart <= rangeEnd && taskEnd >= rangeStart);
};

// 获取单元格标题
const getCellTitle = (task: any, dateItem: any) => {
  if (!isDateInTaskRange(dateItem, task)) return '';

  let dateStr = '';
  if (viewType.value === 'month') {
    dateStr = `${dateItem.year}年${dateItem.month}月`;
  } else {
    dateStr = `${dateItem.year}年`;
  }

  return `${task.name}\n${dateStr}\n状态: ${getStatusText(task.status)}\n开始: ${task.start.toLocaleDateString('zh-CN')}\n结束: ${task.end.toLocaleDateString('zh-CN')}`;
};

// 加载甘特图数据
const loadGanttData = async () => {
  loading.value = true;
  try {
    // 从functionStore获取数据并处理
    let data = functionStore.activeFunctionList;

    // 应用筛选条件
    if (searchKeyword.value) {
      const keyword = searchKeyword.value.toLowerCase();
      data = data.filter(item => item.function?.toLowerCase().includes(keyword));
    }

    if (filters.value.developGroup) {
      data = data.filter(item => item.developGroup === filters.value.developGroup);
    }

    if (filters.value.developGroups.length > 0) {
      data = data.filter(item => item.developGroup && filters.value.developGroups.includes(item.developGroup));
    }

    if (filters.value.targetYears.length > 0) {
      data = data.filter(item => item.targetYear && filters.value.targetYears.includes(item.targetYear));
    }

    // 转换为甘特图数据格式
    // 完全从 planScheduleStore 获取排期时间
    const processedData = data
      .map(item => {
        // 从 planScheduleStore 中查找对应 functionId 的计划
        if (!item.id) {
          return null;
        }

        const plan = planScheduleStore.plans.find(p => p.functionId === item.id);
        if (!plan || !plan.startDate || !plan.endDate) {
          // 如果没有对应的计划或计划中没有排期时间，跳过该任务
          return null;
        }

        // 使用计划中的排期时间，确保使用本地时间
        let startDate: Date;
        let endDate: Date;
        
        if (typeof plan.startDate === 'string') {
          // 如果是字符串格式 YYYY-MM-DD，解析为本地时间
          const startParts = plan.startDate.split('-').map(Number);
          if (startParts.length === 3 && startParts[0] && startParts[1] && startParts[2]) {
            startDate = new Date(startParts[0], startParts[1] - 1, startParts[2]);
          } else {
            startDate = new Date(plan.startDate);
          }
        } else {
          startDate = new Date(plan.startDate);
        }
        
        if (typeof plan.endDate === 'string') {
          // 如果是字符串格式 YYYY-MM-DD，解析为本地时间
          const endParts = plan.endDate.split('-').map(Number);
          if (endParts.length === 3 && endParts[0] && endParts[1] && endParts[2]) {
            endDate = new Date(endParts[0], endParts[1] - 1, endParts[2]);
          } else {
            endDate = new Date(plan.endDate);
          }
        } else {
          endDate = new Date(plan.endDate);
        }

        // 计算任务状态
        const now = new Date();
        now.setHours(0, 0, 0, 0);

        let status = 'in_progress'; // 默认进行中

        // 重置时间为0点进行比较
        const taskStart = new Date(startDate);
        const taskEnd = new Date(endDate);
        taskStart.setHours(0, 0, 0, 0);
        taskEnd.setHours(0, 0, 0, 0);

        if (now < taskStart) {
          // 当前日期在开始日期之前，未开始
          status = 'not_started';
        } else if (now > taskEnd) {
          // 当前日期超过结束日期，判断是否完成
          status = item.personMonths && item.personMonths > 0 ? 'completed' : 'delayed';
        } else {
          // 当前日期在开始和结束日期之间，进行中
          status = 'in_progress';
        }

        // 应用状态筛选
        if (filters.value.status.length > 0 && !filters.value.status.includes(status)) {
          return null;
        }

        return {
          id: item.id,
          name: item.function || plan.name || '未命名功能',
          start: startDate,
          end: endDate,
          developGroup: item.developGroup || '未分组',
          personMonths: item.personMonths || 0,
          status: status,
          targetYear: item.targetYear || new Date().getFullYear()
        };
      })
      .filter(item => item !== null) as any[];

    ganttData.value = processedData;

    // 生成日期范围
    if (processedData.length > 0) {
      // 计算所有任务的最小开始日期和最大结束日期
      const allStartDates = processedData.map(task => task.start.getTime());
      const allEndDates = processedData.map(task => task.end.getTime());
      const minDate = new Date(Math.min(...allStartDates));
      const maxDate = new Date(Math.max(...allEndDates));

      // 如果用户选择了日期范围，使用用户选择的范围
      if (dateRange.value && dateRange.value.length === 2) {
        const [start, end] = dateRange.value;
        if (start && end) {
          dateRangeArray.value = generateDateRange(new Date(start), new Date(end));
        }
      } else {
        // 否则使用任务的时间范围，根据视图类型扩展
        if (viewType.value === 'month') {
          // 月视图：显示所有年份的所有月份（与年视图相同的范围）
          // 从任务最早日期所在年份的1月1日，到任务最晚日期所在年份的12月31日
          const startYear = minDate.getFullYear();
          const endYear = maxDate.getFullYear();
          const startDate = new Date(startYear, 0, 1); // 起始年份的1月1日
          const endDate = new Date(endYear, 11, 31); // 结束年份的12月31日
          dateRangeArray.value = generateDateRange(startDate, endDate);
        } else {
          // 年视图：前后各扩展1年
          minDate.setFullYear(minDate.getFullYear() - 1);
          maxDate.setFullYear(maxDate.getFullYear() + 1);
          dateRangeArray.value = generateDateRange(minDate, maxDate);
        }
      }
    } else {
      // 如果没有任务数据，根据视图类型显示默认范围
      const now = new Date();
      const currentYear = now.getFullYear();
      
      let startDate: Date;
      let endDate: Date;

      if (viewType.value === 'month') {
        // 月视图：显示最近3年的所有月份（与年视图相同的范围）
        const startYear = currentYear - 3;
        startDate = new Date(startYear, 0, 1); // 起始年份的1月1日
        endDate = new Date(currentYear, 11, 31); // 当前年份的12月31日
      } else {
        // 年视图：最近3年
        startDate = new Date();
        endDate = new Date();
        startDate.setFullYear(startDate.getFullYear() - 3);
        startDate.setMonth(0, 1); // 设置为年初
      }

      dateRangeArray.value = generateDateRange(startDate, endDate);
    }

    // console.log('甘特图数据:', processedData);
    // console.log('日期范围:', dateRangeArray.value);

    // 等待DOM更新后，滚动到当前时间位置
    await nextTick();
    scrollToCurrentTime();

  } catch (error) {
    console.error('加载甘特图数据失败', error);
    ElMessage.error('加载数据失败');
  } finally {
    loading.value = false;
  }
};

// 滚动到当前时间位置
const scrollToCurrentTime = () => {
  if (!ganttScrollRef.value || dateRangeArray.value.length === 0) {
    return;
  }

  // 使用 requestAnimationFrame 延迟执行，避免阻塞渲染
  requestAnimationFrame(() => {
    if (!ganttScrollRef.value) return;

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    // 找到当前时间对应的日期单元格位置
    let currentIndex = -1;
    let currentPosition = 0;

    if (viewType.value === 'month') {
      // 月视图：直接计算索引，避免遍历
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      const firstItem = dateRangeArray.value[0];
      if (firstItem && firstItem.year && firstItem.month) {
        const startYear = firstItem.year;
        const startMonth = firstItem.month;
        const monthDiff = (currentYear - startYear) * 12 + (currentMonth - startMonth);
        if (monthDiff >= 0 && monthDiff < dateRangeArray.value.length) {
          currentIndex = monthDiff;
        }
      }
      if (currentIndex >= 0) {
        const taskNameWidth = 200;
        const cellWidth = 80;
        currentPosition = taskNameWidth + currentIndex * cellWidth - (ganttScrollRef.value.clientWidth / 2) + (cellWidth / 2);
      }
    }

    // 滚动到当前位置
    if (currentPosition >= 0 && ganttScrollRef.value) {
      ganttScrollRef.value.scrollTo({
        left: Math.max(0, currentPosition),
        behavior: 'smooth'
      });
    }
  });
};

// 计算月份范围
const calculateMonthRange = (tasks: any[]): string[] => {
  if (tasks.length === 0) return [];

  // 找出最小开始月份和最大结束月份
  let minDate = new Date(tasks[0].start);
  let maxDate = new Date(tasks[0].end);

  tasks.forEach(task => {
    const start = new Date(task.start);
    const end = new Date(task.end);
    if (start < minDate) minDate = start;
    if (end > maxDate) maxDate = end;
  });

  // 生成月份数组
  const months: string[] = [];
  const current = new Date(minDate);
  current.setDate(1); // 设置为月初

  while (current <= maxDate) {
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, '0');
    months.push(`${year}-${month}`);
    current.setMonth(current.getMonth() + 1);
  }

  return months;
};

// 判断任务是否覆盖该月份
const isTaskCoverMonth = (task: any, year: number, month: number): boolean => {
  const taskStart = new Date(task.start);
  const taskEnd = new Date(task.end);
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0);

  return taskStart <= monthEnd && taskEnd >= monthStart;
};

// 获取状态颜色
const getStatusColor = (status: string): string => {
  const colorMap: { [key: string]: string } = {
    'not_started': '909399',
    'in_progress': '409EFF',
    'completed': '67C23A',
    'delayed': 'F56C6C'
  };
  return colorMap[status] || '909399';
};

// 导出 Excel 甘特图
const exportGanttData = async () => {
  if (ganttData.value.length === 0) {
    ElMessage.warning('没有数据可导出');
    return;
  }

  try {
    ElMessage.info('正在生成 Excel 文件...');

    // 计算月份范围
    const monthRange = calculateMonthRange(ganttData.value);

    if (monthRange.length === 0) {
      ElMessage.warning('无法计算有效的时间范围');
      return;
    }

    // 创建 Excel 工作簿
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('项目排期');

    // 设置表头
    const headerRow = worksheet.addRow(['功能ID', '功能名称', '年份', '开发分组', '开始日期', '结束日期', '状态', ...monthRange.map(month => {
      const parts = month.split('-');
      if (parts.length !== 2) return month;
      const [year, monthNum] = parts;
      return `${year}年${monthNum}月`;
    })]);

    // 设置表头样式
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, size: 12 };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF5F7FA' }
      };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });

    // 设置列宽
    worksheet.getColumn(1).width = 12; // 功能ID
    worksheet.getColumn(2).width = 25; // 功能名称
    worksheet.getColumn(3).width = 10; // 年份
    worksheet.getColumn(4).width = 15; // 开发分组
    worksheet.getColumn(5).width = 12; // 开始日期
    worksheet.getColumn(6).width = 12; // 结束日期
    worksheet.getColumn(7).width = 10; // 状态
    monthRange.forEach((_, index) => {
      worksheet.getColumn(index + 8).width = 12; // 月份列（从第8列开始）
    });

    // 填充数据行
    ganttData.value.forEach(task => {
      const startDateStr = task.start ? task.start.toISOString().split('T')[0] : '';
      const endDateStr = task.end ? task.end.toISOString().split('T')[0] : '';
      const statusText = getStatusText(task.status);

      const row = worksheet.addRow([
        task.id || '',
        task.name || '未命名功能',
        task.targetYear || '',
        task.developGroup || '未分组',
        startDateStr,
        endDateStr,
        statusText
      ]);

      // 填充月份列
      monthRange.forEach((month, index) => {
        const parts = month.split('-');
        if (parts.length !== 2) return;
        const [year, monthNum] = parts;
        if (!year || !monthNum) return;
        const yearNum = parseInt(year);
        const monthIndex = parseInt(monthNum);

        const cell = row.getCell(index + 8); // +8 因为前面有功能ID、功能名称、年份、开发分组、开始日期、结束日期、状态七列

        if (isTaskCoverMonth(task, yearNum, monthIndex)) {
          // 只填充背景色，不填充文字
          cell.value = '';
          cell.alignment = { horizontal: 'center', vertical: 'middle' };

          // 设置背景色
          const color = getStatusColor(task.status);
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: color }
          };
        } else {
          // 空单元格也要设置对齐和边框
          cell.value = '';
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        }

        // 设置边框
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      // 设置固定列样式
      const idCell = row.getCell(1); // 功能ID
      const nameCell = row.getCell(2); // 功能名称
      const yearCell = row.getCell(3); // 年份
      const groupCell = row.getCell(4); // 开发分组
      const startDateCell = row.getCell(5); // 开始日期
      const endDateCell = row.getCell(6); // 结束日期
      const statusCell = row.getCell(7); // 状态
      
      // 功能ID和功能名称左对齐
      [idCell, nameCell].forEach(cell => {
        cell.font = { size: 12 };
        cell.alignment = { horizontal: 'left', vertical: 'middle' };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      // 其他列样式
      [yearCell, groupCell, startDateCell, endDateCell, statusCell].forEach(cell => {
        cell.font = { size: 12 };
        cell.alignment = { horizontal: 'left', vertical: 'middle' };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      // 年份列、日期列和状态列居中显示
      yearCell.alignment = { horizontal: 'center', vertical: 'middle' };
      startDateCell.alignment = { horizontal: 'center', vertical: 'middle' };
      endDateCell.alignment = { horizontal: 'center', vertical: 'middle' };
      statusCell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    // 冻结前两列（功能ID、功能名称）
    worksheet.views = [
      {
        state: 'frozen',
        xSplit: 2,
        ySplit: 1,
        topLeftCell: 'C2',
        activeCell: 'C2'
      }
    ];

    // 生成文件并下载
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `排期数据_${new Date().toISOString().split('T')[0]}.xlsx`;
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    ElMessage.success('Excel 文件导出成功');
  } catch (error) {
    console.error('导出 Excel 失败:', error);
    ElMessage.error('导出失败：' + (error instanceof Error ? error.message : '未知错误'));
  }
};

// 刷新数据
const handleRefresh = async () => {
  await loadGanttData();
  ElMessage.success('数据已刷新');
};

// 向左滚动
const scrollLeft = () => {
  if (!ganttScrollRef.value) {
    console.warn('ganttScrollRef.value 为空');
    return;
  }
  
  const scrollAmount = getScrollAmount();
  const currentScrollLeft = ganttScrollRef.value.scrollLeft;
  const newScrollLeft = Math.max(0, currentScrollLeft - scrollAmount);
  
  console.log('向左滚动:', {
    scrollAmount,
    currentScrollLeft,
    newScrollLeft,
    scrollWidth: ganttScrollRef.value.scrollWidth,
    clientWidth: ganttScrollRef.value.clientWidth
  });
  
  ganttScrollRef.value.scrollTo({
    left: newScrollLeft,
    behavior: 'smooth'
  });
};

// 向右滚动
const scrollRight = () => {
  if (!ganttScrollRef.value) {
    console.warn('ganttScrollRef.value 为空');
    return;
  }
  
  const scrollAmount = getScrollAmount();
  const currentScrollLeft = ganttScrollRef.value.scrollLeft;
  const maxScrollLeft = ganttScrollRef.value.scrollWidth - ganttScrollRef.value.clientWidth;
  const newScrollLeft = Math.min(maxScrollLeft, currentScrollLeft + scrollAmount);
  
  console.log('向右滚动:', {
    scrollAmount,
    currentScrollLeft,
    newScrollLeft,
    maxScrollLeft,
    scrollWidth: ganttScrollRef.value.scrollWidth,
    clientWidth: ganttScrollRef.value.clientWidth,
    dateRangeLength: dateRangeArray.value.length
  });
  
  ganttScrollRef.value.scrollTo({
    left: newScrollLeft,
    behavior: 'smooth'
  });
};

// 根据视图类型计算滚动距离
const getScrollAmount = (): number => {
  if (viewType.value === 'month') {
    return 400; // 月视图：滚动约5个月的宽度（80px * 5）
  } else {
    return 600; // 年视图：滚动约5年的宽度（120px * 5）
  }
};


// 初始化
onMounted(async () => {
  // 等待DOM渲染完成
  await nextTick();

  // 如果store中没有数据，从后端加载
  if (functionStore.functionList.length === 0) {
    await (functionStore as any).loadFromBackend();
  }

  // 加载甘特图数据
  await loadGanttData();
});

// 监听数据变化
watch(() => functionStore.functionList, () => {
  loadGanttData();
}, { deep: true });

// 监听 planScheduleStore 的变化，当计划数据更新时重新加载甘特图
watch(() => planScheduleStore.plans, () => {
  loadGanttData();
}, { deep: true });
</script>

<style scoped>
.gantt-wrapper {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.gantt-container {
  width: 100%;
  flex: 1;
  min-height: 0;
  position: relative;
  background: white;
  border-radius: 4px;
}

.custom-gantt {
  width: 100%;
  height: 100%;
  min-height: 400px;
  overflow: auto;
}

/* 甘特图头部 */
.gantt-header {
  display: flex;
  border-bottom: 2px solid #e0e0e0;
  background: #fafafa;
  position: sticky;
  top: 0;
  z-index: 15;
  width: max-content;
  min-width: 100%;
}

.task-name-header {
  width: 200px;
  min-width: 200px;
  max-width: 200px;
  flex-shrink: 0;
  padding: 12px 16px;
  font-weight: 600;
  color: #303133;
  border-right: 1px solid #e0e0e0;
  background: #f5f7fa;
  position: sticky;
  left: 0;
  z-index: 20;
  box-shadow: 2px 0 4px rgba(0, 0, 0, 0.1);
}

.timeline-header {
  display: flex;
  flex: 1;
  min-width: 0;
  width: max-content;
}

.date-cell {
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 500;
  border-right: 1px solid #e0e0e0;
  background: white;
  flex-direction: column;
}

/* 日视图：40px宽度 */
.date-cell[data-view="day"] {
  width: 40px;
  min-width: 40px;
}

/* 月视图：80px宽度 */
.date-cell[data-view="month"] {
  width: 80px;
  min-width: 80px;
}

/* 年视图：120px宽度 */
.date-cell[data-view="year"] {
  width: 120px;
  min-width: 120px;
}

.date-cell.weekend {
  background: #f9f9f9;
  color: #909399;
}

.date-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.date-cell-year .date-display {
  flex-direction: row;
  gap: 4px;
}

.date-cell-month .date-display {
  flex-direction: row;
  gap: 4px;
  align-items: center;
}

.date-month-year-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  position: relative;
}

.date-month-year-group .expand-icon {
  position: absolute;
  top: -2px;
  right: -8px;
  font-size: 10px;
}

.date-day {
  font-size: 14px;
  font-weight: 600;
}

.date-week {
  font-size: 10px;
  color: #909399;
}

.date-month {
  font-size: 14px;
  font-weight: 600;
}

.date-year {
  font-size: 16px;
  font-weight: 600;
}

.date-year-small {
  font-size: 11px;
  color: #909399;
  margin-top: 2px;
}

.date-month-year-small {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  margin-top: 2px;
}

.date-month-small {
  font-size: 10px;
  color: #909399;
}

/* 甘特图内容 */
.gantt-body {
  width: 100%;
}

.gantt-row {
  display: flex;
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.2s;
  width: max-content;
  min-width: 100%;
}

.gantt-row:hover {
  background-color: #f5f7fa;
}

.gantt-row:hover .task-name {
  background-color: #f5f7fa;
}

.task-name {
  width: 200px;
  min-width: 200px;
  max-width: 200px;
  flex-shrink: 0;
  padding: 12px 16px;
  border-right: 1px solid #e0e0e0;
  font-size: 14px;
  color: #303133;
  background: white;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  position: sticky;
  left: 0;
  z-index: 10;
  box-shadow: 2px 0 4px rgba(0, 0, 0, 0.1);
  transition: background-color 0.2s;
}

.timeline {
  display: flex;
  flex: 1;
  min-width: 0;
  width: max-content;
}

.timeline .date-cell {
  height: 40px;
  border-right: 1px solid #f0f0f0;
  position: relative;
  cursor: pointer;
  transition: all 0.2s;
}

.timeline .date-cell.weekend {
  background: #f9f9f9;
}

/* 根据视图类型设置timeline单元格宽度 */
.timeline .date-cell[data-view="day"] {
  width: 40px;
  min-width: 40px;
}

.timeline .date-cell[data-view="month"] {
  width: 80px;
  min-width: 80px;
}

.timeline .date-cell[data-view="year"] {
  width: 120px;
  min-width: 120px;
}

/* 任务高亮样式 */
.timeline .date-cell.not_started {
  background: linear-gradient(135deg, #909399 0%, #b1b3b8 100%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.3);
}

.timeline .date-cell.in_progress {
  background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.3);
}

.timeline .date-cell.completed {
  background: linear-gradient(135deg, #67C23A 0%, #85ce61 100%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.3);
}

.timeline .date-cell.delayed {
  background: linear-gradient(135deg, #F56C6C 0%, #f78989 100%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.3);
}

.timeline .date-cell.weekend.not_started,
.timeline .date-cell.weekend.in_progress,
.timeline .date-cell.weekend.completed,
.timeline .date-cell.weekend.delayed {
  opacity: 0.8;
}

.timeline .date-cell:hover::after {
  content: '';
  position: absolute;
  top: 1px;
  left: 1px;
  right: 1px;
  bottom: 1px;
  border: 1px solid #303133;
  border-radius: 2px;
}

.no-data {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 400px;
  width: 100%;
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
  margin-bottom: 15px;
}

.filter-control-label {
  font-size: 13px;
  color: #606266;
  margin-bottom: 8px;
  font-weight: 500;
}

.filter-select {
  width: 100%;
}

.filter-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.filter-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 3px 0;
}

.filter-label {
  font-size: 13px;
  color: #606266;
}

.no-filter {
  padding: 8px 0;
  text-align: center;
}

/* 统计信息样式 */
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

.stat-value.not-started {
  color: #909399;
}

.stat-value.in-progress {
  color: #409EFF;
}

.stat-value.completed {
  color: #67C23A;
}

.stat-value.delayed {
  color: #F56C6C;
}

/* 图例样式 */
.legend-item {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.legend-color {
  width: 16px;
  height: 16px;
  border-radius: 3px;
  margin-right: 8px;
  border: 1px solid rgba(0, 0, 0, 0.1);
}

.legend-color.not-started {
  background: linear-gradient(135deg, #909399 0%, #b1b3b8 100%);
}

.legend-color.in-progress {
  background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
}

.legend-color.completed {
  background: linear-gradient(135deg, #67C23A 0%, #85ce61 100%);
}

.legend-color.delayed {
  background: linear-gradient(135deg, #F56C6C 0%, #f78989 100%);
}

.legend-color.weekend {
  background: #f9f9f9;
  border: 1px solid #e0e0e0;
}

.legend-label {
  font-size: 13px;
  color: #606266;
}

.header-search-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
}

.view-type-bar {
  padding: 10px 16px;
  background: #f5f7fa;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.scroll-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.date-cell-year,
.date-cell-month {
  cursor: pointer;
  user-select: none;
  transition: background-color 0.2s;
}

.date-cell-year:hover,
.date-cell-month:hover {
  background-color: #ecf5ff !important;
}

.date-cell-year.expanded,
.date-cell-month.expanded {
  background-color: #e1f3ff;
}

.expand-icon {
  font-size: 12px;
  margin-left: 4px;
  transition: transform 0.3s;
  color: #909399;
}

.expand-icon.expanded {
  transform: rotate(180deg);
  color: #409eff;
}
</style>