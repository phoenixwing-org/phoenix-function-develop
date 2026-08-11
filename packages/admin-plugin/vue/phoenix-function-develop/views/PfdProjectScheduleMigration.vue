<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <PnwPageLayout title="PMS - 项目排期管理">
    <template #actions>
      <el-button :icon="Refresh" :loading="loading" @click="loadSchedule">刷新</el-button>
      <el-button type="primary" :icon="Download" :loading="exporting" :disabled="loading || !ganttData.length" @click="exportGanttData">导出</el-button>
    </template>

    <main v-loading="loading" class="pfd-project-schedule">
      <el-alert v-if="loadError" class="pfd-pms-error" :title="loadError" type="warning" :closable="false" />
      <section class="pfd-pms-filter-bar" aria-label="项目排期筛选与视图控制">
        <div class="pfd-pms-view-controls">
          <el-radio-group v-model="viewType" size="small" aria-label="甘特视图类型" @change="handleViewTypeChange"><el-radio-button value="month">月视图</el-radio-button><el-radio-button value="year">年视图</el-radio-button></el-radio-group>
          <el-button-group><el-button :icon="ArrowLeft" title="向左滚动" @click="scrollTimeline(-1)" /><el-button :icon="ArrowRight" title="向右滚动" @click="scrollTimeline(1)" /></el-button-group>
        </div>
      </section>

      <section class="pfd-gantt-container">
        <div ref="ganttScrollRef" class="pfd-custom-gantt">
          <div class="pfd-gantt-header">
            <div class="pfd-task-name-header">功能名称</div>
            <div class="pfd-timeline-header">
              <template v-for="date in dateRangeArray" :key="date.dateString">
                <button v-if="viewType === 'year' && !date.isExpanded" class="pfd-date-cell pfd-date-cell-year" type="button" @click="toggleYearExpand(date.year)">
                  <span>{{ date.year }}年</span><el-icon><ArrowDown /></el-icon>
                </button>
                <template v-else-if="viewType === 'year' && date.isExpanded"><div v-for="month in date.months" :key="month.dateString" class="pfd-date-cell pfd-date-cell-month"><span>{{ month.month }}月</span><small v-if="month.month === 1">{{ date.year }}年</small></div></template>
                <div v-else class="pfd-date-cell pfd-date-cell-month"><span>{{ date.month }}月</span><small>{{ date.year }}年</small></div>
              </template>
            </div>
          </div>
          <div v-if="ganttData.length" class="pfd-gantt-body"><div v-for="task in ganttData" :key="task.id" class="pfd-gantt-row"><div class="pfd-task-name">{{ task.name }}</div><div class="pfd-timeline"><div v-for="date in dateRangeArray" :key="date.dateString" class="pfd-date-cell" :class="{ [task.status]: doesTaskOverlapDate(task, date) }" :title="date.dateString"></div></div></div></div>
          <el-empty v-else class="pfd-no-data" :description="loadError ? '排期读取失败' : '暂无排期数据'" />
        </div>
      </section>

      <footer class="pfd-pms-boundary"><el-tag type="info">当前读取 `plan:read`；Excel 由浏览器本地下载</el-tag><span>Legacy PMS 本身为只读甘特，不包含任务编辑或保存动作</span></footer>
    </main>
  </PnwPageLayout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ArrowDown, ArrowLeft, ArrowRight, Download, Refresh } from '@element-plus/icons-vue';
import { PnwPageLayout } from 'phoenix-wing';
import PfdProjectSchedulePrimary from '../components/PfdProjectSchedulePrimary.vue';
import { usePfdPagePrimaryContribution } from '../shell/PfdPrimaryContributions';
import { pfdBuildPmsGanttDateAxis } from '../domain/PfdPmsGanttDateAxis';
import { pfdDoesPmsGanttTaskOverlapDateCell } from '../domain/PfdPmsGanttDateRange';
import { usePfdProjectSchedule, type PfdPmsTask } from './PfdProjectScheduleController';

