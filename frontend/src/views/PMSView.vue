<template>
  <div class="pms-view" :data-view="viewType">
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
          <el-select v-model="filters.phase" placeholder="阶段" clearable style="width: 150px; margin-right: 10px;"
            @change="loadGanttData">
            <el-option v-for="item in phaseOptions" :key="item" :label="item" :value="item" />
          </el-select>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            @change="handleDateRangeChange"
            style="width: 300px;"
          />
        </div>
      </template>

      <template #titleActions>
        <el-button type="default" size="small" @click="handleRefresh" title="刷新">
          <el-icon>
            <Refresh />
          </el-icon>
          刷新
        </el-button>
        <el-button type="primary" @click="exportGanttData">
          <el-icon>
            <Download />
          </el-icon>
          导出
        </el-button>
      </template>

      <template #main>
        <!-- 视图切换按钮行 -->
        <div class="view-type-bar">
          <el-radio-group v-model="viewType" size="small" @change="handleViewTypeChange">
            <el-radio-button label="day">日视图</el-radio-button>
            <el-radio-button label="month">月视图</el-radio-button>
            <el-radio-button label="year">年视图</el-radio-button>
          </el-radio-group>
          <div class="scroll-controls">
            <el-button 
              type="default" 
              size="small" 
              :icon="ArrowLeft" 
              @click="scrollLeft"
              title="向左滚动"
            />
            <el-button 
              type="default" 
              size="small" 
              :icon="ArrowRight" 
              @click="scrollRight"
              title="向右滚动"
            />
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
                  <div 
                    v-if="viewType === 'year' && !date.isExpanded"
                    class="date-cell date-cell-year"
                    :class="{ 'expanded': isYearExpanded(date.year) }"
                    :data-view="viewType"
                    @click="toggleYearExpand(date.year)"
                  >
                    <div class="date-display">
                      <div class="date-year">{{ date.year }}年</div>
                      <el-icon class="expand-icon" :class="{ 'expanded': isYearExpanded(date.year) }">
                        <ArrowDown />
                      </el-icon>
                    </div>
                  </div>
                  
                  <!-- 展开的月份单元格（年视图下） -->
                  <template v-if="viewType === 'year' && date.isExpanded">
                    <div 
                      v-for="month in date.months"
                      :key="`${date.year}-${month.month}`"
                      class="date-cell date-cell-month"
                      :class="{ 'expanded': isMonthExpanded(date.year, month.month) }"
                      :data-view="'month'"
                      @click.stop="toggleMonthExpand(date.year, month.month)"
                    >
                      <div class="date-display">
                        <div class="date-month">{{ month.month }}月</div>
                        <el-icon class="expand-icon" :class="{ 'expanded': isMonthExpanded(date.year, month.month) }">
                          <ArrowDown />
                        </el-icon>
                      </div>
                    </div>
                  </template>
                  
                  <!-- 展开的日期单元格（月视图下） -->
                  <template v-if="viewType === 'year' && date.isExpanded">
                    <template v-for="month in date.months" :key="`${date.year}-${month.month}`">
                      <template v-if="isMonthExpanded(date.year, month.month)">
                        <div 
                          v-for="day in month.days"
                          :key="`${date.year}-${month.month}-${day.day}`"
                          class="date-cell date-cell-day"
                          :class="{ 'weekend': day.isWeekend }"
                          :data-view="'day'"
                        >
                          <div class="date-display">
                            <div class="date-day">{{ day.day }}</div>
                            <div class="date-week" v-show="day.day === 1 || day.day < 7">{{ day.month }}月</div>
                          </div>
                        </div>
                      </template>
                    </template>
                  </template>
                  
                  <!-- 月份单元格（月视图下，可点击展开日期） -->
                  <div 
                    v-if="viewType === 'month' && !date.isExpanded"
                    class="date-cell date-cell-month"
                    :class="{ 'expanded': isMonthExpanded(date.year, date.month) }"
                    :data-view="viewType"
                    @click="toggleMonthExpand(date.year, date.month)"
                  >
                    <div class="date-display">
                      <div class="date-month">{{ date.month }}月</div>
                      <el-icon class="expand-icon" :class="{ 'expanded': isMonthExpanded(date.year, date.month) }">
                        <ArrowDown />
                      </el-icon>
                    </div>
                  </div>
                  
                  <!-- 展开的日期单元格（月视图下） -->
                  <template v-if="viewType === 'month' && date.isExpanded">
                    <div 
                      v-for="day in date.days"
                      :key="`${date.year}-${date.month}-${day.day}`"
                      class="date-cell date-cell-day"
                      :class="{ 'weekend': day.isWeekend }"
                      :data-view="'day'"
                    >
                      <div class="date-display">
                        <div class="date-day">{{ day.day }}</div>
                        <div class="date-week" v-show="day.day === 1 || day.day < 7">{{ day.month }}月</div>
                      </div>
                    </div>
                  </template>
                  
                  <!-- 日期单元格（日视图下） -->
                  <div 
                    v-if="viewType === 'day'"
                    class="date-cell date-cell-day"
                    :class="{ 'weekend': date.isWeekend }"
                    :data-view="viewType"
                  >
                    <div class="date-display">
                      <div class="date-day">{{ date.day }}</div>
                      <div class="date-week" v-show="date.day === 1 || date.day < 7">{{ date.month }}月</div>
                    </div>
                  </div>
                </template>
              </div>
            </div>

            <!-- 甘特图内容 -->
            <div class="gantt-body">
              <div 
                v-for="task in ganttData" 
                :key="task.id"
                class="gantt-row"
              >
                <!-- 任务名称 -->
                <div class="task-name">{{ task.name }}</div>
                
                <!-- 时间线 -->
                <div class="timeline">
                  <template v-for="date in dateRangeArray" :key="date.dateString">
                    <!-- 年份单元格（年视图下） -->
                    <div 
                      v-if="viewType === 'year' && !date.isExpanded"
                      class="date-cell date-cell-year"
                      :class="{ 
                        'expanded': isYearExpanded(date.year),
                        [task.status]: isDateInTaskRange(date, task)
                      }"
                      :data-view="viewType"
                      :title="getCellTitle(task, date)"
                    ></div>
                    
                    <!-- 展开的月份单元格（年视图下） -->
                    <template v-if="viewType === 'year' && date.isExpanded">
                      <div 
                        v-for="month in date.months"
                        :key="`${date.year}-${month.month}`"
                        class="date-cell date-cell-month"
                        :class="{ 
                          'expanded': isMonthExpanded(date.year, month.month),
                          [task.status]: isDateInTaskRange(month, task)
                        }"
                        :data-view="'month'"
                        :title="getCellTitle(task, month)"
                      ></div>
                    </template>
                    
                    <!-- 展开的日期单元格（年视图下） -->
                    <template v-if="viewType === 'year' && date.isExpanded">
                      <template v-for="month in date.months" :key="`${date.year}-${month.month}`">
                        <template v-if="isMonthExpanded(date.year, month.month)">
                          <div 
                            v-for="day in month.days"
                            :key="`${date.year}-${month.month}-${day.day}`"
                            class="date-cell date-cell-day"
                            :class="{ 
                              'weekend': day.isWeekend,
                              [task.status]: isDateInTaskRange(day, task)
                            }"
                            :data-view="'day'"
                            :title="getCellTitle(task, day)"
                          ></div>
                        </template>
                      </template>
                    </template>
                    
                    <!-- 月份单元格（月视图下） -->
                    <div 
                      v-if="viewType === 'month' && !date.isExpanded"
                      class="date-cell date-cell-month"
                      :class="{ 
                        'expanded': isMonthExpanded(date.year, date.month),
                        [task.status]: isDateInTaskRange(date, task)
                      }"
                      :data-view="viewType"
                      :title="getCellTitle(task, date)"
                    ></div>
                    
                    <!-- 展开的日期单元格（月视图下） -->
                    <template v-if="viewType === 'month' && date.isExpanded">
                      <div 
                        v-for="day in date.days"
                        :key="`${date.year}-${date.month}-${day.day}`"
                        class="date-cell date-cell-day"
                        :class="{ 
                          'weekend': day.isWeekend,
                          [task.status]: isDateInTaskRange(day, task)
                        }"
                        :data-view="'day'"
                        :title="getCellTitle(task, day)"
                      ></div>
                    </template>
                    
                    <!-- 日期单元格（日视图下） -->
                    <div 
                      v-if="viewType === 'day'"
                      class="date-cell date-cell-day"
                      :class="{ 
                        'weekend': date.isWeekend,
                        [task.status]: isDateInTaskRange(date, task)
                      }"
                      :data-view="viewType"
                      :title="getCellTitle(task, date)"
                    ></div>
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

              <!-- 阶段筛选 -->
              <div class="filter-control-group">
                <div class="filter-control-label">阶段：</div>
                <el-select v-model="filters.phases" multiple placeholder="选择阶段" clearable @change="handleFilterChange"
                  class="filter-select">
                  <el-option v-for="phase in phaseOptions" :key="phase" :label="phase" :value="phase" />
                </el-select>
              </div>

              <!-- 状态筛选 -->
              <div class="filter-control-group">
                <div class="filter-control-label">状态：</div>
                <el-select v-model="filters.status" multiple placeholder="选择状态" clearable @change="handleFilterChange"
                  class="filter-select">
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
                <div class="filter-item" v-if="filters.phases.length > 0">
                  <span class="filter-label">阶段：</span>
                  <el-tag v-for="phase in filters.phases" :key="phase" size="small" closable
                    @close="filters.phases = filters.phases.filter(p => p !== phase)" style="margin-right: 5px;">
                    {{ phase }}
                  </el-tag>
                </div>
                <div class="filter-item" v-if="filters.status.length > 0">
                  <span class="filter-label">状态：</span>
                  <el-tag v-for="status in filters.status" :key="status" size="small" closable
                    @close="filters.status = filters.status.filter(s => s !== status)" style="margin-right: 5px;">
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
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { Refresh, Download, ArrowDown, ArrowLeft, ArrowRight } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { usePlanScheduleStore } from '../stores/planScheduleStore';
import PhoenixPage from '../components/PhoenixPage.vue';

