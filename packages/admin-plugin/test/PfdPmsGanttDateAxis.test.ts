// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildPmsGanttDateAxis,
  type PfdPmsGanttDateAxisViewType,
} from '../vue/phoenix-function-develop/domain/PfdPmsGanttDateAxis.ts';

const pfdBaseItemKeys = [
  'date',
  'dateString',
  'day',
  'month',
  'year',
  'isWeekend',
  'startDate',
  'endDate',
  'isExpanded',
];

function pfdLocalDate(
  pfdYear: number,
  pfdMonthIndex: number,
  pfdDay: number,
  pfdHour = 12,
  pfdMinute = 30,
  pfdSecond = 15,
  pfdMillisecond = 250,
): Date {
  return new Date(
    pfdYear,
    pfdMonthIndex,
    pfdDay,
    pfdHour,
    pfdMinute,
    pfdSecond,
    pfdMillisecond,
  );
}

function pfdHistoricalLocalDate(
  pfdYear: number,
  pfdMonthIndex: number,
  pfdDay: number,
): Date {
  const pfdDate = pfdLocalDate(2000, pfdMonthIndex, pfdDay);
  pfdDate.setFullYear(pfdYear);
  return pfdDate;
}

function pfdHasOwn(pfdValue: object, pfdKey: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(pfdValue, pfdKey);
}

test('PfdPmsGanttDateAxis：月视图从起始月一号开始并跨年生成到终止月', () => {
  const pfdItems = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2024, 10, 29),
    pfdLocalDate(2025, 1, 10),
    'month',
    () => {
      throw new Error('月视图不应读取年份展开状态');
    },
  );

  assert.deepEqual(
    pfdItems.map((pfdItem) => pfdItem.dateString),
    ['2024-11', '2024-12', '2025-01', '2025-02'],
  );
  assert.deepEqual(
    pfdItems.map((pfdItem) => [
      pfdItem.startDate.getDate(),
      pfdItem.endDate.getDate(),
    ]),
    [[1, 30], [1, 31], [1, 31], [1, 28]],
  );
});

test('PfdPmsGanttDateAxis：月视图保留本地闰年二月边界', () => {
  const pfdItems = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2024, 1, 29),
    pfdLocalDate(2024, 1, 29),
    'month',
    () => false,
  );

  assert.equal(pfdItems.length, 1);
  assert.equal(pfdItems[0]?.startDate.getFullYear(), 2024);
  assert.equal(pfdItems[0]?.startDate.getMonth(), 1);
  assert.equal(pfdItems[0]?.startDate.getDate(), 1);
  assert.equal(pfdItems[0]?.endDate.getDate(), 29);
  assert.equal(pfdItems[0]?.startDate.getHours(), 0);
  assert.equal(pfdItems[0]?.endDate.getHours(), 0);
});

test('PfdPmsGanttDateAxis：月游标保留起始时分秒并影响终点月是否进入', () => {
  const pfdStartDate = pfdLocalDate(2025, 0, 20, 10, 20, 30, 400);
  const pfdBoundary = pfdLocalDate(2025, 1, 1, 10, 20, 30, 400);
  const pfdBeforeBoundary = new Date(pfdBoundary.getTime() - 1);

  assert.deepEqual(
    pfdBuildPmsGanttDateAxis(
      pfdStartDate,
      pfdBeforeBoundary,
      'month',
      () => false,
    ).map((pfdItem) => pfdItem.dateString),
    ['2025-01'],
  );
  assert.deepEqual(
    pfdBuildPmsGanttDateAxis(
      pfdStartDate,
      pfdBoundary,
      'month',
      () => false,
    ).map((pfdItem) => pfdItem.dateString),
    ['2025-01', '2025-02'],
  );
});

test('PfdPmsGanttDateAxis：月循环每轮直接转换终止 Date', () => {
  class PfdObservedEndDate extends Date {
    pfdValueOfCalls = 0;

    override valueOf(): number {
      this.pfdValueOfCalls += 1;
      return super.valueOf();
    }
  }

  const pfdEndDate = new PfdObservedEndDate(
    pfdLocalDate(2025, 2, 15).getTime(),
  );
  const pfdItems = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2025, 0, 15),
    pfdEndDate,
    'month',
    () => false,
  );

  assert.equal(pfdItems.length, 3);
  assert.equal(pfdEndDate.pfdValueOfCalls, 4);
});

