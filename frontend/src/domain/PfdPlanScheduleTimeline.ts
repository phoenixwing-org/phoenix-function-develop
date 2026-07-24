// SPDX-FileCopyrightText: 2026 The Phoenix Contributors
// SPDX-License-Identifier: Apache-2.0

export interface PfdPlanTimelineDateRange {
  startDate: Date;
  endDate: Date;
}

export interface PfdPlanTimelineDatePosition {
  month: number;
  period: number;
  dayInPeriod: number;
}

const pfdPlanTimelinePeriodCount = 36;

/**
 * Returns the zero-based ten-day period containing a day of the month.
 */
export function pfdGetPlanTimelinePeriod(day: number): number {
  if (day <= 10) return 0;
  if (day <= 20) return 1;
  return 2;
}

/**
 * Describes a date using the timeline's zero-based month and ten-day period.
 */
export function pfdGetPlanTimelineDatePosition(
  date: Date,
): PfdPlanTimelineDatePosition {
  const pfdDay = date.getDate();
  const pfdPeriod = pfdGetPlanTimelinePeriod(pfdDay);
  const pfdDayInPeriod = pfdPeriod === 0
    ? pfdDay
    : (pfdPeriod === 1 ? pfdDay - 10 : pfdDay - 20);

  return {
    month: date.getMonth(),
    period: pfdPeriod,
    dayInPeriod: pfdDayInPeriod,
  };
}

/**
 * Maps a timeline x-coordinate to the start of its containing ten-day period.
 */
export function pfdCalculatePlanTimelineDateFromPosition(
  year: number,
  x: number,
  cellWidth: number,
): PfdPlanTimelineDateRange {
  const pfdPercentage = Math.max(0, Math.min(100, (x / cellWidth) * 100));
  const pfdPeriodIndex = Math.floor(
    (pfdPercentage / 100) * pfdPlanTimelinePeriodCount,
  );
  const pfdClampedPeriodIndex = Math.max(
    0,
    Math.min(pfdPlanTimelinePeriodCount - 1, pfdPeriodIndex),
  );
  const pfdMonth = Math.floor(pfdClampedPeriodIndex / 3);
  const pfdPeriod = pfdClampedPeriodIndex % 3;
  const pfdDay = pfdPeriod === 0 ? 1 : (pfdPeriod === 1 ? 11 : 21);
  const pfdStartDate = new Date(year, pfdMonth, pfdDay);

  return { startDate: pfdStartDate, endDate: pfdStartDate };
}
