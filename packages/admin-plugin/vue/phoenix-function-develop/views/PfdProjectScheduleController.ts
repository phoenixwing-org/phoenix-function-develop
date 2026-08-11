// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import type { PfdExcelCell } from '../runtime/PfdExcelRuntime.js';
import { pfdFetchPlanSchedule } from '../api/PfdPlanScheduleApi';
import { usePfdBusinessDictionary } from '../adapters/PfdBusinessDictionary';
import type { PfdPlanScheduleItem } from '../midway-types/PfdPlanScheduleTypes';

export type PfdPmsViewType = 'month' | 'year';
export type PfdPmsStatus = 'not_started' | 'in_progress' | 'completed' | 'delayed';
export type PfdPmsTask = {
  id: string;
  planId: number;
  functionId?: number;
  name: string;
  status: PfdPmsStatus;
  start: string;
  end: string;
  developGroup: string;
  targetYear: number;
};

function pfdPmsStatusText(status: PfdPmsStatus) {
  return ({ not_started: '未开始', in_progress: '进行中', completed: '已完成', delayed: '已超期' } as const)[status];
}

function pfdPmsMonthRange(tasks: readonly PfdPmsTask[]) {
  const dates = tasks.flatMap(task => [task.start, task.end])
    .filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date))
    .sort();
  if (!dates.length) return [] as string[];
  const [startYear, startMonth] = dates[0].split('-').map(Number);
  const [endYear, endMonth] = dates.at(-1)!.split('-').map(Number);
  const months: string[] = [];
  for (let year = startYear, month = startMonth; year < endYear || (year === endYear && month <= endMonth);) {
    months.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month === 13) { year += 1; month = 1; }
  }
  return months;
}

function pfdPmsCoversMonth(task: PfdPmsTask, year: number, month: number) {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const end = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  return task.start <= end && task.end >= start;
}

function pfdPmsStatus(status: string): PfdPmsStatus {
  if (status === 'not_started' || status === '未开始') return 'not_started';
  if (status === 'in_progress' || status === '进行中') return 'in_progress';
  if (status === 'completed' || status === '已完成') return 'completed';
  return 'delayed';
}

function pfdPlanYear(plan: PfdPlanScheduleItem): number {
  return plan.targetYear || new Date(plan.startDate).getFullYear();
}

function pfdDateRangeFromPlans(plans: readonly PfdPlanScheduleItem[]): [string, string] | undefined {
  if (!plans.length) return undefined;
  const start = plans.map(plan => plan.startDate).sort()[0];
  const end = plans.map(plan => plan.endDate).sort().at(-1);
  return start && end ? [start, end] : undefined;
}

/**
 * PMS adapter：计划表、筛选和统计均复用 plan:read；不接 Legacy store。
 * Legacy PMS 仅提供只读甘特与本地 Excel 导出，并没有任务编辑或保存动作。
 */
