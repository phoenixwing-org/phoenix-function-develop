// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { pfdConvertPanoramaPersonMonthsToCategory, pfdGetPanoramaGroupValue, type PfdPanoramaDropItem, type PfdPanoramaGroupBy } from './PfdPanoramaDropPlanning';

export interface PfdPanoramaGridItem extends PfdPanoramaDropItem { readonly clientGroup?: string; readonly targetYear?: number; readonly competitor?: string; readonly tag?: string; readonly developGroup?: string; readonly outsourceCost?: number | null }
export interface PfdPanoramaYearRule { readonly year: number | 'before' | 'after' }
export interface PfdPanoramaGridOptions { readonly isYearVisible: (year: number) => boolean; readonly showOnlyOutsource: boolean; readonly showAllPersonMonths: boolean }
export function pfdGetPanoramaYearKey(year: number | 'before' | 'after'): string { return year === 'before' || year === 'after' ? year : String(year); }
export function pfdIsPanoramaYearVisible(year: number, rules: readonly PfdPanoramaYearRule[], getVisibleYears: () => Readonly<Record<string, boolean | undefined>>): boolean {
  const rule = rules.find(candidate => (candidate.year === 'before' && year <= 2024) || (candidate.year === 'after' && year >= 2030) || (typeof candidate.year === 'number' && candidate.year === year));
  return !rule || getVisibleYears()[pfdGetPanoramaYearKey(rule.year)] !== false;
}
export function pfdHasPanoramaOutsourceCost(item: PfdPanoramaGridItem): boolean { return (item.outsourceCost ?? 0) > 0; }
function pfdPassesPanoramaGridFilter(item: PfdPanoramaGridItem, options: PfdPanoramaGridOptions): boolean { return (!item.targetYear || options.isYearVisible(item.targetYear)) && (!options.showOnlyOutsource || pfdHasPanoramaOutsourceCost(item)); }
export function pfdBuildPanoramaGroupValues<PfdItem extends PfdPanoramaGridItem>(getItems: () => readonly PfdItem[], groupBy: PfdPanoramaGroupBy, options: PfdPanoramaGridOptions): Array<string | number> {
  if (groupBy === 'targetYear') return [...new Set(getItems().filter(item => item.targetYear && pfdPassesPanoramaGridFilter(item, options)).map(item => item.targetYear).filter(Boolean))].sort((left, right) => Number(left) - Number(right)) as number[];
  if (groupBy === 'personMonths') {
    if (options.showAllPersonMonths) return [...Array.from({ length: 12 }, (_, index) => `${index + 1}人月`), '多于12人月'];
    const categories = new Set<string>(); getItems().filter(item => pfdPassesPanoramaGridFilter(item, options)).forEach(item => { const category = pfdConvertPanoramaPersonMonthsToCategory(item.personMonths); if (category) categories.add(category); });
    return [...categories].sort((left, right) => left === '多于12人月' ? 1 : right === '多于12人月' ? -1 : parseInt(left) - parseInt(right));
  }
  if (!['clientGroup', 'competitor', 'tag', 'developGroup'].includes(groupBy)) return [];
  return [...new Set(getItems().filter(item => pfdPassesPanoramaGridFilter(item, options)).map(item => pfdGetPanoramaGroupValue(item, groupBy)).filter(Boolean) as Array<string | number>)].sort();
}
export function pfdBuildPanoramaCellDataMap<PfdItem extends PfdPanoramaGridItem>(items: readonly PfdItem[], rowGroupBy: PfdPanoramaGroupBy, colGroupBy: PfdPanoramaGroupBy, options: PfdPanoramaGridOptions): Map<string, PfdItem[]> {
  const map = new Map<string, PfdItem[]>(); items.forEach(item => { if (!pfdPassesPanoramaGridFilter(item, options)) return; const key = `${pfdGetPanoramaGroupValue(item, rowGroupBy)}-${pfdGetPanoramaGroupValue(item, colGroupBy)}`; if (!map.has(key)) map.set(key, []); map.get(key)?.push(item); }); return map;
}
export function pfdGetPanoramaCellData<PfdItem>(map: ReadonlyMap<string, PfdItem[]>, row: unknown, col: unknown): PfdItem[] { return map.get(`${row}-${col}`) || []; }
export function pfdFormatPanoramaAxisValue(value: string | number, groupBy: PfdPanoramaGroupBy): string { return groupBy === 'targetYear' ? `${value}年` : String(value); }
export function pfdGetPanoramaGroupLabel(groupBy: PfdPanoramaGroupBy): string { return { clientGroup: '自定义分组', targetYear: '目标年份', competitor: '对标软件', tag: '标签', developGroup: '开发分组', personMonths: '人月' }[groupBy]; }
