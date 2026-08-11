// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildWorkHoursDetailRadarStatistics,
  pfdBuildWorkHoursMonthlyChartStatistics,
  pfdResolveWorkHoursAdjacentUser,
  pfdResolveWorkHoursChartTimeRange,
} from '../vue/phoenix-function-develop/domain/PfdWorkHoursChartStatistics.ts';

test('PfdWorkHoursChartStatistics：用户前后切换保持首尾循环语义', () => {
  const pfdUsers = ['甲', '乙', '丙'];
  const pfdUsersSnapshot = structuredClone(pfdUsers);

  assert.equal(
    pfdResolveWorkHoursAdjacentUser([], '甲', 'previous'),
    undefined,
  );
  assert.equal(
    pfdResolveWorkHoursAdjacentUser([], '甲', 'next'),
    undefined,
  );
  assert.equal(
    pfdResolveWorkHoursAdjacentUser(pfdUsers, '缺失', 'previous'),
    '甲',
  );
  assert.equal(
    pfdResolveWorkHoursAdjacentUser(pfdUsers, '', 'next'),
    '甲',
  );
  assert.equal(
    pfdResolveWorkHoursAdjacentUser(pfdUsers, '甲', 'previous'),
    '丙',
  );
  assert.equal(
    pfdResolveWorkHoursAdjacentUser(pfdUsers, '丙', 'next'),
    '甲',
  );
  assert.equal(
    pfdResolveWorkHoursAdjacentUser(pfdUsers, '乙', 'previous'),
    '甲',
  );
  assert.equal(
    pfdResolveWorkHoursAdjacentUser(pfdUsers, '乙', 'next'),
    '丙',
  );
  assert.equal(
    pfdResolveWorkHoursAdjacentUser(['', '乙'], '缺失', 'next'),
    '',
  );
  assert.deepEqual(pfdUsers, pfdUsersSnapshot);
});

test('PfdWorkHoursChartStatistics：滑块范围保持既有透传与回退语义', () => {
  const pfdTuple: [number, number] = [12, 87];
  const pfdTupleSnapshot = structuredClone(pfdTuple);

  assert.deepEqual(pfdResolveWorkHoursChartTimeRange(pfdTuple), {
    start: 12,
    end: 87,
  });
  assert.deepEqual(pfdResolveWorkHoursChartTimeRange([100, 0]), {
    start: 100,
    end: 0,
  });
  assert.deepEqual(pfdResolveWorkHoursChartTimeRange(0), {
    start: 0,
    end: 100,
  });
  assert.deepEqual(pfdResolveWorkHoursChartTimeRange(42), {
    start: 0,
    end: 100,
  });
  assert.deepEqual(pfdResolveWorkHoursChartTimeRange(100), {
    start: 0,
    end: 100,
  });
  assert.deepEqual(pfdTuple, pfdTupleSnapshot);
});

test('PfdWorkHoursChartStatistics：详情雷达按时间窗取值且刻度保持全量稳定', () => {
  const pfdMonths = ['2025年1月', '2025年2月', '2025年3月'];
  const pfdHours = [100, 1, 0];
  const pfdMonthsSnapshot = structuredClone(pfdMonths);
  const pfdHoursSnapshot = structuredClone(pfdHours);

  const pfdResult = pfdBuildWorkHoursDetailRadarStatistics(
    pfdMonths,
    pfdHours,
    { start: 34, end: 67 },
  );

  assert.deepEqual(pfdResult.filteredMonths, ['2025年2月', '2025年3月']);
  assert.deepEqual(pfdResult.filteredUserHoursData, [1, 0]);
  assert.deepEqual(pfdResult.indicator, [
    { name: '2025年2月', max: 120, min: 0 },
    { name: '2025年3月', max: 120, min: 0 },
  ]);
  assert.deepEqual(pfdMonths, pfdMonthsSnapshot);
  assert.deepEqual(pfdHours, pfdHoursSnapshot);
});

