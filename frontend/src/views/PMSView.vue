<template>
  <PhoenixPage title="PMS - 项目排期管理" pfd-primary-id="pms" :attributes-expanded="attributesExpanded" :attributes-width="320"
    config-key="pms-view" @update:attributes-expanded="attributesExpanded = $event">

    <template #titleCenter>
      <div class="header-search-toolbar">
        <el-input v-model="searchKeyword" placeholder="搜索功能名称" style="width: 300px; margin-right: 10px;" clearable
          @input="loadGanttData" />
        <el-select v-model="filters.developGroup" placeholder="开发分组" clearable style="width: 150px; margin-right: 10px;"
          @change="loadGanttData">
          <el-option v-for="item in developGroupOptions" :key="item" :label="item" :value="item" />
        </el-select>
        <el-select v-model="filters.targetYears" multiple placeholder="年份" clearable
          style="width: 150px; margin-right: 10px;" @change="handleFilterChange">
          <el-option v-for="year in targetYearOptions" :key="year" :label="`${year}年`" :value="year" />
        </el-select>
        <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始日期"
          end-placeholder="结束日期" format="YYYY-MM-DD" value-format="YYYY-MM-DD" @change="handleDateRangeChange"
          style="width: 300px;" />
      </div>
    </template>

    <template #titleActions>
      <RefreshButton @click="handleRefresh" permission="plan.view" />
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
                      <div class="date-cell date-cell-month" :data-view="'month'"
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
                        @click.stop="month.month === 1 ? toggleYearExpand(date.year) : toggleMonthExpand(date.year, month.month)">
                      </div>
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
              <el-select v-model="filters.targetYears" multiple placeholder="选择年份" clearable
                @change="handleFilterChange" class="filter-select">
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
import { Download, ArrowLeft, ArrowRight, ArrowDown } from '@element-plus/icons-vue';
import PhoenixPage from '../components/PhoenixPage.vue';
import RefreshButton from '../components/RefreshButton.vue';
import { usePMSView } from './PMSView';

// 使用提取的业务逻辑
const {
  attributesExpanded,
  loading,
  searchKeyword,
  filters,
  dateRange,
  viewType,
  ganttData,
  dateRangeArray,
  ganttScrollRef,
  developGroupOptions,
  targetYearOptions,
  notStartedCount,
  inProgressCount,
  completedCount,
  delayedCount,
  hasActiveFilters,
  loadGanttData,
  handleRefresh,
  handleFilterChange,
  handleDateRangeChange,
  handleViewTypeChange,
  removeStatusFilter,
  getStatusText,
  toggleYearExpand,
  toggleMonthExpand,
  isYearExpanded,
  isMonthExpanded,
  isDateInTaskRange,
  getCellTitle,
  exportGanttData,
  scrollLeft,
  scrollRight,
  hasPermission,
} = usePMSView();
</script>
<style scoped>
@import './PMSView.css';
</style>
