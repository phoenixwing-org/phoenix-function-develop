// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export interface PfdPlanScheduleDateRange {
  startDate: string;
  endDate: string;
}

const pfdFormatPlanScheduleDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// 根据人月数推荐计划时长（1人月 = 1个月）
export const pfdGetRecommendedPlanDuration = (
  personMonths: number | null | undefined,
): string => {
  if (!personMonths || personMonths <= 0) return '-';
  const months = Math.ceil(personMonths);
  if (months === 1) return '1个月';
  return `${months}个月`;
};

// 根据人月数计算导入计划日期
export const pfdCalculateImportedPlanDates = (
  personMonths: number | null | undefined,
  year: number,
): PfdPlanScheduleDateRange => {
  const months = personMonths ? Math.ceil(personMonths) : 1;

  // 默认从年初开始
  const startDate = new Date(year, 0, 1);
  const endDate = new Date(
    year,
    months - 1,
    new Date(year, months, 0).getDate(),
  );

  return {
    startDate: pfdFormatPlanScheduleDate(startDate),
    endDate: pfdFormatPlanScheduleDate(endDate),
  };
};
