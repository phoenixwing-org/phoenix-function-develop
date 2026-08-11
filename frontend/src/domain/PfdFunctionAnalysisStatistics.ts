// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdFunctionAnalysisItem = {
  targetYear?: number | null;
  personMonths?: number | null;
  outsourceCost?: number | null;
  developGroup?: string | null;
  deletedAt?: string | null;
};

export type PfdFunctionYearStatistic = {
  year: number;
  personMonths: number;
  personYears: number;
  functionCount: number;
  outsourceCost: number;
  outsourceCostWan: number;
  percentage: number;
  costPercentage: number;
};

export type PfdFunctionAnalysisSummary = {
  totalPersonMonths: number;
  functionCountWithData: number;
  yearCount: number;
  averagePerYear: number;
};

export type PfdFunctionDevelopGroupStatistic = {
  developGroup: string;
  personMonths: number;
  personYears: number;
  functionCount: number;
  percentage: number;
};

export type PfdFunctionAnalysisMatrixUnit = 'personMonths' | 'personYears';

export type PfdFunctionYearDevelopGroupMatrix = {
  years: string[];
  groups: string[];
  valuesByGroup: Array<{
    group: string;
    values: number[];
  }>;
};

export type PfdFunctionAnalysisChartMode = 'stack' | 'group';

export type PfdFunctionAnalysisValueLabelParams = {
  dataIndex?: number | null;
  value?: unknown;
} | null | undefined;

export type PfdFunctionAnalysisYearGroupChartData = {
  years: string[];
  groups: string[];
  data: Array<{
    name: string;
    type: 'bar';
    stack: 'total' | undefined;
    data: number[];
    label: {
      show: boolean;
      position: 'top';
      formatter: (params: PfdFunctionAnalysisValueLabelParams) => string;
    };
  }>;
};

export type PfdFunctionAnalysisYearGroupDisplaySeries = {
  name: string;
  type: 'bar';
  stack: 'total' | undefined;
  data: number[];
  itemStyle: {
    color: string;
  };
  label:
    | {
      show: true;
      position: 'top';
      formatter: (params: PfdFunctionAnalysisValueLabelParams) => string;
      fontSize: 12;
      fontWeight: 'bold';
      color: '#303133';
    }
    | {
      show: true;
      position: 'top';
      formatter: (params: PfdFunctionAnalysisValueLabelParams) => string;
    }
    | {
      show: false;
    };
};

export interface PfdFunctionAnalysisDevelopGroupTooltipDatum {
  dataIndex?: number | null;
  name?: unknown;
  seriesName?: unknown;
  value?: unknown;
}

export type PfdFunctionAnalysisDevelopGroupTooltipParams =
  | PfdFunctionAnalysisDevelopGroupTooltipDatum
  | PfdFunctionAnalysisDevelopGroupTooltipDatum[]
  | null
  | undefined;

const pfdHasPositiveFunctionMetric = (
  value: number | null | undefined,
): value is number => value != null && value > 0;

/**
 * Builds the reactive dependency key for analysis charts.
 * Only metrics consumed by the analysis charts participate in the key.
 */
export function pfdBuildFunctionAnalysisRefreshKey(
  items: readonly PfdFunctionAnalysisItem[],
): string {
  return JSON.stringify(items.map((item) => [
    item.targetYear,
    item.personMonths,
    item.outsourceCost,
    item.developGroup,
  ]));
}

export function pfdCalculateFunctionYearStatistics(
  items: readonly PfdFunctionAnalysisItem[],
): PfdFunctionYearStatistic[] {
  const yearMap = new Map<number, {
    personMonths: number;
    functionCount: number;
    outsourceCost: number;
  }>();

  for (const item of items) {
    if (!item.targetYear) continue;

    const current = yearMap.get(item.targetYear) ?? {
      personMonths: 0,
      functionCount: 0,
      outsourceCost: 0,
    };
    const personMonths = item.personMonths;
    const outsourceCost = item.outsourceCost;
    const hasPersonMonths = pfdHasPositiveFunctionMetric(personMonths);
    const hasOutsourceCost = pfdHasPositiveFunctionMetric(outsourceCost);

    if (hasPersonMonths) current.personMonths += personMonths;
    if (hasOutsourceCost) current.outsourceCost += outsourceCost;
    if (hasPersonMonths || hasOutsourceCost) current.functionCount += 1;
    yearMap.set(item.targetYear, current);
  }

  const totals = Array.from(yearMap.values()).reduce(
    (result, item) => ({
      personMonths: result.personMonths + item.personMonths,
      outsourceCost: result.outsourceCost + item.outsourceCost,
    }),
    { personMonths: 0, outsourceCost: 0 },
  );

  return Array.from(yearMap.entries())
    .map(([year, data]) => ({
      year,
      personMonths: data.personMonths,
      personYears: data.personMonths / 12,
      functionCount: data.functionCount,
      outsourceCost: data.outsourceCost,
      outsourceCostWan: data.outsourceCost / 10000,
      percentage: totals.personMonths > 0
        ? (data.personMonths / totals.personMonths) * 100
        : 0,
      costPercentage: totals.outsourceCost > 0
        ? (data.outsourceCost / totals.outsourceCost) * 100
        : 0,
    }))
    .sort((left, right) => left.year - right.year);
}

