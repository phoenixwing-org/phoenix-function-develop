// SPDX-FileCopyrightText: 2026 The Phoenix Contributors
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

const pfdHasPositiveFunctionMetric = (
  value: number | null | undefined,
): value is number => value != null && value > 0;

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
