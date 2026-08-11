// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export interface PfdPlanScheduleAutoArrangeItem<PfdPlan> {
  plan: PfdPlan;
  personMonths: number;
  targetYear: number;
}

export interface PfdPlanScheduleAutoArrangeDateRange {
  arrangeStartDate: Date;
  endDate: Date;
}

/**
 * Builds the unsorted inputs used by automatic plan arrangement. Sorting is
 * kept separate so the caller can preserve its existing pre-sort snapshot.
 */
export function pfdBuildPlanScheduleAutoArrangeItems<
  PfdPlan extends {
    startDate: string;
    functionId?: number;
  },
  PfdFunction extends {
    id?: number;
    personMonths?: number | string | null;
    targetYear?: number | null;
  },
>(
  plans: readonly PfdPlan[],
  functions: readonly PfdFunction[],
  currentYear: number,
): Array<PfdPlanScheduleAutoArrangeItem<PfdPlan>> {
  return plans
    .filter(plan => new Date(plan.startDate).getFullYear() === currentYear)
    .map(plan => {
      let pfdPersonMonths = 1;
      let pfdTargetYear = currentYear;

      if (plan.functionId) {
        const pfdFunction = functions.find(func => func.id === plan.functionId);
        if (pfdFunction) {
          if (pfdFunction.personMonths) {
            pfdPersonMonths = typeof pfdFunction.personMonths === 'string'
              ? parseFloat(pfdFunction.personMonths)
              : pfdFunction.personMonths;
            if (isNaN(pfdPersonMonths) || pfdPersonMonths <= 0) {
              pfdPersonMonths = 1;
            }
          }
          if (pfdFunction.targetYear) {
            pfdTargetYear = pfdFunction.targetYear;
          }
        }
      }

      return {
        plan,
        personMonths: pfdPersonMonths,
        targetYear: pfdTargetYear,
      };
    });
}

/**
 * Orders earlier target years first, then larger effort within the same year.
 */
export function pfdComparePlanScheduleAutoArrangeItems<PfdPlan>(
  left: PfdPlanScheduleAutoArrangeItem<PfdPlan>,
  right: PfdPlanScheduleAutoArrangeItem<PfdPlan>,
): number {
  if (left.targetYear !== right.targetYear) {
    return left.targetYear - right.targetYear;
  }
  return right.personMonths - left.personMonths;
}

/**
 * Calculates one automatically arranged date range using native local Date
 * month-overflow behavior and the caller's existing year-end boundary.
 */
export function pfdCalculatePlanScheduleAutoArrangeDates(
  currentYear: number,
  currentDate: Date,
  targetYear: number,
  personMonths: number,
  yearEnd: Date,
): PfdPlanScheduleAutoArrangeDateRange {
  const pfdMonths = Math.ceil(personMonths);
  const pfdArrangeYear = targetYear === currentYear
    ? targetYear
    : currentYear;
  const pfdArrangeStartDate = new Date(
    pfdArrangeYear,
    currentDate.getMonth(),
    currentDate.getDate(),
  );
  const pfdEndDate = new Date(pfdArrangeStartDate);
  pfdEndDate.setMonth(pfdEndDate.getMonth() + pfdMonths);
  pfdEndDate.setDate(pfdEndDate.getDate() - 1);

  if (pfdEndDate > yearEnd) {
    pfdEndDate.setTime(yearEnd.getTime());
  }

  const pfdYearStart = new Date(currentYear, 0, 1);
  if (pfdArrangeStartDate < pfdYearStart) {
    pfdArrangeStartDate.setTime(pfdYearStart.getTime());
  }

  return {
    arrangeStartDate: pfdArrangeStartDate,
    endDate: pfdEndDate,
  };
}