export function usePfdProjectSchedule() {
  const currentYear = new Date().getFullYear();
  const loading = ref(false);
  const exporting = ref(false);
  const loadError = ref('');
  const scheduleLoaded = ref(false);
  const searchKeyword = ref('');
  const dateRange = ref<[string, string]>([`${currentYear}-01-01`, `${currentYear}-12-31`]);
  const viewType = ref<PfdPmsViewType>('month');
  const plans = ref<PfdPlanScheduleItem[]>([]);
  const filters = ref({ developGroup: '', developGroups: [] as string[], targetYears: [] as number[], status: [] as string[] });
  const primarySections = ref({ filters: true, stats: true, legend: true });
  const businessDictionary = usePfdBusinessDictionary();
  const developGroupOptions = businessDictionary.items('developGroup', () => plans.value
    .map(plan => plan.developGroup || '')
    .filter(Boolean));
  const developGroupSource = businessDictionary.source('developGroup', developGroupOptions);
  const targetYearOptions = computed(() => [...new Set(plans.value.map(pfdPlanYear))].sort((left, right) => right - left));
  const ganttData = computed<PfdPmsTask[]>(() => plans.value
    .filter(plan => {
      const keyword = searchKeyword.value.trim().toLowerCase();
      if (keyword && !`${plan.name || ''} ${plan.functionName || ''}`.toLowerCase().includes(keyword)) return false;
      const groups = filters.value.developGroups.length ? filters.value.developGroups : (filters.value.developGroup ? [filters.value.developGroup] : []);
      if (groups.length && !groups.includes(plan.developGroup || '')) return false;
      if (filters.value.targetYears.length && !filters.value.targetYears.includes(pfdPlanYear(plan))) return false;
      const status = pfdPmsStatus(plan.status);
      return !filters.value.status.length || filters.value.status.includes(status);
    })
    .map(plan => ({
      id: String(plan.id),
      planId: plan.id,
      functionId: plan.functionId,
      name: plan.name || plan.functionName || `计划 ${plan.id}`,
      start: plan.startDate,
      end: plan.endDate,
      status: pfdPmsStatus(plan.status),
      developGroup: plan.developGroup || '未分组',
      targetYear: pfdPlanYear(plan),
    })));
  const stats = computed(() => ({
    total: ganttData.value.length,
    not_started: ganttData.value.filter(task => task.status === 'not_started').length,
    in_progress: ganttData.value.filter(task => task.status === 'in_progress').length,
    completed: ganttData.value.filter(task => task.status === 'completed').length,
    delayed: ganttData.value.filter(task => task.status === 'delayed').length,
  }));

  async function loadSchedule() {
    loading.value = true;
    loadError.value = '';
    const [scheduleResult, dictionaryResult] = await Promise.allSettled([
      pfdFetchPlanSchedule(),
      businessDictionary.refresh(),
    ]);
    try {
      if (scheduleResult.status !== 'fulfilled') throw scheduleResult.reason;
      const schedule = scheduleResult.value;
      plans.value = schedule.plans;
      if (!scheduleLoaded.value) {
        const range = pfdDateRangeFromPlans(schedule.plans);
        if (range) dateRange.value = range;
      }
      scheduleLoaded.value = true;
      if (dictionaryResult.status === 'rejected') {
        loadError.value = '开发分组字典刷新失败；当前显示 Legacy fallback 与计划中的历史值';
      }
    } catch (error) {
      plans.value = [];
      loadError.value = error instanceof Error ? error.message : '无法读取项目排期';
    } finally {
      loading.value = false;
    }
  }

  /** Legacy Excel 甘特表导出；仅使用当前已获得的 plan:read 数据，在浏览器本地下载。 */
  async function exportGanttData() {
    if (!ganttData.value.length) {
      ElMessage.warning('没有可导出的项目排期数据');
      return;
    }
    exporting.value = true;
    try {
      const ExcelJS = (await import('../runtime/PfdExcelRuntime.js')).default;
      const months = pfdPmsMonthRange(ganttData.value);
      if (!months.length) throw new Error('无法计算排期月份范围');
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('项目排期');
      const header = worksheet.addRow([
        '计划ID', '功能ID', '功能名称', '年份', '开发分组', '开始日期', '结束日期', '状态',
        ...months.map(month => `${month.slice(0, 4)}年${Number(month.slice(5))}月`),
      ]);
      header.eachCell((cell: PfdExcelCell) => {
        cell.font = { bold: true, size: 12 };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7FA' } };
      });
      [10, 10, 28, 10, 16, 13, 13, 10, ...months.map(() => 11)].forEach((width, index) => { worksheet.getColumn(index + 1).width = width; });
      ganttData.value.forEach(task => {
        const row = worksheet.addRow([task.planId, task.functionId || '', task.name, task.targetYear, task.developGroup, task.start, task.end, pfdPmsStatusText(task.status)]);
        months.forEach((month, index) => {
          const [year, monthNumber] = month.split('-').map(Number);
          const cell = row.getCell(index + 9);
          cell.value = '';
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
          if (pfdPmsCoversMonth(task, year, monthNumber)) {
            const color = ({ not_started: 'FF909399', in_progress: 'FF409EFF', completed: 'FF67C23A', delayed: 'FFF56C6C' } as const)[task.status];
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
          }
        });
      });
      worksheet.views = [{ state: 'frozen', xSplit: 3, ySplit: 1, topLeftCell: 'D2', activeCell: 'D2' }];
      const blob = new Blob([await workbook.xlsx.writeBuffer()], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `排期数据_${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      ElMessage.success('项目排期 Excel 已下载到浏览器默认目录');
    } catch (error) {
      ElMessage.error(error instanceof Error ? `导出失败：${error.message}` : '项目排期导出失败');
    } finally {
      exporting.value = false;
    }
  }

  onMounted(() => { void loadSchedule(); });

  return {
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
  };
}
