// SPDX-FileCopyrightText: 2026 The Phoenix Contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildFunctionYearDevelopGroupMatrix,
  pfdCalculateFunctionAnalysisSummary,
  pfdCalculateFunctionDevelopGroupStatistics,
  pfdCalculateFunctionYearStatistics,
  pfdCollectFunctionAnalysisYears,
  type PfdFunctionAnalysisItem,
} from '../src/domain/PfdFunctionAnalysisStatistics.ts';

const pfdAssertCloseTo = (actual: number, expected: number) => {
  assert.ok(Math.abs(actual - expected) < 0.000001, `${actual} !== ${expected}`);
};

test('PfdFunctionAnalysisStatistics：年度统计保持排序、换算和输入不变', () => {
  const items: PfdFunctionAnalysisItem[] = [
    { targetYear: 2026, personMonths: 12, outsourceCost: 0 },
    { targetYear: 2025, personMonths: 6, outsourceCost: 10000 },
    { targetYear: 2025, personMonths: 0, outsourceCost: 20000 },
    { targetYear: 2025, personMonths: -3, outsourceCost: -5 },
  ];
  const snapshot = structuredClone(items);
  const result = pfdCalculateFunctionYearStatistics(items);

  assert.deepEqual(items, snapshot);
  assert.deepEqual(result.map(item => item.year), [2025, 2026]);
  assert.deepEqual(result.map(item => item.personMonths), [6, 12]);
  assert.deepEqual(result.map(item => item.personYears), [0.5, 1]);
  assert.deepEqual(result.map(item => item.functionCount), [2, 1]);
  assert.deepEqual(result.map(item => item.outsourceCostWan), [3, 0]);
  pfdAssertCloseTo(result[0]?.percentage ?? -1, 100 / 3);
  pfdAssertCloseTo(result[1]?.percentage ?? -1, 200 / 3);
  assert.equal(result[0]?.costPercentage, 100);
});

test('PfdFunctionAnalysisStatistics：零指标年份仍进入覆盖年份和平均分母', () => {
  const items = [{ targetYear: 2027, personMonths: 0, outsourceCost: 0 }];
  const statistics = pfdCalculateFunctionYearStatistics(items);
  const summary = pfdCalculateFunctionAnalysisSummary(items, statistics);

  assert.deepEqual(statistics, [{
    year: 2027,
    personMonths: 0,
    personYears: 0,
    functionCount: 0,
    outsourceCost: 0,
    outsourceCostWan: 0,
    percentage: 0,
    costPercentage: 0,
  }]);
  assert.deepEqual(summary, {
    totalPersonMonths: 0,
    functionCountWithData: 0,
    yearCount: 1,
    averagePerYear: 0,
  });
});

test('PfdFunctionAnalysisStatistics：摘要功能数只看正人月且允许无年份', () => {
  const items = [
    { personMonths: 4 },
    { targetYear: 2025, personMonths: 0, outsourceCost: 10000 },
  ];
  const statistics = pfdCalculateFunctionYearStatistics(items);
  const summary = pfdCalculateFunctionAnalysisSummary(items, statistics);

  assert.equal(statistics[0]?.functionCount, 1);
  assert.equal(summary.functionCountWithData, 1);
  assert.equal(summary.totalPersonMonths, 0);
  assert.equal(summary.yearCount, 1);
});

test('PfdFunctionAnalysisStatistics：软删除记录维持当前参与统计的口径', () => {
  const items = [{
    targetYear: 2025,
    personMonths: 12,
    outsourceCost: 20000,
    deletedAt: '2026-01-01T00:00:00.000Z',
  }];
  const statistics = pfdCalculateFunctionYearStatistics(items);

  assert.equal(statistics[0]?.personMonths, 12);
  assert.equal(statistics[0]?.functionCount, 1);
  assert.equal(statistics[0]?.outsourceCost, 20000);
});

test('PfdFunctionAnalysisStatistics：可用年份去重升序并排除零年份', () => {
  assert.deepEqual(pfdCollectFunctionAnalysisYears([
    { targetYear: 2026 },
    { targetYear: 0 },
    { targetYear: 2025 },
    { targetYear: 2026 },
    { targetYear: null },
  ]), [2025, 2026]);
});

const PfdDevelopGroupItems: PfdFunctionAnalysisItem[] = [
  { developGroup: '甲组', personMonths: 12 },
  { targetYear: 2025, developGroup: '甲组', personMonths: 12 },
  { targetYear: 2026, developGroup: '乙组', personMonths: 24 },
  { targetYear: 2025, developGroup: '乙组', personMonths: 12 },
  { targetYear: 2025, developGroup: '费用组', outsourceCost: 50000 },
];

test('PfdFunctionAnalysisStatistics：开发组全部年份仍要求目标年份', () => {
  const result = pfdCalculateFunctionDevelopGroupStatistics(
    PfdDevelopGroupItems,
    'all',
  );

  assert.deepEqual(result.map(item => item.developGroup), ['乙组', '甲组']);
  assert.deepEqual(result.map(item => item.personMonths), [36, 12]);
  assert.deepEqual(result.map(item => item.functionCount), [2, 1]);
  assert.deepEqual(result.map(item => item.personYears), [3, 1]);
});

test('PfdFunctionAnalysisStatistics：开发组指定年份精确匹配且非法年份为空', () => {
  const result = pfdCalculateFunctionDevelopGroupStatistics(
    PfdDevelopGroupItems,
    '2025',
  );

  assert.deepEqual(result.map(item => item.developGroup), ['甲组', '乙组']);
  assert.deepEqual(result.map(item => item.personMonths), [12, 12]);
  assert.equal(result[0]?.percentage, 50);
  assert.equal(result[1]?.percentage, 50);
  assert.deepEqual(
    pfdCalculateFunctionDevelopGroupStatistics(PfdDevelopGroupItems, '无效'),
    [],
  );
  assert.deepEqual(
    pfdCalculateFunctionDevelopGroupStatistics([
      { targetYear: 0, developGroup: '零年组', personMonths: 12 },
    ], '0').map(item => item.developGroup),
    ['零年组'],
  );
});

const PfdMatrixItems: PfdFunctionAnalysisItem[] = [
  { targetYear: 2026, developGroup: '乙组', personMonths: 6 },
  { targetYear: 2025, developGroup: '甲组', personMonths: 12 },
  { targetYear: 2026, developGroup: '甲组', personMonths: 12 },
  { targetYear: 2025, developGroup: '甲组', personMonths: 0 },
];

test('PfdFunctionAnalysisStatistics：年份开发组矩阵排序并补零', () => {
  assert.deepEqual(
    pfdBuildFunctionYearDevelopGroupMatrix(PfdMatrixItems, 'personMonths'),
    {
      years: ['2025', '2026'],
      groups: ['乙组', '甲组'],
      valuesByGroup: [
        { group: '乙组', values: [0, 6] },
        { group: '甲组', values: [12, 12] },
      ],
    },
  );
});

test('PfdFunctionAnalysisStatistics：年份开发组矩阵按人年换算且不提前舍入', () => {
  assert.deepEqual(
    pfdBuildFunctionYearDevelopGroupMatrix(PfdMatrixItems, 'personYears'),
    {
      years: ['2025', '2026'],
      groups: ['乙组', '甲组'],
      valuesByGroup: [
        { group: '乙组', values: [0, 0.5] },
        { group: '甲组', values: [1, 1] },
      ],
    },
  );
});