test('PfdPmsGanttDateAxis：月视图不读取展开回调且条目无 months 自有属性', () => {
  let pfdCallbackCalls = 0;
  const pfdItems = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2025, 0, 1),
    pfdLocalDate(2025, 1, 1),
    'month',
    () => {
      pfdCallbackCalls += 1;
      return true;
    },
  );

  assert.equal(pfdCallbackCalls, 0);
  assert.equal(
    pfdItems.every((pfdItem) => !pfdHasOwn(pfdItem, 'months')),
    true,
  );
});

test('PfdPmsGanttDateAxis：年视图按顺序每年仅读取一次回调并仅展开指定年份', () => {
  const pfdReadYears: number[] = [];
  const pfdItems = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2023, 10, 1),
    pfdLocalDate(2026, 1, 1),
    'year',
    (pfdYear) => {
      pfdReadYears.push(pfdYear);
      return pfdYear === 2025;
    },
  );

  assert.deepEqual(pfdReadYears, [2023, 2024, 2025, 2026]);
  assert.deepEqual(
    pfdItems.map((pfdItem) => pfdItem.dateString),
    ['2023', '2024', '2025', '2026'],
  );
  assert.deepEqual(
    pfdItems.map((pfdItem) => pfdHasOwn(pfdItem, 'months')),
    [false, false, true, false],
  );
});

test('PfdPmsGanttDateAxis：展开回调的弱类型原值直接写入并按 truthy 判断', () => {
  const pfdItems = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2024, 0, 1),
    pfdLocalDate(2025, 0, 1),
    'year',
    (pfdYear) => pfdYear === 2024 ? 'expanded' : 0,
  );

  assert.equal(pfdItems[0]?.isExpanded, 'expanded');
  assert.equal(pfdHasOwn(pfdItems[0]!, 'months'), true);
  assert.equal(pfdItems[1]?.isExpanded, 0);
  assert.equal(pfdHasOwn(pfdItems[1]!, 'months'), false);
});

test('PfdPmsGanttDateAxis：未展开年份不写入 months: undefined', () => {
  const pfdItem = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2025, 0, 1),
    pfdLocalDate(2025, 11, 31),
    'year',
    () => false,
  )[0]!;

  assert.deepEqual(Object.keys(pfdItem), pfdBaseItemKeys);
  assert.equal(pfdHasOwn(pfdItem, 'months'), false);
});

test('PfdPmsGanttDateAxis：展开年份恰有十二个月且 months 键最后', () => {
  const pfdItem = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2024, 0, 1),
    pfdLocalDate(2024, 11, 31),
    'year',
    () => true,
  )[0]!;

  assert.deepEqual(Object.keys(pfdItem), [...pfdBaseItemKeys, 'months']);
  assert.equal(pfdItem.months?.length, 12);
  assert.deepEqual(
    pfdItem.months?.map((pfdMonthItem) => pfdMonthItem.dateString),
    [
      '2024-01',
      '2024-02',
      '2024-03',
      '2024-04',
      '2024-05',
      '2024-06',
      '2024-07',
      '2024-08',
      '2024-09',
      '2024-10',
      '2024-11',
      '2024-12',
    ],
  );
  assert.equal(pfdItem.months?.[1]?.endDate.getDate(), 29);
  assert.deepEqual(Object.keys(pfdItem.months![0]!), pfdBaseItemKeys);
  assert.equal(
    pfdItem.months?.every(
      (pfdMonthItem) => !pfdHasOwn(pfdMonthItem, 'months'),
    ),
    true,
  );
});

test('PfdPmsGanttDateAxis：条目 date 与 startDate 保持等值但不同引用', () => {
  const pfdMonthItem = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2025, 4, 20),
    pfdLocalDate(2025, 4, 20),
    'month',
    () => false,
  )[0]!;
  const pfdYearItem = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2025, 4, 20),
    pfdLocalDate(2025, 4, 20),
    'year',
    () => false,
  )[0]!;

  for (const pfdItem of [pfdMonthItem, pfdYearItem]) {
    assert.notEqual(pfdItem.date, pfdItem.startDate);
    assert.equal(pfdItem.date.getTime(), pfdItem.startDate.getTime());
    assert.notEqual(pfdItem.startDate, pfdItem.endDate);
  }
});