test('PfdWorkHoursChartStatistics：详情雷达为缺失值补零并支持空选月', () => {
  const pfdResult = pfdBuildWorkHoursDetailRadarStatistics(
    ['2025年1月', '2025年2月'],
    [],
    { start: 0, end: 100 },
  );
  const pfdEmptyRangeResult = pfdBuildWorkHoursDetailRadarStatistics(
    ['2025年1月', '2025年2月'],
    [],
    { start: 100, end: 100 },
  );

  assert.deepEqual(pfdResult.filteredUserHoursData, [0, 0]);
  assert.deepEqual(pfdResult.indicator, [
    { name: '2025年1月', max: 12, min: 0 },
    { name: '2025年2月', max: 12, min: 0 },
  ]);
  assert.deepEqual(pfdEmptyRangeResult.filteredMonths, []);
  assert.deepEqual(pfdEmptyRangeResult.filteredUserHoursData, []);
  assert.deepEqual(pfdEmptyRangeResult.indicator, []);
});

test('PfdWorkHoursChartStatistics：单月折线仍生成柱状序列', () => {
  const pfdResult = pfdBuildWorkHoursMonthlyChartStatistics(
    [{ workDate: '2025年1月', userName: '甲', hours: 8 }],
    'line',
    { start: 0, end: 100 },
  );

  assert.deepEqual(pfdResult.months, ['2025年1月']);
  assert.deepEqual(pfdResult.users, ['甲']);
  assert.deepEqual(pfdResult.series, [{
    name: '甲',
    type: 'bar',
    data: [8],
    smooth: false,
    symbol: undefined,
    symbolSize: undefined,
    barWidth: undefined,
    barMinWidth: 5,
    barMaxWidth: undefined,
  }]);
});

test('PfdWorkHoursChartStatistics：饼图只汇总时间窗内月份并保留零工时用户', () => {
  const pfdResult = pfdBuildWorkHoursMonthlyChartStatistics(
    [
      { workDate: '2025年1月', userName: '甲', hours: 4 },
      { workDate: '2025年2月', userName: '乙', hours: 3 },
      { workDate: '2025年3月', userName: '甲', hours: 5 },
      { workDate: '2025年4月', userName: '乙', hours: 2 },
      { workDate: '无效日期', userName: '丙', hours: 8 },
    ],
    'pie',
    { start: 25, end: 75 },
  );

  assert.deepEqual(pfdResult.months, [
    '2025年1月',
    '2025年2月',
    '2025年3月',
    '2025年4月',
  ]);
  assert.deepEqual(pfdResult.users, ['丙', '乙', '甲']);
  assert.ok('pieData' in pfdResult);
  assert.deepEqual(pfdResult.pieData, [
    { name: '甲', value: 5 },
    { name: '乙', value: 3 },
    { name: '丙', value: 0 },
  ]);
  assert.deepEqual(pfdResult.series, [{
    name: '工时分布',
    type: 'pie',
    data: pfdResult.pieData,
    radius: ['40%', '70%'],
    emphasis: {
      itemStyle: {
        shadowBlur: 10,
        shadowOffsetX: 0,
        shadowColor: 'rgba(0, 0, 0, 0.5)',
      },
    },
  }]);
});

test('PfdWorkHoursChartStatistics：雷达图按全量月份补零并沿用四段刻度', () => {
  const pfdResult = pfdBuildWorkHoursMonthlyChartStatistics(
    [
      { workDate: '2025年1月', userName: '甲', hours: 8 },
      { workDate: '2025年2月', userName: '乙', hours: 9 },
    ],
    'radar',
    { start: 0, end: 100 },
  );

  assert.ok('indicator' in pfdResult);
  assert.deepEqual(pfdResult.indicator, [
    { name: '2025年1月', max: 20, min: 0 },
    { name: '2025年2月', max: 20, min: 0 },
  ]);
  assert.deepEqual(pfdResult.series, [
    { name: '乙', type: 'radar', data: [{ name: '乙', value: [0, 9] }] },
    { name: '甲', type: 'radar', data: [{ name: '甲', value: [8, 0] }] },
  ]);
});

