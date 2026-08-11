// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildFunctionAnalysisRefreshKey,
  pfdBuildFunctionAnalysisYearGroupChartData,
  pfdBuildFunctionAnalysisYearGroupDisplaySeries,
  pfdBuildFunctionYearDevelopGroupMatrix,
  pfdCalculateFunctionAnalysisSummary,
  pfdCalculateFunctionDevelopGroupStatistics,
  pfdCalculateFunctionYearStatistics,
  pfdCollectFunctionAnalysisYears,
  pfdFormatFunctionAnalysisDevelopGroupTooltip,
  type PfdFunctionAnalysisItem,
} from '../src/domain/PfdFunctionAnalysisStatistics.ts';

const pfdAssertCloseTo = (actual: number, expected: number) => {
  assert.ok(Math.abs(actual - expected) < 0.000001, `${actual} !== ${expected}`);
};

test('PfdFunctionAnalysisStatistics：刷新 key 覆盖同长度的分析字段变化', () => {
  const pfdItems: PfdFunctionAnalysisItem[] = [{
    targetYear: 2025,
    personMonths: 12,
    outsourceCost: 10000,
    developGroup: '甲组',
  }];
  const pfdBaseKey = pfdBuildFunctionAnalysisRefreshKey(pfdItems);

  for (const pfdChangedItems of [
    [{ ...pfdItems[0], targetYear: 2026 }],
    [{ ...pfdItems[0], personMonths: 24 }],
    [{ ...pfdItems[0], outsourceCost: 20000 }],
    [{ ...pfdItems[0], developGroup: '乙组' }],
  ]) {
    assert.notEqual(pfdBuildFunctionAnalysisRefreshKey(pfdChangedItems), pfdBaseKey);
  }

  const pfdNonStatisticItems = [{
    ...pfdItems[0],
    function: '改名不影响图表',
    adoptedEvaluationId: 99,
    adoptedEvaluator: '评估人甲',
  }];
  assert.equal(pfdBuildFunctionAnalysisRefreshKey(pfdNonStatisticItems), pfdBaseKey);

  const pfdNullKey = pfdBuildFunctionAnalysisRefreshKey([{
    targetYear: null,
    personMonths: null,
    outsourceCost: null,
    developGroup: null,
  }]);
  const pfdUndefinedKey = pfdBuildFunctionAnalysisRefreshKey([{}]);
  const pfdZeroKey = pfdBuildFunctionAnalysisRefreshKey([{
    targetYear: 0,
    personMonths: 0,
    outsourceCost: 0,
    developGroup: '',
  }]);
  assert.equal(pfdUndefinedKey, pfdNullKey);
  assert.notEqual(pfdZeroKey, pfdNullKey);
});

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

test('PfdFunctionAnalysisStatistics：分组柱图保持矩阵顺序和值', () => {
  const pfdSnapshot = structuredClone(PfdMatrixItems);
  const pfdResult = pfdBuildFunctionAnalysisYearGroupChartData(
    PfdMatrixItems,
    'personMonths',
    'group',
    true,
  );

  assert.deepEqual(pfdResult.years, ['2025', '2026']);
  assert.deepEqual(pfdResult.groups, ['乙组', '甲组']);
  assert.deepEqual(pfdResult.data.map(pfdSeries => ({
    name: pfdSeries.name,
    type: pfdSeries.type,
    stack: pfdSeries.stack,
    data: pfdSeries.data,
    show: pfdSeries.label.show,
    position: pfdSeries.label.position,
  })), [
    {
      name: '乙组', type: 'bar', stack: undefined, data: [0, 6],
      show: true, position: 'top',
    },
    {
      name: '甲组', type: 'bar', stack: undefined, data: [12, 12],
      show: true, position: 'top',
    },
  ]);
  assert.deepEqual(PfdMatrixItems, pfdSnapshot);
});

test('PfdFunctionAnalysisStatistics：柱图标签只格式化正数', () => {
  const pfdResult = pfdBuildFunctionAnalysisYearGroupChartData(
    PfdMatrixItems,
    'personYears',
    'group',
    true,
  );
  const pfdFormatter = pfdResult.data[0]?.label.formatter;
  assert.ok(pfdFormatter);
  assert.equal(pfdFormatter({ value: 1.25 }), '1.3');
  assert.equal(pfdFormatter({ value: 0 }), '');
  assert.equal(pfdFormatter({ value: -1 }), '');
  assert.equal(pfdFormatter({ value: '2' }), '');
  assert.equal(pfdFormatter(null), '');
});

