// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export interface PfdPlanScheduleListFilters {
  status: string;
  functionId?: number;
}

export interface PfdPlanScheduleImportFilters {
  targetYear?: number;
  keyword: string;
}

/**
 * Selects the plans shown for one schedule year while preserving input order.
 */
export function pfdFilterPlanSchedulePlans<
  PfdPlan extends {
    startDate: string;
    status?: string;
    functionId?: number;
  },
>(
  plans: readonly PfdPlan[],
  currentYear: number,
  filters: PfdPlanScheduleListFilters,
): PfdPlan[] {
  let pfdResult = plans.filter(plan =>
    new Date(plan.startDate).getFullYear() === currentYear);

  if (filters.status) {
    pfdResult = pfdResult.filter(plan => plan.status === filters.status);
  }

  if (filters.functionId) {
    pfdResult = pfdResult.filter(plan =>
      plan.functionId === filters.functionId);
  }

  return pfdResult;
}

/**
 * Selects the functions shown by the current import dialog.
 * The two-stage target-year filtering intentionally preserves existing UI
 * behavior when a different target year is selected.
 */
export function pfdFilterPlanScheduleImportableFunctions<
  PfdFunction extends {
    targetYear?: number;
    function?: string;
  },
>(
  functions: readonly PfdFunction[],
  currentYear: number,
  filters: PfdPlanScheduleImportFilters,
): PfdFunction[] {
  let pfdResult = functions.filter(func => func.targetYear === currentYear);

  if (filters.targetYear && filters.targetYear !== currentYear) {
    pfdResult = pfdResult.filter(func =>
      func.targetYear === filters.targetYear);
  }

  if (filters.keyword) {
    const pfdKeyword = filters.keyword.toLowerCase();
    pfdResult = pfdResult.filter(func =>
      func.function?.toLowerCase().includes(pfdKeyword));
  }

  return pfdResult;
}
