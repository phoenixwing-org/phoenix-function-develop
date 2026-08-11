// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export interface PfdPlanScheduleDateChange {
  field: 'startDate' | 'endDate';
  oldValue: string;
  newValue: string;
}

export interface PfdPlanScheduleDateChangeLogDraft<PfdPlan> {
  planId: number;
  planName: string;
  originalPlan: PfdPlan;
  modifiedPlan: PfdPlan;
  changes: PfdPlanScheduleDateChange[];
  tag: '变更';
}

/**
 * Builds the pure portion of a drag date-change log. The caller retains the
 * clock read and log upsert so their existing side-effect order stays intact.
 */
export function pfdBuildPlanScheduleDateChangeLogDraft<
  PfdPlan extends {
    name?: string;
    startDate: string;
    endDate: string;
  },
>(
  planId: number,
  originalPlan: PfdPlan,
  currentPlan: PfdPlan,
  newStartDate: string,
  newEndDate: string,
): PfdPlanScheduleDateChangeLogDraft<PfdPlan> | null {
  const pfdChanges: PfdPlanScheduleDateChange[] = [];

  if (originalPlan.startDate !== newStartDate) {
    pfdChanges.push({
      field: 'startDate',
      oldValue: originalPlan.startDate,
      newValue: newStartDate,
    });
  }

  if (originalPlan.endDate !== newEndDate) {
    pfdChanges.push({
      field: 'endDate',
      oldValue: originalPlan.endDate,
      newValue: newEndDate,
    });
  }

  if (pfdChanges.length === 0) return null;

  return {
    planId,
    planName: currentPlan.name || '未命名计划',
    originalPlan: { ...originalPlan },
    modifiedPlan: { ...currentPlan },
    changes: pfdChanges,
    tag: '变更',
  };
}