test('PfdWorkHoursChartStatistics：普通线图和散点图保持符号、平滑和尺寸', () => {
  const pfdRecords = [
    { workDate: '2025年1月', userName: '甲', hours: 2 },
    { workDate: '2025年2月', userName: '乙', hours: 3 },
  ];
  const pfdLine = pfdBuildWorkHoursMonthlyChartStatistics(
    pfdRecords,
    'line',
    { start: 0, end: 100 },
  );
  const pfdScatter = pfdBuildWorkHoursMonthlyChartStatistics(
    pfdRecords,
    'scatter',
    { start: 0, end: 100 },
  );
  const pfdBar = pfdBuildWorkHoursMonthlyChartStatistics(
    pfdRecords,
    'bar',
    { start: 0, end: 100 },
  );

  assert.deepEqual(pfdLine.series, [
    {
      name: '乙', type: 'line', data: [0, 3], smooth: true, symbol: 'circle', symbolSize: 6,
      barWidth: undefined, barMinWidth: undefined, barMaxWidth: undefined,
    },
    {
      name: '甲', type: 'line', data: [2, 0], smooth: true, symbol: 'rect', symbolSize: 6,
      barWidth: undefined, barMinWidth: undefined, barMaxWidth: undefined,
    },
  ]);
  assert.deepEqual(pfdScatter.series, [
    {
      name: '乙', type: 'scatter', data: [0, 3], smooth: false, symbol: 'circle', symbolSize: 8,
      barWidth: undefined, barMinWidth: undefined, barMaxWidth: undefined,
    },
    {
      name: '甲', type: 'scatter', data: [2, 0], smooth: false, symbol: 'rect', symbolSize: 8,
      barWidth: undefined, barMinWidth: undefined, barMaxWidth: undefined,
    },
  ]);
  assert.deepEqual(pfdBar.series, [
    {
      name: '乙', type: 'bar', data: [0, 3], smooth: false, symbol: undefined, symbolSize: undefined,
      barWidth: undefined, barMinWidth: 5, barMaxWidth: undefined,
    },
    {
      name: '甲', type: 'bar', data: [2, 0], smooth: false, symbol: undefined, symbolSize: undefined,
      barWidth: undefined, barMinWidth: 5, barMaxWidth: undefined,
    },
  ]);
});

test('PfdWorkHoursChartStatistics：超过二十名用户时循环使用图表符号', () => {
  const pfdRecords = Array.from({ length: 21 }, (_, pfdIndex) => ({
    workDate: '2025年1月',
    userName: `用户${String(pfdIndex + 1).padStart(2, '0')}`,
    hours: pfdIndex + 1,
  }));
  const pfdResult = pfdBuildWorkHoursMonthlyChartStatistics(
    pfdRecords,
    'scatter',
    { start: 0, end: 100 },
  );

  assert.equal(pfdResult.series.length, 21);
  const pfdFirstSeries = pfdResult.series[0];
  const pfdRepeatedSeries = pfdResult.series[20];
  assert.ok(pfdFirstSeries && 'symbol' in pfdFirstSeries);
  assert.ok(pfdRepeatedSeries && 'symbol' in pfdRepeatedSeries);
  assert.equal(pfdFirstSeries.symbol, 'circle');
  assert.equal(pfdRepeatedSeries.symbol, 'circle');
});

test('PfdWorkHoursChartStatistics：空记录的普通图表保持空序列', () => {
  const pfdResult = pfdBuildWorkHoursMonthlyChartStatistics(
    [],
    'line',
    { start: 0, end: 100 },
  );

  assert.deepEqual(pfdResult.months, []);
  assert.deepEqual(pfdResult.users, []);
  assert.deepEqual(pfdResult.series, []);
});
