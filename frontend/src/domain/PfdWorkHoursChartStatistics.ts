// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import {
  pfdAggregateWorkHoursByMonth,
  pfdCalculateWorkHoursRadarMaximum,
  pfdGetUserMonthlyHours,
  pfdSelectWorkHoursMonthsByRange,
  type PfdWorkHoursRecord,
} from './PfdWorkHoursAnalysis.ts';

export type PfdWorkHoursMainChartType =
  | 'line'
  | 'bar'
  | 'scatter'
  | 'pie'
  | 'radar';

export type PfdWorkHoursChartTimeRange = {
  start: number;
  end: number;
};

export type PfdWorkHoursUserDirection = 'previous' | 'next';

/**
 * Resolves the adjacent detail user while preserving the existing wrap and
 * missing-selection behavior.
 */
export function pfdResolveWorkHoursAdjacentUser(
  users: readonly string[],
  selectedUser: string,
  direction: PfdWorkHoursUserDirection,
): string | undefined {
  if (users.length === 0) return undefined;

  const pfdCurrentIndex = users.indexOf(selectedUser);
  if (pfdCurrentIndex === -1) return users[0];

  const pfdAdjacentIndex = direction === 'previous'
    ? (pfdCurrentIndex === 0 ? users.length - 1 : pfdCurrentIndex - 1)
    : (pfdCurrentIndex === users.length - 1 ? 0 : pfdCurrentIndex + 1);

  return users[pfdAdjacentIndex];
}

/**
 * Normalizes the slider payload without changing the existing pass-through
 * semantics for tuple values.
 */
export function pfdResolveWorkHoursChartTimeRange(
  value: number | [number, number],
): PfdWorkHoursChartTimeRange {
  const pfdRange: [number, number] = Array.isArray(value)
    ? value
    : [0, 100];

  return {
    start: pfdRange[0],
    end: pfdRange[1],
  };
}

export type PfdWorkHoursDetailRadarStatistics = {
  filteredMonths: readonly string[];
  filteredUserHoursData: number[];
  indicator: Array<{
    name: string;
    max: number;
    min: 0;
  }>;
};

/**
 * Derives the time-windowed values and stable scale for a detail radar chart.
 * Its maximum intentionally uses the full user series so slider changes do not
 * alter the radar scale.
 */
export function pfdBuildWorkHoursDetailRadarStatistics(
  months: readonly string[],
  userHoursData: readonly number[],
  timeRange: PfdWorkHoursChartTimeRange,
): PfdWorkHoursDetailRadarStatistics {
  const filteredMonths = pfdSelectWorkHoursMonthsByRange(
    months,
    timeRange.start,
    timeRange.end,
  );
  const filteredUserHoursData = filteredMonths.map(month => {
    const monthIndex = months.indexOf(month);
    return monthIndex >= 0 ? (userHoursData[monthIndex] ?? 0) : 0;
  });
  const allUserHoursData = months.map(month => {
    const monthIndex = months.indexOf(month);
    return monthIndex >= 0 ? (userHoursData[monthIndex] ?? 0) : 0;
  });
  const maxValue = pfdCalculateWorkHoursRadarMaximum(allUserHoursData);

  return {
    filteredMonths,
    filteredUserHoursData,
    indicator: filteredMonths.map(month => ({
      name: month,
      max: maxValue,
      min: 0,
    })),
  };
}

const PfdWorkHoursSymbolTypes: readonly string[] = [
  'circle',
  'rect',
  'roundRect',
  'triangle',
  'diamond',
  'pin',
  'arrow',
  'path://M0,0 L10,0 L5,10 Z',
  'path://M5,0 L10,5 L5,10 L0,5 Z',
  'path://M5,0 L10,3 L8,8 L2,8 L0,3 Z',
  'path://M0,5 L5,0 L10,5 L5,10 Z',
  'path://M5,0 L10,10 L0,10 Z',
  'path://M0,0 L10,0 L10,10 L0,10 Z',
  'path://M5,0 L10,5 L5,10 L0,5 Z',
  'path://M0,5 L5,0 L10,5 L5,10 Z',
  'path://M2,0 L8,0 L10,5 L8,10 L2,10 L0,5 Z',
  'path://M5,0 L10,2 L8,8 L2,8 L0,2 Z',
  'path://M0,0 L10,0 L10,5 L5,10 L0,5 Z',
  'path://M5,0 L10,5 L5,10 L0,5 L5,0 Z',
  'path://M0,5 L5,0 L10,5 L5,10 L0,5 Z',
];

/**
 * Builds the data-derived series for the main work-hours chart.
 * The caller deliberately keeps ECharts option construction and lifecycle work.
 */
export function pfdBuildWorkHoursMonthlyChartStatistics(
  records: readonly PfdWorkHoursRecord[],
  chartType: PfdWorkHoursMainChartType,
  timeRange: PfdWorkHoursChartTimeRange,
) {
  const {
    stats,
    months: monthList,
    users: userList,
  } = pfdAggregateWorkHoursByMonth(records);

  // A one-month line chart continues to render as a bar series.
  const effectiveChartType = monthList.length === 1 && chartType === 'line'
    ? 'bar'
    : chartType;

  if (effectiveChartType === 'pie') {
    const filteredMonths = pfdSelectWorkHoursMonthsByRange(
      monthList,
      timeRange.start,
      timeRange.end,
    );
    const userTotalHours = new Map<string, number>();
    userList.forEach(userName => {
      const total = filteredMonths.reduce((sum, month) => {
        const userMap = stats.get(month);
        return sum + (userMap?.get(userName) || 0);
      }, 0);
      userTotalHours.set(userName, total);
    });

    const pieData = Array.from(userTotalHours.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((left, right) => right.value - left.value);

    return {
      months: monthList,
      users: userList,
      series: [{
        name: '工时分布',
        type: 'pie' as const,
        data: pieData,
        radius: ['40%', '70%'],
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)',
          },
        },
      }],
      pieData,
      stats,
    };
  }

  if (effectiveChartType === 'radar') {
    const maxValue = pfdCalculateWorkHoursRadarMaximum(
      userList.flatMap(userName =>
        pfdGetUserMonthlyHours(stats, monthList, userName)),
    );
    const indicator = monthList.map(month => ({
      name: month,
      max: maxValue,
      min: 0,
    }));

    return {
      months: monthList,
      users: userList,
      series: userList.map(userName => ({
        name: userName,
        type: 'radar' as const,
        data: [{
          value: pfdGetUserMonthlyHours(stats, monthList, userName),
          name: userName,
        }],
      })),
      indicator,
      stats,
    };
  }

  const series = userList.map((userName, index) => ({
    name: userName,
    type: effectiveChartType,
    data: pfdGetUserMonthlyHours(stats, monthList, userName),
    smooth: effectiveChartType === 'line',
    symbol: effectiveChartType === 'scatter' || effectiveChartType === 'line'
      ? PfdWorkHoursSymbolTypes[index % PfdWorkHoursSymbolTypes.length]
      : undefined,
    symbolSize: effectiveChartType === 'scatter'
      ? 8
      : (effectiveChartType === 'line' ? 6 : undefined),
    barWidth: effectiveChartType === 'bar' ? undefined : undefined,
    barMinWidth: effectiveChartType === 'bar' ? 5 : undefined,
    barMaxWidth: effectiveChartType === 'bar' ? undefined : undefined,
  }));

  return {
    months: monthList,
    users: userList,
    series,
    stats,
  };
}
