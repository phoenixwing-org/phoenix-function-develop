// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdWorkHoursRecord = {
  workDate: string;
  userName: string;
  hours: number;
};

export type PfdWorkHoursMonthlyStats = Map<string, Map<string, number>>;

export type PfdWorkHoursAggregation = {
  months: string[];
  users: string[];
  stats: PfdWorkHoursMonthlyStats;
};

const PFD_WORK_HOURS_MONTH_PATTERN = /(\d{4})年(\d{1,2})月/;
const PFD_WORK_HOURS_DATE_PATTERN = /(\d{4})年(\d{1,2})月(\d{1,2})?日?/;

export function pfdExtractWorkHoursMonth(workDate: string): string | null {
  const match = workDate.match(PFD_WORK_HOURS_MONTH_PATTERN);
  return match?.[0] ?? null;
}

export function pfdCompareWorkHoursMonthsAscending(
  left: string,
  right: string,
): number {
  const leftMatch = left.match(PFD_WORK_HOURS_MONTH_PATTERN);
  const rightMatch = right.match(PFD_WORK_HOURS_MONTH_PATTERN);
  if (!leftMatch?.[1] || !leftMatch[2] || !rightMatch?.[1] || !rightMatch[2]) {
    return 0;
  }

  const yearDifference = Number.parseInt(leftMatch[1], 10)
    - Number.parseInt(rightMatch[1], 10);
  if (yearDifference !== 0) return yearDifference;
  return Number.parseInt(leftMatch[2], 10) - Number.parseInt(rightMatch[2], 10);
}

export function pfdAggregateWorkHoursByMonth(
  records: readonly PfdWorkHoursRecord[],
): PfdWorkHoursAggregation {
  const stats: PfdWorkHoursMonthlyStats = new Map();

  for (const record of records) {
    const month = pfdExtractWorkHoursMonth(record.workDate);
    if (!month) continue;

    const userStats = stats.get(month) ?? new Map<string, number>();
    userStats.set(
      record.userName,
      (userStats.get(record.userName) || 0) + (record.hours || 0),
    );
    stats.set(month, userStats);
  }

  return {
    months: Array.from(stats.keys()).sort(pfdCompareWorkHoursMonthsAscending),
    users: Array.from(new Set(records.map(record => record.userName))).sort(),
    stats,
  };
}

export function pfdSelectWorkHoursMonthsByRange(
  months: readonly string[],
  start: number,
  end: number,
): readonly string[] {
  if (months.length === 0) return [];
  if (start === 0 && end === 100) return months;

  const startIndex = Math.floor((start / 100) * months.length);
  const endIndex = Math.ceil((end / 100) * months.length) - 1;
  return months.slice(
    Math.max(0, startIndex),
    Math.min(months.length, endIndex + 1),
  );
}

export function pfdFormatWorkHoursTimeRange(
  months: readonly string[],
  start: number,
  end: number,
): string {
  if (months.length === 0) return '';
  if (start === 0 && end === 100) {
    return `${months[0]} ~ ${months[months.length - 1]}`;
  }

  const startIndex = Math.floor((start / 100) * months.length);
  const endIndex = Math.ceil((end / 100) * months.length) - 1;
  const startMonth = months[Math.max(0, startIndex)] || months[0];
  const endMonth = months[Math.min(months.length - 1, endIndex)]
    || months[months.length - 1];
  return `${startMonth} ~ ${endMonth}`;
}

export function pfdResolveWorkHoursSliderMonth(
  months: readonly string[],
  value: number,
): string {
  if (months.length === 0) return '';
  const index = Math.floor((value / 100) * months.length);
  const monthIndex = Math.max(0, Math.min(months.length - 1, index));
  return months[monthIndex] || '';
}

export function pfdGetUserMonthlyHours(
  stats: PfdWorkHoursMonthlyStats,
  months: readonly string[],
  userName: string,
): number[] {
  return months.map(month => stats.get(month)?.get(userName) || 0);
}

export function pfdCalculateWorkHoursRadarMaximum(
  values: Iterable<number>,
): number {
  let maxHours = 0;
  for (const value of values) {
    if (value > maxHours) maxHours = value;
  }

  const requiredMaximum = Math.ceil(maxHours * 1.2);
  let roundedMaximum = Math.max(10, requiredMaximum);
  roundedMaximum = Math.ceil(roundedMaximum / 10) * 10;

  const splitNumber = 4;
  const idealInterval = Math.ceil(roundedMaximum / splitNumber);
  roundedMaximum = idealInterval * splitNumber;
  if (roundedMaximum < requiredMaximum) {
    roundedMaximum = (idealInterval + 1) * splitNumber;
  }
  return roundedMaximum;
}

const pfdParseWorkHoursDate = (workDate: string): Date | null => {
  if (!workDate) return null;
  const match = workDate.match(PFD_WORK_HOURS_DATE_PATTERN);
  if (!match?.[1] || !match[2]) return null;

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10) - 1;
  const day = match[3] ? Number.parseInt(match[3], 10) : 1;
  return new Date(year, month, day);
};

export function pfdCompareWorkHoursRecordsByDate(
  left: Pick<PfdWorkHoursRecord, 'workDate'>,
  right: Pick<PfdWorkHoursRecord, 'workDate'>,
): number {
  const leftDate = pfdParseWorkHoursDate(left.workDate);
  const rightDate = pfdParseWorkHoursDate(right.workDate);
  if (!leftDate && !rightDate) return 0;
  if (!leftDate) return 1;
  if (!rightDate) return -1;
  return leftDate.getTime() - rightDate.getTime();
}
