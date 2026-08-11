// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdCalculateImportedPlanDates,
  pfdGetRecommendedPlanDuration,
} from '../vue/phoenix-function-develop/domain/PfdPlanScheduleDates.ts';
import {
  pfdCalculatePlanTimelineDateFromPosition,
  pfdGetPlanTimelineDatePosition,
  pfdGetPlanTimelinePeriod,
} from '../vue/phoenix-function-develop/domain/PfdPlanScheduleTimeline.ts';

const pfdFormatLocalDate = (pfdDate: Date): string => {
  const pfdMonth = String(pfdDate.getMonth() + 1).padStart(2, '0');
  const pfdDay = String(pfdDate.getDate()).padStart(2, '0');
  return `${pfdDate.getFullYear()}-${pfdMonth}-${pfdDay}`;
};

test('PfdPlanScheduleTimeline：沿用既有浮点边界并映射到旬首', () => {
  const pfdGetStartDate = (pfdX: number, pfdCellWidth = 360) =>
    pfdFormatLocalDate(
      pfdCalculatePlanTimelineDateFromPosition(2025, pfdX, pfdCellWidth).startDate,
    );

  assert.equal(pfdGetStartDate(-1), '2025-01-01');
  assert.equal(pfdGetStartDate(0), '2025-01-01');
  assert.equal(pfdGetStartDate(10), '2025-01-11');
  assert.equal(pfdGetStartDate(20), '2025-01-21');
  assert.equal(pfdGetStartDate(30), '2025-01-21');
  assert.equal(pfdGetStartDate(30.01), '2025-02-01');
  assert.equal(pfdGetStartDate(359.99), '2025-12-21');
  assert.equal(pfdGetStartDate(360), '2025-12-21');
  assert.equal(pfdGetStartDate(720), '2025-12-21');
  assert.equal(pfdGetStartDate(30.5, 365), '2025-02-01');

  const pfdAliasedRange = pfdCalculatePlanTimelineDateFromPosition(2025, 0, 360);
  assert.equal(pfdAliasedRange.endDate, pfdAliasedRange.startDate);
});

test('PfdPlanScheduleTimeline：保持旬边界和日期位置口径', () => {
  assert.deepEqual(
    [1, 10, 11, 20, 21, 31].map(pfdGetPlanTimelinePeriod),
    [0, 0, 1, 1, 2, 2],
  );

  const pfdJanuary = new Date(2025, 0, 20);
  const pfdJanuaryTime = pfdJanuary.getTime();
  assert.deepEqual(pfdGetPlanTimelineDatePosition(pfdJanuary), {
    month: 0,
    period: 1,
    dayInPeriod: 10,
  });
  assert.equal(pfdJanuary.getTime(), pfdJanuaryTime);

  assert.deepEqual(pfdGetPlanTimelineDatePosition(new Date(2025, 11, 31)), {
    month: 11,
    period: 2,
    dayInPeriod: 11,
  });

  const pfdInvalidPosition = pfdGetPlanTimelineDatePosition(new Date(Number.NaN));
  assert.equal(Number.isNaN(pfdInvalidPosition.month), true);
  assert.equal(pfdInvalidPosition.period, 2);
  assert.equal(Number.isNaN(pfdInvalidPosition.dayInPeriod), true);
});

test('PfdPlanScheduleDates：空值和零人月沿用一个月的导入日期', () => {
  const expected = {
    startDate: '2025-01-01',
    endDate: '2025-01-31',
  };

  assert.deepEqual(pfdCalculateImportedPlanDates(null, 2025), expected);
  assert.deepEqual(pfdCalculateImportedPlanDates(undefined, 2025), expected);
  assert.deepEqual(pfdCalculateImportedPlanDates(0, 2025), expected);
});

test('PfdPlanScheduleDates：小数人月向上取整并保留闰年边界', () => {
  assert.deepEqual(pfdCalculateImportedPlanDates(1.01, 2024), {
    startDate: '2024-01-01',
    endDate: '2024-02-29',
  });
  assert.deepEqual(pfdCalculateImportedPlanDates(1.5, 2025), {
    startDate: '2025-01-01',
    endDate: '2025-02-28',
  });
});

test('PfdPlanScheduleDates：十二及以上人月延续自然月跨年', () => {
  assert.deepEqual(pfdCalculateImportedPlanDates(12, 2025), {
    startDate: '2025-01-01',
    endDate: '2025-12-31',
  });
  assert.deepEqual(pfdCalculateImportedPlanDates(12.01, 2025), {
    startDate: '2025-01-01',
    endDate: '2026-01-31',
  });
});

test('PfdPlanScheduleDates：推荐时长沿用空值、非正数及向上取整语义', () => {
  assert.equal(pfdGetRecommendedPlanDuration(null), '-');
  assert.equal(pfdGetRecommendedPlanDuration(undefined), '-');
  assert.equal(pfdGetRecommendedPlanDuration(0), '-');
  assert.equal(pfdGetRecommendedPlanDuration(-1), '-');
  assert.equal(pfdGetRecommendedPlanDuration(0.1), '1个月');
  assert.equal(pfdGetRecommendedPlanDuration(1), '1个月');
  assert.equal(pfdGetRecommendedPlanDuration(1.01), '2个月');
  assert.equal(pfdGetRecommendedPlanDuration(12), '12个月');
});
