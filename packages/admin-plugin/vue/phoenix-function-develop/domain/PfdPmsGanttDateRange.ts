// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export interface PfdPmsGanttDateCellInput {
  readonly startDate?: unknown;
  readonly endDate?: unknown;
  readonly date?: unknown;
  readonly day?: unknown;
  readonly days?: unknown;
  readonly months?: unknown;
  readonly year?: unknown;
  readonly month?: unknown;
  readonly isExpanded?: unknown;
}

export interface PfdPmsGanttTaskRangeInput {
  readonly start?: unknown;
  readonly end?: unknown;
}

function pfdCreatePmsGanttDate(pfdValue: unknown): Date {
  return new Date(pfdValue as string | number | Date);
}

export function pfdDoesPmsGanttTaskOverlapDateCell(
  pfdDateItem: PfdPmsGanttDateCellInput,
  pfdTask: PfdPmsGanttTaskRangeInput,
): boolean {
  if (!pfdTask.start || !pfdTask.end) {
    return false;
  }

  const pfdTaskStart = pfdCreatePmsGanttDate(pfdTask.start);
  const pfdTaskEnd = pfdCreatePmsGanttDate(pfdTask.end);

  let pfdRangeStart: Date;
  let pfdRangeEnd: Date;

  const pfdIsSingleDay = (
    pfdDateItem.startDate
    && pfdDateItem.endDate
    && pfdCreatePmsGanttDate(pfdDateItem.startDate).toDateString()
      === pfdCreatePmsGanttDate(pfdDateItem.endDate).toDateString()
  ) || (
    pfdDateItem.day !== undefined
    && pfdDateItem.days === undefined
    && pfdDateItem.months === undefined
  );

  if (
    pfdDateItem.year !== undefined
    && pfdDateItem.months === undefined
    && (!pfdDateItem.isExpanded || pfdDateItem.isExpanded === false)
  ) {
    if (pfdDateItem.startDate instanceof Date) {
      pfdRangeStart = new Date(
        pfdDateItem.startDate.getFullYear(),
        pfdDateItem.startDate.getMonth(),
        pfdDateItem.startDate.getDate(),
      );
    } else if (typeof pfdDateItem.startDate === 'string') {
      const pfdStartParts = pfdDateItem.startDate.split('-').map(Number);
      if (pfdStartParts.length === 3 && pfdStartParts[0] && pfdStartParts[1] && pfdStartParts[2]) {
        pfdRangeStart = new Date(pfdStartParts[0], pfdStartParts[1] - 1, pfdStartParts[2]);
      } else {
        const pfdStartDate = pfdCreatePmsGanttDate(pfdDateItem.startDate);
        pfdRangeStart = new Date(
          pfdStartDate.getFullYear(),
          pfdStartDate.getMonth(),
          pfdStartDate.getDate(),
        );
      }
    } else {
      const pfdStartDate = pfdCreatePmsGanttDate(pfdDateItem.startDate);
      pfdRangeStart = new Date(
        pfdStartDate.getFullYear(),
        pfdStartDate.getMonth(),
        pfdStartDate.getDate(),
      );
    }

    if (pfdDateItem.endDate instanceof Date) {
      pfdRangeEnd = new Date(
        pfdDateItem.endDate.getFullYear(),
        pfdDateItem.endDate.getMonth(),
        pfdDateItem.endDate.getDate(),
      );
    } else if (typeof pfdDateItem.endDate === 'string') {
      const pfdEndParts = pfdDateItem.endDate.split('-').map(Number);
      if (pfdEndParts.length === 3 && pfdEndParts[0] && pfdEndParts[1] && pfdEndParts[2]) {
        pfdRangeEnd = new Date(pfdEndParts[0], pfdEndParts[1] - 1, pfdEndParts[2]);
      } else {
        const pfdEndDate = pfdCreatePmsGanttDate(pfdDateItem.endDate);
        pfdRangeEnd = new Date(
          pfdEndDate.getFullYear(),
          pfdEndDate.getMonth(),
          pfdEndDate.getDate(),
        );
      }
    } else {
      const pfdEndDate = pfdCreatePmsGanttDate(pfdDateItem.endDate);
      pfdRangeEnd = new Date(
        pfdEndDate.getFullYear(),
        pfdEndDate.getMonth(),
        pfdEndDate.getDate(),
      );
    }
  } else if (pfdIsSingleDay && pfdDateItem.date) {
    let pfdCellDate: Date;
    if (pfdDateItem.date instanceof Date) {
      pfdCellDate = pfdDateItem.date;
    } else if (typeof pfdDateItem.date === 'string') {
      const pfdDateParts = pfdDateItem.date.split('-').map(Number);
      if (pfdDateParts.length === 3 && pfdDateParts[0] && pfdDateParts[1] && pfdDateParts[2]) {
        pfdCellDate = new Date(pfdDateParts[0], pfdDateParts[1] - 1, pfdDateParts[2]);
      } else {
        pfdCellDate = pfdCreatePmsGanttDate(pfdDateItem.date);
      }
    } else {
      pfdCellDate = pfdCreatePmsGanttDate(pfdDateItem.date);
    }
    pfdRangeStart = new Date(
      pfdCellDate.getFullYear(),
      pfdCellDate.getMonth(),
      pfdCellDate.getDate(),
    );
    pfdRangeEnd = new Date(
      pfdCellDate.getFullYear(),
      pfdCellDate.getMonth(),
      pfdCellDate.getDate(),
    );
  } else if (
    pfdDateItem.month !== undefined
    && pfdDateItem.months === undefined
    && !pfdIsSingleDay
  ) {
    if (pfdDateItem.startDate instanceof Date) {
      pfdRangeStart = new Date(
        pfdDateItem.startDate.getFullYear(),
        pfdDateItem.startDate.getMonth(),
        pfdDateItem.startDate.getDate(),
      );
    } else {
      const pfdStartDate = pfdCreatePmsGanttDate(pfdDateItem.startDate);
      pfdRangeStart = new Date(
        pfdStartDate.getFullYear(),
        pfdStartDate.getMonth(),
        pfdStartDate.getDate(),
      );
    }
    if (pfdDateItem.endDate instanceof Date) {
      pfdRangeEnd = new Date(
        pfdDateItem.endDate.getFullYear(),
        pfdDateItem.endDate.getMonth(),
        pfdDateItem.endDate.getDate(),
      );
    } else {
      const pfdEndDate = pfdCreatePmsGanttDate(pfdDateItem.endDate);
      pfdRangeEnd = new Date(
        pfdEndDate.getFullYear(),
        pfdEndDate.getMonth(),
        pfdEndDate.getDate(),
      );
    }
  } else if (
    pfdDateItem.year !== undefined
    && pfdDateItem.months !== undefined
    && pfdDateItem.month !== undefined
  ) {
    if (pfdDateItem.startDate instanceof Date) {
      pfdRangeStart = new Date(
        pfdDateItem.startDate.getFullYear(),
        pfdDateItem.startDate.getMonth(),
        pfdDateItem.startDate.getDate(),
      );
    } else {
      const pfdStartDate = pfdCreatePmsGanttDate(pfdDateItem.startDate);
      pfdRangeStart = new Date(
        pfdStartDate.getFullYear(),
        pfdStartDate.getMonth(),
        pfdStartDate.getDate(),
      );
    }
    if (pfdDateItem.endDate instanceof Date) {
      pfdRangeEnd = new Date(
        pfdDateItem.endDate.getFullYear(),
        pfdDateItem.endDate.getMonth(),
        pfdDateItem.endDate.getDate(),
      );
    } else {
      const pfdEndDate = pfdCreatePmsGanttDate(pfdDateItem.endDate);
      pfdRangeEnd = new Date(
        pfdEndDate.getFullYear(),
        pfdEndDate.getMonth(),
        pfdEndDate.getDate(),
      );
    }
  } else {
    if (pfdDateItem.startDate) {
      const pfdStartDate = pfdCreatePmsGanttDate(pfdDateItem.startDate);
      pfdRangeStart = new Date(
        pfdStartDate.getFullYear(),
        pfdStartDate.getMonth(),
        pfdStartDate.getDate(),
      );
    } else if (pfdDateItem.date) {
      const pfdCellDate = pfdCreatePmsGanttDate(pfdDateItem.date);
      pfdRangeStart = new Date(
        pfdCellDate.getFullYear(),
        pfdCellDate.getMonth(),
        pfdCellDate.getDate(),
      );
    } else {
      return false;
    }
    if (pfdDateItem.endDate) {
      const pfdEndDate = pfdCreatePmsGanttDate(pfdDateItem.endDate);
      pfdRangeEnd = new Date(
        pfdEndDate.getFullYear(),
        pfdEndDate.getMonth(),
        pfdEndDate.getDate(),
      );
    } else if (pfdDateItem.date) {
      const pfdCellDate = pfdCreatePmsGanttDate(pfdDateItem.date);
      pfdRangeEnd = new Date(
        pfdCellDate.getFullYear(),
        pfdCellDate.getMonth(),
        pfdCellDate.getDate(),
      );
    } else {
      pfdRangeEnd = pfdRangeStart;
    }
  }

  if (
    isNaN(pfdRangeStart.getTime())
    || isNaN(pfdRangeEnd.getTime())
    || isNaN(pfdTaskStart.getTime())
    || isNaN(pfdTaskEnd.getTime())
  ) {
    return false;
  }

  pfdRangeStart.setHours(0, 0, 0, 0);
  pfdRangeEnd.setHours(23, 59, 59, 999);
  pfdTaskStart.setHours(0, 0, 0, 0);
  pfdTaskEnd.setHours(23, 59, 59, 999);

  return pfdTaskStart <= pfdRangeEnd && pfdTaskEnd >= pfdRangeStart;
}
