// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import {
  pfdConvertPanoramaPersonMonthsToCategory,
  pfdGetPanoramaGroupValue,
  type PfdPanoramaDropItem,
  type PfdPanoramaGroupBy,
} from './PfdPanoramaDropPlanning.ts';

export interface PfdPanoramaGridItem extends PfdPanoramaDropItem {
  readonly clientGroup?: string;
  readonly targetYear?: number;
  readonly competitor?: string;
  readonly tag?: string;
  readonly developGroup?: string;
  readonly outsourceCost?: number | null;
}

export interface PfdPanoramaYearRule {
  readonly year: number | 'before' | 'after';
}

export interface PfdPanoramaGridOptions {
  readonly isYearVisible: (pfdYear: number) => boolean;
  readonly showOnlyOutsource: boolean;
  readonly showAllPersonMonths: boolean;
}

export function pfdGetPanoramaYearKey(
  pfdYear: number | 'before' | 'after',
): string {
  if (pfdYear === 'before') return 'before';
  if (pfdYear === 'after') return 'after';
  return String(pfdYear);
}

export function pfdIsPanoramaYearVisible(
  pfdYear: number,
  pfdYearRules: readonly PfdPanoramaYearRule[],
  pfdGetVisibleYears: () => Readonly<Record<string, boolean | undefined>>,
): boolean {
  const pfdRule = pfdYearRules.find(pfdCandidate => {
    if (pfdCandidate.year === 'before' && pfdYear <= 2024) return true;
    if (pfdCandidate.year === 'after' && pfdYear >= 2030) return true;
    if (typeof pfdCandidate.year === 'number' && pfdCandidate.year === pfdYear) return true;
    return false;
  });

  if (!pfdRule) return true;

  const pfdKey = pfdGetPanoramaYearKey(pfdRule.year);
  const pfdVisibleYears = pfdGetVisibleYears();
  return pfdVisibleYears[pfdKey] !== false;
}

export function pfdHasPanoramaOutsourceCost(
  pfdItem: PfdPanoramaGridItem,
): boolean {
  return (pfdItem.outsourceCost ?? 0) > 0;
}

function pfdPassesPanoramaGridFilter(
  pfdItem: PfdPanoramaGridItem,
  pfdOptions: PfdPanoramaGridOptions,
): boolean {
  if (
    pfdItem.targetYear
    && !pfdOptions.isYearVisible(pfdItem.targetYear)
  ) {
    return false;
  }
  if (pfdOptions.showOnlyOutsource && !pfdHasPanoramaOutsourceCost(pfdItem)) {
    return false;
  }
  return true;
}

export function pfdBuildPanoramaGroupValues<
  PfdItem extends PfdPanoramaGridItem,
>(
  pfdGetItems: () => readonly PfdItem[],
  pfdGroupBy: PfdPanoramaGroupBy,
  pfdOptions: PfdPanoramaGridOptions,
): Array<string | number> {
  if (pfdGroupBy === 'targetYear') {
    const pfdItems = pfdGetItems();
    const pfdYears = [...new Set(pfdItems
      .filter(pfdItem => pfdItem.targetYear && pfdPassesPanoramaGridFilter(pfdItem, pfdOptions))
      .map(pfdItem => pfdItem.targetYear)
      .filter(Boolean))] as number[];
    return pfdYears.sort((pfdLeft, pfdRight) => (pfdLeft || 0) - (pfdRight || 0));
  }

  if (pfdGroupBy === 'personMonths') {
    if (pfdOptions.showAllPersonMonths) {
      const pfdAllCategories: string[] = [];
      for (let pfdMonth = 1; pfdMonth <= 12; pfdMonth++) {
        pfdAllCategories.push(`${pfdMonth}人月`);
      }
      pfdAllCategories.push('多于12人月');
      return pfdAllCategories;
    }

    const pfdItems = pfdGetItems();
    const pfdPersonMonthCategories = new Set<string>();
    pfdItems
      .filter(pfdItem => pfdPassesPanoramaGridFilter(pfdItem, pfdOptions))
      .forEach(pfdItem => {
        const pfdCategory = pfdConvertPanoramaPersonMonthsToCategory(pfdItem.personMonths);
        if (pfdCategory) pfdPersonMonthCategories.add(pfdCategory);
      });
    return Array.from(pfdPersonMonthCategories).sort((pfdLeft, pfdRight) => {
      if (pfdLeft === '多于12人月') return 1;
      if (pfdRight === '多于12人月') return -1;
      return parseInt(pfdLeft) - parseInt(pfdRight);
    });
  }

  if (
    pfdGroupBy !== 'clientGroup'
    && pfdGroupBy !== 'competitor'
    && pfdGroupBy !== 'tag'
    && pfdGroupBy !== 'developGroup'
  ) {
    return [];
  }

  const pfdItems = pfdGetItems();
  const pfdValues = pfdItems
    .filter(pfdItem => pfdPassesPanoramaGridFilter(pfdItem, pfdOptions))
    .map(pfdItem => pfdGetPanoramaGroupValue(pfdItem, pfdGroupBy))
    .filter(Boolean) as Array<string | number>;
  return [...new Set(pfdValues)].sort();
}

export function pfdBuildPanoramaCellDataMap<
  PfdItem extends PfdPanoramaGridItem,
>(
  pfdItems: readonly PfdItem[],
  pfdRowGroupBy: PfdPanoramaGroupBy,
  pfdColGroupBy: PfdPanoramaGroupBy,
  pfdOptions: PfdPanoramaGridOptions,
): Map<string, PfdItem[]> {
  const pfdMap = new Map<string, PfdItem[]>();
  pfdItems.forEach(pfdItem => {
    if (!pfdPassesPanoramaGridFilter(pfdItem, pfdOptions)) return;

    const pfdRowValue = pfdGetPanoramaGroupValue(pfdItem, pfdRowGroupBy);
    const pfdColValue = pfdGetPanoramaGroupValue(pfdItem, pfdColGroupBy);
    const pfdKey = `${pfdRowValue}-${pfdColValue}`;
    if (!pfdMap.has(pfdKey)) pfdMap.set(pfdKey, []);
    pfdMap.get(pfdKey)!.push(pfdItem);
  });
  return pfdMap;
}

export function pfdGetPanoramaCellData<PfdItem>(
  pfdCellDataMap: ReadonlyMap<string, PfdItem[]>,
  pfdRow: unknown,
  pfdCol: unknown,
): PfdItem[] {
  const pfdKey = `${pfdRow}-${pfdCol}`;
  return pfdCellDataMap.get(pfdKey) || [];
}

export function pfdFormatPanoramaAxisValue(
  pfdValue: string | number,
  pfdGroupBy: PfdPanoramaGroupBy,
): string {
  if (pfdGroupBy === 'targetYear') return `${pfdValue}年`;
  return String(pfdValue);
}

export function pfdGetPanoramaGroupLabel(
  pfdGroupBy: PfdPanoramaGroupBy,
): string {
  const pfdLabelMap: Record<PfdPanoramaGroupBy, string> = {
    clientGroup: '自定义分组',
    targetYear: '目标年份',
    competitor: '对标软件',
    tag: '标签',
    developGroup: '开发分组',
    personMonths: '人月',
  };
  return pfdLabelMap[pfdGroupBy] || String(pfdGroupBy);
}
