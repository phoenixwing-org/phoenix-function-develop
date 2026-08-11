// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildFunctionAnalysisRefreshKey,
  pfdBuildFunctionAnalysisYearGroupDisplaySeries,
  pfdCalculateFunctionAnalysisSummary,
  pfdCalculateFunctionDevelopGroupStatistics,
  pfdCalculateFunctionYearStatistics,
  pfdFormatFunctionAnalysisDevelopGroupTooltip,
} from '../vue/phoenix-function-develop/domain/PfdFunctionAnalysisStatistics.ts';

test('Pfd 人员需求分析：年度汇总、换算和覆盖年份保持 Legacy 口径', () => {
  const pfdItems = [
    { targetYear: 2026, personMonths: 12, outsourceCost: 0 },
    { targetYear: 2025, personMonths: 6, outsourceCost: 10000 },
    { targetYear: 2025, personMonths: 0, outsourceCost: 20000 },
    { targetYear: 2027, personMonths: 0, outsourceCost: 0 },
  ];
  const pfdStatistics = pfdCalculateFunctionYearStatistics(pfdItems);
  assert.deepEqual(pfdStatistics.map(item => item.year), [2025, 2026, 2027]);
  assert.deepEqual(pfdStatistics.map(item => item.personYears), [0.5, 1, 0]);
  assert.deepEqual(pfdStatistics.map(item => item.outsourceCostWan), [3, 0, 0]);
  assert.deepEqual(pfdCalculateFunctionAnalysisSummary(pfdItems, pfdStatistics), {
    totalPersonMonths: 18,
    functionCountWithData: 2,
    yearCount: 3,
    averagePerYear: 6,
  });
});

test('Pfd 人员需求分析：分组矩阵和提示文案保持 Legacy 规则', () => {
  const pfdItems = [
    { targetYear: 2025, developGroup: '甲组', personMonths: 12 },
    { targetYear: 2026, developGroup: '乙组', personMonths: 24 },
    { targetYear: 2025, developGroup: '乙组', personMonths: 12 },
  ];
  const pfdStatistics = pfdCalculateFunctionDevelopGroupStatistics(pfdItems, 'all');
  assert.deepEqual(pfdStatistics.map(item => item.developGroup), ['乙组', '甲组']);
  const pfdChart = pfdBuildFunctionAnalysisYearGroupDisplaySeries({
    years: ['2025'],
    groups: ['甲组', '乙组'],
    data: [
      { name: '甲组', type: 'bar', stack: 'total', data: [1], label: { show: false, position: 'top', formatter: () => '' } },
      { name: '乙组', type: 'bar', stack: 'total', data: [2.25], label: { show: false, position: 'top', formatter: () => '' } },
    ],
  }, 'stack', true);
  assert.equal(pfdChart[1]?.label.show, true);
  assert.equal(pfdFormatFunctionAnalysisDevelopGroupTooltip(
    [{ dataIndex: 0, name: '乙组', seriesName: '功能数', value: 2 }, { dataIndex: 0, name: '乙组', seriesName: '人年', value: 3 }],
    pfdStatistics,
  ), '乙组<br/>人年: 3.0<br/>功能数: 2<br/>人月: 36.0');
});

test('Pfd 人员需求分析：刷新 key 只消费图表字段', () => {
  const pfdBase = [{ targetYear: 2025, personMonths: 12, outsourceCost: 10000, developGroup: '甲组' }];
  assert.equal(
    pfdBuildFunctionAnalysisRefreshKey([{ ...pfdBase[0], function: '改名不影响图表' }]),
    pfdBuildFunctionAnalysisRefreshKey(pfdBase),
  );
  assert.notEqual(
    pfdBuildFunctionAnalysisRefreshKey([{ ...pfdBase[0], personMonths: 24 }]),
    pfdBuildFunctionAnalysisRefreshKey(pfdBase),
  );
});