test('PfdPmsGanttDateAxis：月视图反向跨月为空但同月会在月初归一后生成', () => {
  assert.deepEqual(
    pfdBuildPmsGanttDateAxis(
      pfdLocalDate(2025, 2, 1),
      pfdLocalDate(2025, 0, 31),
      'month',
      () => false,
    ),
    [],
  );
  assert.deepEqual(
    pfdBuildPmsGanttDateAxis(
      pfdLocalDate(2025, 0, 31),
      pfdLocalDate(2025, 0, 1),
      'month',
      () => false,
    ).map((pfdItem) => pfdItem.dateString),
    ['2025-01'],
  );
});

test('PfdPmsGanttDateAxis：无效日期为空而同年内真实起止倒置仍生成年份', () => {
  const pfdInvalidDate = new Date(Number.NaN);

  assert.deepEqual(
    pfdBuildPmsGanttDateAxis(
      pfdInvalidDate,
      pfdLocalDate(2025, 0, 1),
      'month',
      () => false,
    ),
    [],
  );
  assert.deepEqual(
    pfdBuildPmsGanttDateAxis(
      pfdLocalDate(2025, 0, 1),
      pfdInvalidDate,
      'year',
      () => false,
    ),
    [],
  );
  assert.deepEqual(
    pfdBuildPmsGanttDateAxis(
      pfdLocalDate(2025, 11, 31),
      pfdLocalDate(2025, 0, 1),
      'year',
      () => false,
    ).map((pfdItem) => pfdItem.year),
    [2025],
  );
});

test('PfdPmsGanttDateAxis：Date 输入在月视图和年视图中均不修改', () => {
  const pfdMonthStart = pfdLocalDate(2025, 0, 31, 23);
  const pfdMonthEnd = pfdLocalDate(2025, 2, 1, 1);
  const pfdYearStart = pfdLocalDate(2024, 5, 15, 2);
  const pfdYearEnd = pfdLocalDate(2025, 7, 20, 3);
  const pfdInputs = [
    pfdMonthStart,
    pfdMonthEnd,
    pfdYearStart,
    pfdYearEnd,
  ];
  const pfdTimestamps = pfdInputs.map((pfdDate) => pfdDate.getTime());

  pfdBuildPmsGanttDateAxis(
    pfdMonthStart,
    pfdMonthEnd,
    'month',
    () => false,
  );
  pfdBuildPmsGanttDateAxis(
    pfdYearStart,
    pfdYearEnd,
    'year',
    () => true,
  );

  assert.deepEqual(
    pfdInputs.map((pfdDate) => pfdDate.getTime()),
    pfdTimestamps,
  );
});

test('PfdPmsGanttDateAxis：非法运行时视图值继续回落到年分支', () => {
  const pfdItems = pfdBuildPmsGanttDateAxis(
    pfdLocalDate(2024, 6, 1),
    pfdLocalDate(2025, 6, 1),
    'week' as unknown as PfdPmsGanttDateAxisViewType,
    () => false,
  );

  assert.deepEqual(
    pfdItems.map((pfdItem) => pfdItem.dateString),
    ['2024', '2025'],
  );
});

test('PfdPmsGanttDateAxis：年展开回调异常继续原样传播', () => {
  const pfdFailure = new Error('读取展开状态失败');

  assert.throws(
    () => pfdBuildPmsGanttDateAxis(
      pfdLocalDate(2025, 0, 1),
      pfdLocalDate(2025, 11, 31),
      'year',
      () => {
        throw pfdFailure;
      },
    ),
    (pfdError: unknown) => pfdError === pfdFailure,
  );
});

test('PfdPmsGanttDateAxis：0–99 年继续保留 Date 构造器的 1900 映射', () => {
  const pfdMonthItem = pfdBuildPmsGanttDateAxis(
    pfdHistoricalLocalDate(50, 0, 15),
    pfdHistoricalLocalDate(50, 0, 31),
    'month',
    () => false,
  )[0]!;
  const pfdReadYears: number[] = [];
  const pfdYearItem = pfdBuildPmsGanttDateAxis(
    pfdHistoricalLocalDate(50, 5, 1),
    pfdHistoricalLocalDate(50, 4, 1),
    'year',
    (pfdYear) => {
      pfdReadYears.push(pfdYear);
      return false;
    },
  )[0]!;

  assert.equal(pfdMonthItem.year, 50);
  assert.equal(pfdMonthItem.startDate.getFullYear(), 1950);
  assert.deepEqual(pfdReadYears, [50]);
  assert.equal(pfdYearItem.year, 50);
  assert.equal(pfdYearItem.startDate.getFullYear(), 1950);
});