export function pfdCalculateFunctionAnalysisSummary(
  items: readonly PfdFunctionAnalysisItem[],
  yearStatistics: readonly PfdFunctionYearStatistic[],
): PfdFunctionAnalysisSummary {
  const totalPersonMonths = yearStatistics.reduce(
    (sum, item) => sum + item.personMonths,
    0,
  );
  const functionCountWithData = items.filter(item =>
    pfdHasPositiveFunctionMetric(item.personMonths)
  ).length;
  const yearCount = yearStatistics.length;

  return {
    totalPersonMonths,
    functionCountWithData,
    yearCount,
    averagePerYear: yearCount > 0 ? totalPersonMonths / yearCount : 0,
  };
}

export function pfdCollectFunctionAnalysisYears(
  items: readonly PfdFunctionAnalysisItem[],
): number[] {
  const years = new Set<number>();
  for (const item of items) {
    if (item.targetYear) years.add(item.targetYear);
  }
  return Array.from(years).sort((left, right) => left - right);
}

export function pfdCalculateFunctionDevelopGroupStatistics(
  items: readonly PfdFunctionAnalysisItem[],
  selectedYear: string,
): PfdFunctionDevelopGroupStatistic[] {
  const developGroupMap = new Map<string, {
    personMonths: number;
    functionCount: number;
  }>();

  for (const item of items) {
    if (!item.developGroup || !pfdHasPositiveFunctionMetric(item.personMonths)) {
      continue;
    }
    if (selectedYear !== 'all' && item.targetYear !== Number(selectedYear)) {
      continue;
    }
    if (selectedYear === 'all' && !item.targetYear) continue;

    const current = developGroupMap.get(item.developGroup) ?? {
      personMonths: 0,
      functionCount: 0,
    };
    current.personMonths += item.personMonths;
    current.functionCount += 1;
    developGroupMap.set(item.developGroup, current);
  }

  const totalPersonMonths = Array.from(developGroupMap.values()).reduce(
    (sum, item) => sum + item.personMonths,
    0,
  );

  return Array.from(developGroupMap.entries())
    .map(([developGroup, data]) => ({
      developGroup,
      personMonths: data.personMonths,
      personYears: data.personMonths / 12,
      functionCount: data.functionCount,
      percentage: totalPersonMonths > 0
        ? (data.personMonths / totalPersonMonths) * 100
        : 0,
    }))
    .sort((left, right) => right.personYears - left.personYears);
}

export function pfdBuildFunctionYearDevelopGroupMatrix(
  items: readonly PfdFunctionAnalysisItem[],
  unit: PfdFunctionAnalysisMatrixUnit,
): PfdFunctionYearDevelopGroupMatrix {
  const yearGroupMap = new Map<string, Map<string, number>>();
  const developGroups = new Set<string>();

  for (const item of items) {
    if (
      !item.targetYear
      || !item.developGroup
      || !pfdHasPositiveFunctionMetric(item.personMonths)
    ) {
      continue;
    }

    const year = item.targetYear.toString();
    const value = unit === 'personMonths'
      ? item.personMonths
      : item.personMonths / 12;
    const groupMap = yearGroupMap.get(year) ?? new Map<string, number>();
    groupMap.set(item.developGroup, (groupMap.get(item.developGroup) || 0) + value);
    yearGroupMap.set(year, groupMap);
    developGroups.add(item.developGroup);
  }

  const years = Array.from(yearGroupMap.keys()).sort(
    (left, right) => Number.parseInt(left, 10) - Number.parseInt(right, 10),
  );
  const groups = Array.from(developGroups).sort();

  return {
    years,
    groups,
    valuesByGroup: groups.map(group => ({
      group,
      values: years.map(year => yearGroupMap.get(year)?.get(group) || 0),
    })),
  };
}

/**
 * Converts the year/development-group matrix into plain bar-series data.
 * ECharts lifecycle and final option decoration remain with the view.
 */
export function pfdBuildFunctionAnalysisYearGroupChartData(
  items: readonly PfdFunctionAnalysisItem[],
  unit: PfdFunctionAnalysisMatrixUnit,
  mode: PfdFunctionAnalysisChartMode,
  showLabel: boolean,
): PfdFunctionAnalysisYearGroupChartData {
  const pfdMatrix = pfdBuildFunctionYearDevelopGroupMatrix(items, unit);

  return {
    years: pfdMatrix.years,
    groups: pfdMatrix.groups,
    data: pfdMatrix.valuesByGroup.map(({ group, values }) => ({
      name: group,
      type: 'bar',
      stack: mode === 'stack' ? 'total' : undefined,
      data: values,
      label: {
        show: showLabel && mode !== 'stack',
        position: 'top',
        formatter: (params: PfdFunctionAnalysisValueLabelParams) => {
          if (
            params?.value != null
            && typeof params.value === 'number'
            && params.value > 0
          ) {
            return params.value.toFixed(1);
          }
          return '';
        },
      },
    })),
  };
}