const ganttScrollRef = ref<HTMLElement>();
const expandedYears = ref(new Set<number>());
const {
  loading,
  exporting,
  loadError,
  searchKeyword,
  dateRange,
  viewType,
  ganttData,
  filters,
  primarySections,
  developGroupOptions,
  developGroupSource,
  targetYearOptions,
  stats,
  loadSchedule,
  exportGanttData,
} = usePfdProjectSchedule();

const dateRangeArray = computed(() => pfdBuildPmsGanttDateAxis(
  new Date(dateRange.value[0]),
  new Date(dateRange.value[1]),
  viewType.value,
  year => expandedYears.value.has(year),
));

function toggleYearExpand(year: number) {
  const next = new Set(expandedYears.value);
  if (next.has(year)) next.delete(year); else next.add(year);
  expandedYears.value = next;
}
/** Legacy 切换年月视图会折叠既有展开项，避免跨视图遗留无效展开状态。 */
function handleViewTypeChange() { expandedYears.value = new Set(); }
function scrollTimeline(direction: -1 | 1) { ganttScrollRef.value?.scrollBy({ left: direction * 320, behavior: 'smooth' }); }
function doesTaskOverlapDate(task: PfdPmsTask, date: (typeof dateRangeArray.value)[number]) { return pfdDoesPmsGanttTaskOverlapDateCell(date, task); }

usePfdPagePrimaryContribution('/function-develop/project-schedule', {
  component: PfdProjectSchedulePrimary,
  props: { model: { filters, primarySections, developGroupOptions, developGroupSource, targetYearOptions, stats, searchKeyword, dateRange, loading, loadError, loadSchedule } },
});
</script>

<style scoped>
.pfd-project-schedule { display: flex; flex-direction: column; min-height: 100%; overflow: hidden; }.pfd-pms-error { margin-bottom: 12px; }
.pfd-pms-filter-bar { display: flex; justify-content: flex-end; padding: 0 0 12px; }
.pfd-pms-view-controls { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.pfd-gantt-container { min-height: 0; flex: 1; border: 1px solid var(--el-border-color); background: var(--el-bg-color); }.pfd-custom-gantt { min-height: 400px; height: 100%; overflow: auto; }
.pfd-gantt-header,.pfd-gantt-row { display: flex; min-width: 100%; width: max-content; }.pfd-gantt-header { position: sticky; top: 0; z-index: 2; border-bottom: 2px solid var(--el-border-color); background: var(--el-fill-color-light); }
.pfd-task-name-header,.pfd-task-name { position: sticky; left: 0; z-index: 3; width: 200px; min-width: 200px; box-sizing: border-box; padding: 12px 16px; border-right: 1px solid var(--el-border-color); background: var(--el-bg-color); box-shadow: 2px 0 4px color-mix(in srgb, var(--el-text-color-primary) 10%, transparent); }.pfd-task-name-header { font-weight: 600; background: var(--el-fill-color-light); }
.pfd-timeline-header,.pfd-timeline { display: flex; }.pfd-date-cell { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 80px; min-width: 80px; min-height: 40px; box-sizing: border-box; border-right: 1px solid var(--el-border-color-lighter); background: var(--el-bg-color); color: var(--el-text-color-regular); font: inherit; }.pfd-date-cell small { color: var(--el-text-color-secondary); font-size: 11px; }.pfd-date-cell-year { width: 120px; min-width: 120px; cursor: pointer; }.pfd-gantt-row { border-bottom: 1px solid var(--el-border-color-lighter); }.pfd-gantt-row:hover .pfd-task-name { background: var(--el-fill-color-light); }.pfd-timeline .not_started { background: var(--el-color-info-light-5); }.pfd-timeline .in_progress { background: var(--el-color-primary-light-5); }.pfd-timeline .completed { background: var(--el-color-success-light-5); }.pfd-timeline .delayed { background: var(--el-color-danger-light-5); }.pfd-no-data { min-height: 300px; }.pfd-pms-boundary { display: flex; align-items: center; gap: 10px; padding-top: 12px; color: var(--el-text-color-secondary); font-size: 13px; flex-wrap: wrap; }
@media (max-width: 720px) { .pfd-pms-view-controls { width: 100%; }.pfd-custom-gantt { min-height: 320px; }.pfd-pms-boundary { align-items: flex-start; flex-direction: column; } }
</style>
