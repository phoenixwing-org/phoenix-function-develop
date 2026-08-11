// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdPmsGanttDateAxisViewType = 'month' | 'year';

export type PfdPmsGanttYearExpandedReader = (pfdYear: number) => unknown;

export interface PfdPmsGanttDateAxisItem {
  date: Date;
  dateString: string;
  day: number;
  month: number;
  year: number;
  isWeekend: boolean;
  startDate: Date;
  endDate: Date;
  isExpanded: unknown;
  months?: PfdPmsGanttDateAxisItem[];
}

export function pfdBuildPmsGanttDateAxis(
  pfdStartDate: Date,
  pfdEndDate: Date,
  pfdViewType: PfdPmsGanttDateAxisViewType,
  pfdIsYearExpanded: PfdPmsGanttYearExpandedReader,
): PfdPmsGanttDateAxisItem[] {
  if (pfdViewType === 'month') {
    const pfdDates: PfdPmsGanttDateAxisItem[] = [];
    const pfdCurrentDate = new Date(pfdStartDate);
    pfdCurrentDate.setDate(1);

    while (pfdCurrentDate <= pfdEndDate) {
      const pfdYear = pfdCurrentDate.getFullYear();
      const pfdMonth = pfdCurrentDate.getMonth() + 1;
      const pfdDateString = `${pfdYear}-${String(pfdMonth).padStart(2, '0')}`;

      const pfdMonthStart = new Date(pfdYear, pfdMonth - 1, 1);
      const pfdMonthEnd = new Date(pfdYear, pfdMonth, 0);

      const pfdMonthItem: PfdPmsGanttDateAxisItem = {
        date: new Date(pfdMonthStart),
        dateString: pfdDateString,
        day: 1,
        month: pfdMonth,
        year: pfdYear,
        isWeekend: false,
        startDate: pfdMonthStart,
        endDate: pfdMonthEnd,
        isExpanded: false,
      };

      pfdDates.push(pfdMonthItem);
      pfdCurrentDate.setMonth(pfdCurrentDate.getMonth() + 1);
    }

    return pfdDates;
  } else {
    const pfdDates: PfdPmsGanttDateAxisItem[] = [];
    const pfdStartYear = new Date(pfdStartDate).getFullYear();
    const pfdEndYear = new Date(pfdEndDate).getFullYear();

    for (let pfdYear = pfdStartYear; pfdYear <= pfdEndYear; pfdYear++) {
      const pfdDateString = `${pfdYear}`;

      const pfdYearStart = new Date(pfdYear, 0, 1);
      const pfdYearEnd = new Date(pfdYear, 11, 31);

      const pfdIsExpanded = pfdIsYearExpanded(pfdYear);

      const pfdYearItem: PfdPmsGanttDateAxisItem = {
        date: new Date(pfdYearStart),
        dateString: pfdDateString,
        day: 1,
        month: 1,
        year: pfdYear,
        isWeekend: false,
        startDate: pfdYearStart,
        endDate: pfdYearEnd,
        isExpanded: pfdIsExpanded,
      };

      if (pfdIsExpanded) {
        const pfdMonths: PfdPmsGanttDateAxisItem[] = [];
        for (let pfdMonth = 1; pfdMonth <= 12; pfdMonth++) {
          const pfdMonthStart = new Date(pfdYear, pfdMonth - 1, 1);
          const pfdMonthEnd = new Date(pfdYear, pfdMonth, 0);

          const pfdMonthItem: PfdPmsGanttDateAxisItem = {
            date: new Date(pfdMonthStart),
            dateString: `${pfdYear}-${String(pfdMonth).padStart(2, '0')}`,
            day: 1,
            month: pfdMonth,
            year: pfdYear,
            isWeekend: false,
            startDate: pfdMonthStart,
            endDate: pfdMonthEnd,
            isExpanded: false,
          };

          pfdMonths.push(pfdMonthItem);
        }
        pfdYearItem.months = pfdMonths;
      }

      pfdDates.push(pfdYearItem);
    }

    return pfdDates;
  }
}
