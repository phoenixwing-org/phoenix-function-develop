// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import {
  pfdBuildPlanScheduleAutoArrangeItems,
  pfdCalculatePlanScheduleAutoArrangeDates,
  pfdComparePlanScheduleAutoArrangeItems,
} from './PfdPlanScheduleAutoArrange';

export type PfdPlanScheduleAutoArrangePreviewItem<PfdPlan> = {
  plan: PfdPlan;
  name: string;
  startDate: string;
  endDate: string;
  changes: Array<'name' | 'startDate' | 'endDate'>;
};

const pfdFormatLocalDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * 不修改原计划的自动排列草稿。计算次序、日期截断和关联功能名称均复用 Legacy
 * PfdPlanScheduleAutoArrange 原语；提交写库必须由独立 plan:update 能力簇实现。
 */
export function pfdPreviewPlanScheduleAutoArrange<
  PfdPlan extends { id: number; name?: string; startDate: string; endDate: string; functionId?: number; targetYear?: number; developGroup?: string },
  PfdFunction extends { id?: number; function?: string; personMonths?: number | string | null; targetYear?: number | null; developGroup?: string },
>(plans: readonly PfdPlan[], functions: readonly PfdFunction[], currentYear: number): PfdPlanScheduleAutoArrangePreviewItem<PfdPlan>[] {
  const sortable = pfdBuildPlanScheduleAutoArrangeItems(plans, functions, currentYear)
    .sort(pfdComparePlanScheduleAutoArrangeItems);
  let currentDate = new Date(currentYear, 0, 1);
  const yearEnd = new Date(currentYear, 11, 31);
  return sortable.map(({ plan, personMonths, targetYear }) => {
    const range = pfdCalculatePlanScheduleAutoArrangeDates(currentYear, currentDate, targetYear, personMonths, yearEnd);
    const linkedFunction = plan.functionId ? functions.find(item => item.id === plan.functionId) : undefined;
    const name = linkedFunction?.function || plan.name || '';
    const startDate = pfdFormatLocalDate(range.arrangeStartDate);
    const endDate = pfdFormatLocalDate(range.endDate);
    const changes: Array<'name' | 'startDate' | 'endDate'> = [];
    if (plan.name !== name) changes.push('name');
    if (plan.startDate !== startDate) changes.push('startDate');
    if (plan.endDate !== endDate) changes.push('endDate');
    currentDate = new Date(range.endDate);
    currentDate.setDate(currentDate.getDate() + 1);
    return { plan, name, startDate, endDate, changes };
  });
}
