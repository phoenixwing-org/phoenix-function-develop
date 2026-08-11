// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildPlanScheduleAutoArrangeItems,
  pfdCalculatePlanScheduleAutoArrangeDates,
  pfdComparePlanScheduleAutoArrangeItems,
} from '../vue/phoenix-function-develop/domain/PfdPlanScheduleAutoArrange.ts';

const pfdFormatLocalDate = (pfdDate: Date): string => {
  const pfdMonth = String(pfdDate.getMonth() + 1).padStart(2, '0');
  const pfdDay = String(pfdDate.getDate()).padStart(2, '0');
  return `${pfdDate.getFullYear()}-${pfdMonth}-${pfdDay}`;
};

test('PfdPlanScheduleAutoArrange：只选择开始年份匹配的计划并保留引用', () => {
  const pfdPlans = [
    { id: 1, startDate: '2024-12-31', endDate: '2025-01-01' },
    { id: 2, startDate: '2025-01-01', endDate: '2026-01-01' },
    { id: 3, startDate: 'not-a-date', endDate: '2025-12-31' },
    { id: 4, startDate: '2025-12-31', endDate: '2025-12-31' },
  ];
  const pfdSnapshot = structuredClone(pfdPlans);
  const pfdResult = pfdBuildPlanScheduleAutoArrangeItems(
    pfdPlans,
    [],
    2025,
  );

  assert.deepEqual(pfdResult.map(item => item.plan.id), [2, 4]);
  assert.equal(pfdResult[0]?.plan, pfdPlans[1]);
  assert.equal(pfdResult[1]?.plan, pfdPlans[3]);
  assert.deepEqual(pfdPlans, pfdSnapshot);
});

test('PfdPlanScheduleAutoArrange：关联功能沿用人月和目标年回退口径', () => {
  const pfdPlans = [
    { id: 1, startDate: '2025-01-01', functionId: 1 },
    { id: 2, startDate: '2025-01-01', functionId: 2 },
    { id: 3, startDate: '2025-01-01', functionId: 3 },
    { id: 4, startDate: '2025-01-01', functionId: 4 },
    { id: 5, startDate: '2025-01-01', functionId: 0 },
    { id: 6, startDate: '2025-01-01', functionId: 99 },
  ];
  const pfdFunctions = [
    { id: 1, personMonths: '2.5x', targetYear: 2026 },
    { id: 1, personMonths: 99, targetYear: 2030 },
    { id: 2, personMonths: 0, targetYear: 0 },
    { id: 3, personMonths: -2, targetYear: 2024 },
    { id: 4, personMonths: 'not-a-number', targetYear: null },
  ];
  const pfdSnapshot = structuredClone({ pfdPlans, pfdFunctions });
  const pfdResult = pfdBuildPlanScheduleAutoArrangeItems(
    pfdPlans,
    pfdFunctions,
    2025,
  );

  assert.deepEqual(
    pfdResult.map(({ personMonths, targetYear }) => ({
      personMonths,
      targetYear,
    })),
    [
      { personMonths: 2.5, targetYear: 2026 },
      { personMonths: 1, targetYear: 2025 },
      { personMonths: 1, targetYear: 2024 },
      { personMonths: 1, targetYear: 2025 },
      { personMonths: 1, targetYear: 2025 },
      { personMonths: 1, targetYear: 2025 },
    ],
  );
  assert.deepEqual({ pfdPlans, pfdFunctions }, pfdSnapshot);
});

test('PfdPlanScheduleAutoArrange：先按目标年升序再按人月降序稳定排序', () => {
  const pfdItems = [
    { plan: { id: 1 }, personMonths: 2, targetYear: 2025 },
    { plan: { id: 2 }, personMonths: 1, targetYear: 2024 },
    { plan: { id: 3 }, personMonths: 3, targetYear: 2025 },
    { plan: { id: 4 }, personMonths: 2, targetYear: 2025 },
  ];
  const pfdSorted = [...pfdItems].sort(
    pfdComparePlanScheduleAutoArrangeItems,
  );

  assert.deepEqual(pfdSorted.map(item => item.plan.id), [2, 3, 1, 4]);
  assert.deepEqual(pfdItems.map(item => item.plan.id), [1, 2, 3, 4]);
});

test('PfdPlanScheduleAutoArrange：日期区间按人月向上取整并保留闰年', () => {
  const pfdOneMonth = pfdCalculatePlanScheduleAutoArrangeDates(
    2025,
    new Date(2025, 0, 1),
    2025,
    1,
    new Date(2025, 11, 31),
  );
  const pfdFractionalMonths = pfdCalculatePlanScheduleAutoArrangeDates(
    2025,
    new Date(2025, 0, 1),
    2025,
    1.01,
    new Date(2025, 11, 31),
  );
  const pfdLeapYear = pfdCalculatePlanScheduleAutoArrangeDates(
    2024,
    new Date(2024, 0, 1),
    2024,
    1.01,
    new Date(2024, 11, 31),
  );

  assert.equal(pfdFormatLocalDate(pfdOneMonth.arrangeStartDate), '2025-01-01');
  assert.equal(pfdFormatLocalDate(pfdOneMonth.endDate), '2025-01-31');
  assert.equal(pfdFormatLocalDate(pfdFractionalMonths.endDate), '2025-02-28');
  assert.equal(pfdFormatLocalDate(pfdLeapYear.endDate), '2024-02-29');
});

test('PfdPlanScheduleAutoArrange：日期区间强制当前年并截断年末', () => {
  const pfdResult = pfdCalculatePlanScheduleAutoArrangeDates(
    2025,
    new Date(2025, 6, 1),
    2026,
    12,
    new Date(2025, 11, 31),
  );

  assert.equal(pfdFormatLocalDate(pfdResult.arrangeStartDate), '2025-07-01');
  assert.equal(pfdFormatLocalDate(pfdResult.endDate), '2025-12-31');
});

test('PfdPlanScheduleAutoArrange：日期计算不修改游标且沿用月日重建', () => {
  const pfdCurrentDate = new Date(2026, 0, 1);
  const pfdCurrentTimestamp = pfdCurrentDate.getTime();
  const pfdYearEnd = new Date(2025, 11, 31);
  const pfdYearEndTimestamp = pfdYearEnd.getTime();
  const pfdResult = pfdCalculatePlanScheduleAutoArrangeDates(
    2025,
    pfdCurrentDate,
    2026,
    1,
    pfdYearEnd,
  );

  assert.equal(pfdFormatLocalDate(pfdResult.arrangeStartDate), '2025-01-01');
  assert.equal(pfdCurrentDate.getTime(), pfdCurrentTimestamp);
  assert.equal(pfdYearEnd.getTime(), pfdYearEndTimestamp);
});