test('PfdFunctionAnalysisStatistics：堆叠或隐藏标签保持既有显示规则', () => {
  const pfdStack = pfdBuildFunctionAnalysisYearGroupChartData(
    PfdMatrixItems,
    'personMonths',
    'stack',
    true,
  );
  const pfdHiddenGroup = pfdBuildFunctionAnalysisYearGroupChartData(
    PfdMatrixItems,
    'personMonths',
    'group',
    false,
  );

  assert.equal(pfdStack.data[0]?.stack, 'total');
  assert.equal(pfdStack.data[0]?.label.show, false);
  assert.equal(pfdHiddenGroup.data[0]?.stack, undefined);
  assert.equal(pfdHiddenGroup.data[0]?.label.show, false);
});

test('PfdFunctionAnalysisStatistics：年度柱图展示按固定十色循环并保持输入不变', () => {
  const pfdChartData = {
    years: ['2025'],
    groups: Array.from({ length: 11 }, (_, pfdIndex) => `组${pfdIndex + 1}`),
    data: Array.from({ length: 12 }, (_, pfdIndex) => ({
      name: pfdIndex < 11 ? `组${pfdIndex + 1}` : '未登记组',
      type: 'bar' as const,
      stack: undefined,
      data: [pfdIndex + 1],
      label: {
        show: true,
        position: 'top' as const,
        formatter: () => '',
      },
    })),
  };
  const pfdSnapshot = {
    years: [...pfdChartData.years],
    groups: [...pfdChartData.groups],
    data: pfdChartData.data.map(pfdSeries => ({
      ...pfdSeries,
      data: [...pfdSeries.data],
      label: { ...pfdSeries.label },
    })),
  };
  const pfdResult = pfdBuildFunctionAnalysisYearGroupDisplaySeries(
    pfdChartData,
    'group',
    true,
  );

  assert.deepEqual(pfdResult.map(pfdSeries => pfdSeries.itemStyle.color), [
    '#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399',
    '#9C27B0', '#FF9800', '#00BCD4', '#8BC34A', '#FF5722',
    '#409EFF', '#409EFF',
  ]);
  assert.deepEqual(pfdChartData, pfdSnapshot);
});

test('PfdFunctionAnalysisStatistics：分组展示标签保持正数一位小数语义', () => {
  const pfdChartData = pfdBuildFunctionAnalysisYearGroupChartData(
    PfdMatrixItems,
    'personMonths',
    'group',
    true,
  );
  const pfdResult = pfdBuildFunctionAnalysisYearGroupDisplaySeries(
    pfdChartData,
    'group',
    true,
  );
  const pfdFormatter = pfdResult[0]?.label.show
    ? pfdResult[0].label.formatter
    : undefined;

  assert.ok(pfdFormatter);
  assert.equal(pfdFormatter({ value: 1.25 }), '1.3');
  assert.equal(pfdFormatter({ value: 0 }), '');
  assert.equal(pfdFormatter({ value: -1 }), '');
  assert.equal(pfdFormatter({ value: '2' }), '');
  assert.equal(pfdFormatter(null), '');
});

test('PfdFunctionAnalysisStatistics：堆叠展示仅最后系列显示年度总计', () => {
  const pfdChartData = {
    years: ['2025', '2026'],
    groups: ['甲组', '乙组'],
    data: [
      {
        name: '甲组',
        type: 'bar' as const,
        stack: 'total' as const,
        data: [1, 0],
        label: {
          show: false,
          position: 'top' as const,
          formatter: () => '',
        },
      },
      {
        name: '乙组',
        type: 'bar' as const,
        stack: 'total' as const,
        data: [2.25, 0],
        label: {
          show: false,
          position: 'top' as const,
          formatter: () => '',
        },
      },
    ],
  };
  const pfdResult = pfdBuildFunctionAnalysisYearGroupDisplaySeries(
    pfdChartData,
    'stack',
    true,
  );

  assert.deepEqual(pfdResult[0]?.label, { show: false });
  assert.equal(pfdResult[1]?.label.show, true);
  if (!pfdResult[1]?.label.show) {
    assert.fail('最后系列应显示总计标签');
  }
  assert.equal(pfdResult[1].label.formatter({ dataIndex: 0 }), '3.3');
  assert.equal(pfdResult[1].label.formatter({ dataIndex: 1 }), '');
  assert.equal(pfdResult[1].label.formatter({ dataIndex: 99 }), '');
  assert.equal(pfdResult[1].label.formatter(null), '');
  assert.ok('fontSize' in pfdResult[1].label);
  if (!('fontSize' in pfdResult[1].label)) {
    assert.fail('堆叠总计标签应保留强调样式');
  }
  assert.deepEqual({
    fontSize: pfdResult[1].label.fontSize,
    fontWeight: pfdResult[1].label.fontWeight,
    color: pfdResult[1].label.color,
  }, {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#303133',
  });
});