/**
 * Adds the final presentation details used by the year/development-group bars.
 * ECharts initialization, updates and event handling remain with the view.
 */
export function pfdBuildFunctionAnalysisYearGroupDisplaySeries(
  chartData: PfdFunctionAnalysisYearGroupChartData,
  mode: PfdFunctionAnalysisChartMode,
  showLabel: boolean,
): PfdFunctionAnalysisYearGroupDisplaySeries[] {
  const pfdColors = [
    '#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399',
    '#9C27B0', '#FF9800', '#00BCD4', '#8BC34A', '#FF5722',
  ];
  const pfdGroupColors = new Map<string, string>();
  chartData.groups.forEach((group, index) => {
    const pfdColor = pfdColors[index % pfdColors.length];
    if (pfdColor) {
      pfdGroupColors.set(group, pfdColor);
    }
  });

  const pfdYearTotals = chartData.years.map((year) => {
    const pfdYearIndex = chartData.years.indexOf(year);
    return chartData.data.reduce((sum, series) => {
      const pfdValue = series.data[pfdYearIndex] || 0;
      return sum + pfdValue;
    }, 0);
  });

  return chartData.data.map((series, index) => {
    const pfdColor = pfdGroupColors.get(series.name);
    const pfdIsLastSeries = index === chartData.data.length - 1;

    return {
      ...series,
      itemStyle: {
        color: pfdColor || '#409EFF',
      },
      label: mode === 'stack' && showLabel && pfdIsLastSeries
        ? {
          show: true,
          position: 'top',
          formatter: (params: PfdFunctionAnalysisValueLabelParams) => {
            if (params?.dataIndex != null) {
              const pfdTotal = pfdYearTotals[params.dataIndex];
              if (pfdTotal != null && pfdTotal > 0) {
                return pfdTotal.toFixed(1);
              }
            }
            return '';
          },
          fontSize: 12,
          fontWeight: 'bold',
          color: '#303133',
        }
        : mode === 'group' && showLabel
          ? {
            show: true,
            position: 'top',
            formatter: (params: PfdFunctionAnalysisValueLabelParams) => {
              if (
                params?.value != null
                && typeof params.value === 'number'
                && params.value > 0
              ) {
                return params.value.toFixed(1);
              }
              return '';
            },
          }
          : { show: false },
    };
  });
}

/**
 * Formats the development-group chart tooltip without depending on ECharts.
 */
export function pfdFormatFunctionAnalysisDevelopGroupTooltip(
  params: PfdFunctionAnalysisDevelopGroupTooltipParams,
  statistics: readonly PfdFunctionDevelopGroupStatistic[],
): string {
  if (Array.isArray(params)) {
    const pfdFirstDatum = params[0];
    if (!pfdFirstDatum || pfdFirstDatum.dataIndex == null) return '';

    const pfdPersonYearData = params.find(
      datum => datum.seriesName === '人年',
    );
    const pfdFunctionCountData = params.find(
      datum => datum.seriesName === '功能数',
    );
    const pfdItem = statistics[pfdFirstDatum.dataIndex];
    if (!pfdItem) return '';

    let pfdResult = `${pfdFirstDatum.name || ''}<br/>`;
    if (pfdPersonYearData && pfdPersonYearData.value != null) {
      const pfdValue = pfdPersonYearData.value as {
        toFixed: (fractionDigits: number) => string;
      };
      pfdResult += `人年: ${pfdValue.toFixed(1)}<br/>`;
    }
    if (pfdFunctionCountData && pfdFunctionCountData.value != null) {
      pfdResult += `功能数: ${pfdFunctionCountData.value}<br/>`;
    }
    pfdResult += `人月: ${pfdItem.personMonths.toFixed(1)}`;
    return pfdResult;
  }

  const pfdDatum = params;
  if (!pfdDatum || pfdDatum.dataIndex == null) return '';

  const pfdItem = statistics[pfdDatum.dataIndex];
  if (!pfdItem) return '';

  const pfdValue = pfdDatum.value as {
    toFixed?: (fractionDigits: number) => string;
  };
  const pfdValueString = pfdDatum.value != null
    ? (pfdValue.toFixed ? pfdValue.toFixed(1) : String(pfdDatum.value))
    : '0';

  return `${pfdDatum.name || ''}<br/>${pfdDatum.seriesName || ''}: ${pfdValueString}<br/>人月: ${pfdItem.personMonths.toFixed(1)}<br/>功能数: ${pfdItem.functionCount}`;
}
