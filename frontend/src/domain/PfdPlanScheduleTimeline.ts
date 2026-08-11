// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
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

export interface PfdPlanTimelineBarSource {
  startDate: string;
  endDate: string;
  status?: string;
}

export interface PfdPlanTimelineBarStyle {
  [pfdCustomProperty: `--${string}`]: string | number | undefined;
  left: string;
  width: string;
  backgroundColor: string;
  opacity?: number;
}

export interface PfdPlanTimelineBarStyleResult {
  invalidDate: boolean;
  style: PfdPlanTimelineBarStyle;
}

export type PfdPlanTimelineCurrentYearReader = () => number;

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

export function pfdCreatePlanTimelineFallbackBarStyle(): PfdPlanTimelineBarStyle {
  return {
    left: '0%',
    width: '0%',
    backgroundColor: '#909399',
  };
}

/**
 * Calculates the plan bar geometry while preserving the timeline's local-date
 * and ten-day-period behavior.
 */
export function pfdBuildPlanTimelineBarStyle(
  pfdPlan: PfdPlanTimelineBarSource,
  pfdReadCurrentYear: PfdPlanTimelineCurrentYearReader,
): PfdPlanTimelineBarStyleResult {
  const pfdStartDateString = pfdPlan.startDate.includes('T')
    ? pfdPlan.startDate.split('T')[0]
    : pfdPlan.startDate;
  const pfdEndDateString = pfdPlan.endDate.includes('T')
    ? pfdPlan.endDate.split('T')[0]
    : pfdPlan.endDate;

  const pfdStart = new Date(pfdStartDateString + 'T00:00:00');
  const pfdEnd = new Date(pfdEndDateString + 'T23:59:59');

  if (isNaN(pfdStart.getTime()) || isNaN(pfdEnd.getTime())) {
    return {
      invalidDate: true,
      style: pfdCreatePlanTimelineFallbackBarStyle(),
    };
  }

  const pfdStartYear = pfdStart.getFullYear();
  const pfdEndYear = pfdEnd.getFullYear();

  if (pfdStartYear !== pfdReadCurrentYear()) {
    pfdStart.setFullYear(pfdReadCurrentYear());
  }
  if (pfdEndYear !== pfdReadCurrentYear()) {
    pfdEnd.setFullYear(pfdReadCurrentYear());
  }

  const pfdStartPosition = pfdGetPlanTimelineDatePosition(pfdStart);
  const pfdEndPosition = pfdGetPlanTimelineDatePosition(pfdEnd);
  const pfdStartPeriodIndex = pfdStartPosition.month * 3
    + pfdStartPosition.period;
  const pfdEndPeriodIndex = pfdEndPosition.month * 3
    + pfdEndPosition.period;
  const pfdDurationPeriods = Math.max(
    1,
    pfdEndPeriodIndex - pfdStartPeriodIndex + 1,
  );
  const pfdLeft = Math.max(
    0,
    Math.min(
      100,
      (pfdStartPeriodIndex / pfdPlanTimelinePeriodCount) * 100,
    ),
  );
  const pfdWidth = Math.max(
    2.78,
    Math.min(
      100,
      (pfdDurationPeriods / pfdPlanTimelinePeriodCount) * 100,
    ),
  );
  const pfdColors: Record<string, string> = {
    '未开始': '#909399',
    '进行中': '#409eff',
    '已完成': '#67c23a',
    '已取消': '#f56c6c',
  };
  const pfdBackgroundColor = pfdColors[pfdPlan.status || '未开始']
    || '#909399';

  return {
    invalidDate: false,
    style: {
      left: `${pfdLeft}%`,
      width: `${pfdWidth}%`,
      backgroundColor: pfdBackgroundColor,
      opacity: 1,
    },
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
