// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdAggregateWorkHoursByMonth,
  pfdCalculateWorkHoursRadarMaximum,
  pfdCompareWorkHoursMonthsAscending,
  pfdCompareWorkHoursRecordsByDate,
  pfdExtractWorkHoursMonth,
  pfdFormatWorkHoursTimeRange,
  pfdGetUserMonthlyHours,
  pfdResolveWorkHoursSliderMonth,
  pfdSelectWorkHoursMonthsByRange,
} from '../vue/phoenix-function-develop/domain/PfdWorkHoursAnalysis.ts';

const PfdMonths = ['2024年12月', '2025年1月', '2025年2月', '2025年3月'];

test('PfdWorkHoursAnalysis：提取月份并按跨年时间升序排列', () => {
  assert.equal(pfdExtractWorkHoursMonth('记录于2025年2月18日'), '2025年2月');
  assert.equal(pfdExtractWorkHoursMonth('未知日期'), null);
  assert.deepEqual(
    ['2025年2月', '2024年12月', '2025年1月'].sort(
      pfdCompareWorkHoursMonthsAscending,
    ),
    ['2024年12月', '2025年1月', '2025年2月'],
  );
});

test('PfdWorkHoursAnalysis：按月份和用户累加工时且保留原有用户集合语义', () => {
  const result = pfdAggregateWorkHoursByMonth([
    { workDate: '2025年2月1日', userName: '乙', hours: 3 },
    { workDate: '2025年1月', userName: '甲', hours: 2 },
    { workDate: '2025年2月12日', userName: '乙', hours: 4.5 },
    { workDate: '无效日期', userName: '丙', hours: 8 },
    { workDate: '2025年2月20日', userName: '甲', hours: Number.NaN },
  ]);

  assert.deepEqual(result.months, ['2025年1月', '2025年2月']);
  assert.deepEqual(result.users, ['丙', '乙', '甲']);
  assert.equal(result.stats.get('2025年1月')?.get('甲'), 2);
  assert.equal(result.stats.get('2025年2月')?.get('乙'), 7.5);
  assert.equal(result.stats.get('2025年2月')?.get('甲'), 0);
});

test('PfdWorkHoursAnalysis：百分比时间窗保持全量和半区间边界', () => {
  assert.equal(pfdSelectWorkHoursMonthsByRange(PfdMonths, 0, 100), PfdMonths);
  assert.deepEqual(
    pfdSelectWorkHoursMonthsByRange(PfdMonths, 0, 50),
    ['2024年12月', '2025年1月'],
  );
  assert.deepEqual(
    pfdSelectWorkHoursMonthsByRange(PfdMonths, 50, 100),
    ['2025年2月', '2025年3月'],
  );
  assert.deepEqual(pfdSelectWorkHoursMonthsByRange([], 0, 100), []);
});

test('PfdWorkHoursAnalysis：标题和滑块提示沿用月份索引规则', () => {
  assert.equal(
    pfdFormatWorkHoursTimeRange(PfdMonths, 0, 100),
    '2024年12月 ~ 2025年3月',
  );
  assert.equal(
    pfdFormatWorkHoursTimeRange(PfdMonths, 25, 75),
    '2025年1月 ~ 2025年2月',
  );
  assert.equal(pfdFormatWorkHoursTimeRange([], 0, 100), '');
  assert.equal(pfdResolveWorkHoursSliderMonth(PfdMonths, 0), '2024年12月');
  assert.equal(pfdResolveWorkHoursSliderMonth(PfdMonths, 100), '2025年3月');
  assert.equal(pfdResolveWorkHoursSliderMonth([], 50), '');
});

test('PfdWorkHoursAnalysis：雷达上限保持四段刻度算法', () => {
  assert.equal(pfdCalculateWorkHoursRadarMaximum([]), 12);
  assert.equal(pfdCalculateWorkHoursRadarMaximum([0]), 12);
  assert.equal(pfdCalculateWorkHoursRadarMaximum([8]), 12);
  assert.equal(pfdCalculateWorkHoursRadarMaximum([9]), 20);
  assert.equal(pfdCalculateWorkHoursRadarMaximum([20]), 32);
  assert.equal(pfdCalculateWorkHoursRadarMaximum([100]), 120);
  assert.equal(pfdCalculateWorkHoursRadarMaximum([Number.NaN, -3]), 12);
});

test('PfdWorkHoursAnalysis：单用户序列按月份补零', () => {
  const aggregation = pfdAggregateWorkHoursByMonth([
    { workDate: '2025年1月', userName: '甲', hours: 2 },
    { workDate: '2025年2月', userName: '乙', hours: 3 },
    { workDate: '2025年3月', userName: '甲', hours: 5 },
  ]);
  assert.deepEqual(
    pfdGetUserMonthlyHours(aggregation.stats, aggregation.months, '甲'),
    [2, 0, 5],
  );
});

test('PfdWorkHoursAnalysis：日期排序将无效值放在有效日期之后', () => {
  const records = [
    { workDate: '无效日期' },
    { workDate: '2025年2月' },
    { workDate: '2025年1月31日' },
    { workDate: '' },
  ];
  records.sort(pfdCompareWorkHoursRecordsByDate);
  assert.deepEqual(records.map(record => record.workDate), [
    '2025年1月31日',
    '2025年2月',
    '无效日期',
    '',
  ]);
});