const attributesExpanded = ref(true);
const functionStore = useFunctionStore();
const planScheduleStore = usePlanScheduleStore();
const loading = ref(false);
const searchKeyword = ref('');

// 筛选条件
const filters = ref({
  developGroup: '',
  developGroups: [] as string[],
  phases: [] as string[],
  phase: '',
  status: [] as string[],
});

const dateRange = ref<string[]>([]);

// 视图类型：day(日视图)、month(月视图)、year(年视图)
const viewType = ref<'day' | 'month' | 'year'>('day');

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

const phaseOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList
    .map(item => item.phase)
    .filter((x): x is string => Boolean(x)))];
});

// 计算属性：统计信息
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
    filters.value.phases.length > 0 ||
    filters.value.status.length > 0 ||
    dateRange.value.length > 0
  );
});

// 状态文本映射
const getStatusText = (status: string) => {
  const map: { [key: string]: string } = {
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

// 处理日期范围变化
const handleDateRangeChange = () => {
  loadGanttData();
};

// 处理视图类型变化
const handleViewTypeChange = () => {
  // 切换视图时清空展开状态
  expandedYears.value.clear();
  expandedMonths.value.clear();
  loadGanttData();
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
  if (viewType.value === 'day') {
    // 日视图：每天一个单元格
    const dates = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const dateString = currentDate.toISOString().split('T')[0];
      const day = currentDate.getDate();
      const month = currentDate.getMonth() + 1;
      const isWeekend = currentDate.getDay() === 0 || currentDate.getDay() === 6;
      
      dates.push({
        date: new Date(currentDate),
        dateString,
        day,
        month,
        year: currentDate.getFullYear(),
        isWeekend,
        startDate: new Date(currentDate),
        endDate: new Date(currentDate)
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return dates;
  } else if (viewType.value === 'month') {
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
      
      const isExpanded = isMonthExpanded(year, month);
      
      const monthItem: any = {
        date: new Date(monthStart),
        dateString,
        day: 1,
        month,
        year,
        isWeekend: false,
        startDate: monthStart,
        endDate: monthEnd,
        isExpanded
      };
      
      // 如果月份被展开，生成该月的所有日期
      if (isExpanded) {
        const days = [];
        const dayDate = new Date(monthStart);
        while (dayDate <= monthEnd) {
          const day = dayDate.getDate();
          const dayMonth = dayDate.getMonth() + 1;
          const dayYear = dayDate.getFullYear();
          const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
          
          days.push({
            date: new Date(dayDate),
            dateString: dayDate.toISOString().split('T')[0],
            day,
            month: dayMonth,
            year: dayYear,
            isWeekend,
            startDate: new Date(dayDate),
            endDate: new Date(dayDate)
          });
          
          dayDate.setDate(dayDate.getDate() + 1);
        }
        monthItem.days = days;
      }
      
      dates.push(monthItem);
      
      // 移动到下一个月
      currentDate.setMonth(currentDate.getMonth() + 1);
    }
    
    return dates;
  } else {
    // 年视图：每年一个单元格，如果展开则包含该年的月份
    const dates = [];
    const currentDate = new Date(startDate);
    currentDate.setMonth(0, 1); // 设置为年初
    
    while (currentDate <= endDate) {
      const year = currentDate.getFullYear();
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
          const monthIsExpanded = isMonthExpanded(year, m);
          
          const monthItem: any = {
            date: new Date(monthStart),
            dateString: `${year}-${String(m).padStart(2, '0')}`,
            day: 1,
            month: m,
            year,
            isWeekend: false,
            startDate: monthStart,
            endDate: monthEnd,
            isExpanded: monthIsExpanded
          };
          
          // 如果月份也被展开，生成该月的所有日期
          if (monthIsExpanded) {
            const days = [];
            const dayDate = new Date(monthStart);
            while (dayDate <= monthEnd) {
              const day = dayDate.getDate();
              const dayMonth = dayDate.getMonth() + 1;
              const dayYear = dayDate.getFullYear();
              const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
              
              days.push({
                date: new Date(dayDate),
                dateString: dayDate.toISOString().split('T')[0],
                day,
                month: dayMonth,
                year: dayYear,
                isWeekend,
                startDate: new Date(dayDate),
                endDate: new Date(dayDate)
              });
              
              dayDate.setDate(dayDate.getDate() + 1);
            }
            monthItem.days = days;
          }
          
          months.push(monthItem);
        }
        yearItem.months = months;
      }
      
      dates.push(yearItem);
      
      // 移动到下一年
      currentDate.setFullYear(currentDate.getFullYear() + 1);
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
  
  // 判断单元格类型：优先判断年份单元格（未展开）
  // 年份单元格（未展开）：有year属性，且没有months属性（或months是undefined），且isExpanded为false或undefined
  if (dateItem.year !== undefined && dateItem.months === undefined && (!dateItem.isExpanded || dateItem.isExpanded === false)) {
    // 年份单元格（未展开）：使用年份的开始和结束日期
    rangeStart = new Date(dateItem.startDate);
    rangeEnd = new Date(dateItem.endDate);
  }
  // 日期单元格：有day属性，且day不等于month（不是月份单元格的默认day值）
  else if (dateItem.day !== undefined && dateItem.day !== dateItem.month && dateItem.months === undefined) {
    // 日期单元格：使用单个日期
    rangeStart = new Date(dateItem.date);
    rangeEnd = new Date(dateItem.date);
  } 
  // 月份单元格：有month属性，且没有months属性（不是年份展开后的月份数组）
  else if (dateItem.month !== undefined && dateItem.months === undefined) {
    // 月份单元格（无论是否展开，都使用月份的开始和结束日期）
    rangeStart = new Date(dateItem.startDate);
    rangeEnd = new Date(dateItem.endDate);
  } 
  // 年份展开后的月份单元格：有year和month属性，且months是数组
  else if (dateItem.year !== undefined && dateItem.months !== undefined && dateItem.month !== undefined) {
    // 年份展开后的月份单元格
    rangeStart = new Date(dateItem.startDate);
    rangeEnd = new Date(dateItem.endDate);
  }
  else {
    // 默认使用startDate和endDate
    rangeStart = new Date(dateItem.startDate || dateItem.date);
    rangeEnd = new Date(dateItem.endDate || dateItem.date);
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
  if (viewType.value === 'day') {
    dateStr = dateItem.date.toLocaleDateString('zh-CN');
  } else if (viewType.value === 'month') {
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

    if (filters.value.phases.length > 0) {
      data = data.filter(item => item.phase && filters.value.phases.includes(item.phase));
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
        
        // 使用计划中的排期时间
        const startDate = new Date(plan.startDate);
        const endDate = new Date(plan.endDate);
        
        // 计算任务状态
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        
        let status = 'in_progress'; // 默认进行中
        
        // 重置时间为0点进行比较
        const taskStart = new Date(startDate);
        const taskEnd = new Date(endDate);
        taskStart.setHours(0, 0, 0, 0);
        taskEnd.setHours(0, 0, 0, 0);
        
        if (now > taskEnd) {
          // 当前日期超过结束日期，判断是否完成
          status = item.personMonths && item.personMonths > 0 ? 'completed' : 'delayed';
        } else if (now < taskStart) {
          // 当前日期在开始日期之前，应该是未开始，但这里我们简化处理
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
          phase: item.phase || '未设置阶段',
          personMonths: item.personMonths || 0,
          status: status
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
        if (viewType.value === 'day') {
          // 日视图：前后各扩展7天
          minDate.setDate(minDate.getDate() - 7);
          maxDate.setDate(maxDate.getDate() + 7);
        } else if (viewType.value === 'month') {
          // 月视图：前后各扩展1个月
          minDate.setMonth(minDate.getMonth() - 1);
          maxDate.setMonth(maxDate.getMonth() + 1);
        } else {
          // 年视图：前后各扩展1年
          minDate.setFullYear(minDate.getFullYear() - 1);
          maxDate.setFullYear(maxDate.getFullYear() + 1);
        }
        dateRangeArray.value = generateDateRange(minDate, maxDate);
      }
    } else {
      // 如果没有任务数据，根据视图类型显示默认范围
      const endDate = new Date();
      const startDate = new Date();
      
      if (viewType.value === 'day') {
        // 日视图：最近30天
        startDate.setDate(startDate.getDate() - 30);
      } else if (viewType.value === 'month') {
        // 月视图：最近6个月
        startDate.setMonth(startDate.getMonth() - 6);
        startDate.setDate(1); // 设置为月初
      } else {
        // 年视图：最近3年
        startDate.setFullYear(startDate.getFullYear() - 3);
        startDate.setMonth(0, 1); // 设置为年初
      }
      
      dateRangeArray.value = generateDateRange(startDate, endDate);
    }
    
    console.log('甘特图数据:', processedData);
    console.log('日期范围:', dateRangeArray.value);
    
  } catch (error) {
    console.error('加载甘特图数据失败', error);
    ElMessage.error('加载数据失败');
  } finally {
    loading.value = false;
  }
};

// 导出数据
const exportGanttData = () => {
  if (ganttData.value.length === 0) {
    ElMessage.warning('没有数据可导出');
    return;
  }

  const csvContent = [
    ['功能名称', '开发分组', '阶段', '开始日期', '结束日期', '人月数', '状态'],
    ...ganttData.value.map(item => [
      item.name,
      item.developGroup,
      item.phase,
      item.start.toISOString().split('T')[0],
      item.end.toISOString().split('T')[0],
      item.personMonths,
      getStatusText(item.status)
    ])
  ].map(row => row.join(',')).join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `排期数据_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// 刷新数据
const handleRefresh = async () => {
  await loadGanttData();
  ElMessage.success('数据已刷新');
};

// 向左滚动
const scrollLeft = () => {
  if (ganttScrollRef.value) {
    const scrollAmount = getScrollAmount();
    ganttScrollRef.value.scrollBy({
      left: -scrollAmount,
      behavior: 'smooth'
    });
  }
};

// 向右滚动
const scrollRight = () => {
  if (ganttScrollRef.value) {
    const scrollAmount = getScrollAmount();
    ganttScrollRef.value.scrollBy({
      left: scrollAmount,
      behavior: 'smooth'
    });
  }
};

// 根据视图类型计算滚动距离
const getScrollAmount = (): number => {
  if (viewType.value === 'day') {
    return 400; // 日视图：滚动约10天的宽度（40px * 10）
  } else if (viewType.value === 'month') {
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
.pms-view {
  height: 100%;
  width: 100%;
}

.gantt-container {
  width: 100%;
  height: 100%;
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

.date-cell-year .date-display,
.date-cell-month .date-display {
  flex-direction: row;
  gap: 4px;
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
.timeline .date-cell.in_progress {
  background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,0.3);
}

.timeline .date-cell.completed {
  background: linear-gradient(135deg, #67C23A 0%, #85ce61 100%);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,0.3);
}

.timeline .date-cell.delayed {
  background: linear-gradient(135deg, #F56C6C 0%, #f78989 100%);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,0.3);
}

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

/* 属性面板样式 */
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
  border: 1px solid rgba(0,0,0,0.1);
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