test('PfdFunctionAnalysisStatistics：关闭标签时分组和堆叠均只返回隐藏标签', () => {
  const pfdChartData = pfdBuildFunctionAnalysisYearGroupChartData(
    PfdMatrixItems,
    'personMonths',
    'group',
    true,
  );

  assert.deepEqual(
    pfdBuildFunctionAnalysisYearGroupDisplaySeries(
      pfdChartData,
      'group',
      false,
    ).map(pfdSeries => pfdSeries.label),
    [{ show: false }, { show: false }],
  );
  assert.deepEqual(
    pfdBuildFunctionAnalysisYearGroupDisplaySeries(
      pfdChartData,
      'stack',
      false,
    ).map(pfdSeries => pfdSeries.label),
    [{ show: false }, { show: false }],
  );
});

const PfdDevelopGroupTooltipStatistics = [{
  developGroup: '甲组',
  personMonths: 12.25,
  personYears: 12.25 / 12,
  functionCount: 3,
  percentage: 100,
}];

test('PfdFunctionAnalysisStatistics：双系列提示按系列名取值并保持文案', () => {
  const pfdParams = [
    { dataIndex: 0, name: '甲组', seriesName: '功能数', value: 3 },
    { dataIndex: 0, name: '甲组', seriesName: '人年', value: 1.25 },
  ];
  const pfdParamsSnapshot = structuredClone(pfdParams);
  const pfdStatisticsSnapshot = structuredClone(
    PfdDevelopGroupTooltipStatistics,
  );

  assert.equal(
    pfdFormatFunctionAnalysisDevelopGroupTooltip(
      pfdParams,
      PfdDevelopGroupTooltipStatistics,
    ),
    '甲组<br/>人年: 1.3<br/>功能数: 3<br/>人月: 12.3',
  );
  assert.deepEqual(pfdParams, pfdParamsSnapshot);
  assert.deepEqual(
    PfdDevelopGroupTooltipStatistics,
    pfdStatisticsSnapshot,
  );
});

test('PfdFunctionAnalysisStatistics：单系列提示沿用数值字符串和空值格式', () => {
  const pfdBaseDatum = {
    dataIndex: 0,
    name: '甲组',
    seriesName: '人年',
  };

  assert.equal(
    pfdFormatFunctionAnalysisDevelopGroupTooltip(
      { ...pfdBaseDatum, value: 1.25 },
      PfdDevelopGroupTooltipStatistics,
    ),
    '甲组<br/>人年: 1.3<br/>人月: 12.3<br/>功能数: 3',
  );
  assert.equal(
    pfdFormatFunctionAnalysisDevelopGroupTooltip(
      { ...pfdBaseDatum, value: '文本' },
      PfdDevelopGroupTooltipStatistics,
    ),
    '甲组<br/>人年: 文本<br/>人月: 12.3<br/>功能数: 3',
  );
  assert.equal(
    pfdFormatFunctionAnalysisDevelopGroupTooltip(
      { ...pfdBaseDatum, value: null },
      PfdDevelopGroupTooltipStatistics,
    ),
    '甲组<br/>人年: 0<br/>人月: 12.3<br/>功能数: 3',
  );
});

test('PfdFunctionAnalysisStatistics：提示缺少索引或统计项时为空', () => {
  assert.equal(
    pfdFormatFunctionAnalysisDevelopGroupTooltip(
      [],
      PfdDevelopGroupTooltipStatistics,
    ),
    '',
  );
  assert.equal(
    pfdFormatFunctionAnalysisDevelopGroupTooltip(
      { name: '无索引', value: 1 },
      PfdDevelopGroupTooltipStatistics,
    ),
    '',
  );
  assert.equal(
    pfdFormatFunctionAnalysisDevelopGroupTooltip(
      { dataIndex: 99, value: 1 },
      PfdDevelopGroupTooltipStatistics,
    ),
    '',
  );
});
