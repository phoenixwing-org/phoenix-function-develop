// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdPanoramaGroupBy = 'clientGroup' | 'targetYear' | 'competitor' | 'tag' | 'developGroup' | 'personMonths';
export type PfdPanoramaDropItem = { readonly clientGroup?: unknown; readonly targetYear?: unknown; readonly competitor?: unknown; readonly tag?: unknown; readonly developGroup?: unknown; readonly personMonths?: number | string | null };
export type PfdPanoramaDropPatch = { clientGroup?: string; targetYear?: number; competitor?: string; tag?: string; developGroup?: string; personMonths?: number };

export function pfdConvertPanoramaPersonMonthsToCategory(value: number | string | null | undefined): string {
  if (value == null) return '';
  const numberValue = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(numberValue) || numberValue <= 0) return '';
  return numberValue <= 12 ? `${Math.ceil(numberValue)}人月` : '多于12人月';
}
export function pfdConvertPanoramaPersonMonthsTarget(value: unknown): number | undefined {
  if (typeof value === 'number') return value;
  const text = String(value);
  if (text === '多于12人月') return 13;
  const match = text.match(/^(\d+)人月$/);
  return match?.[1] ? parseInt(match[1]) : undefined;
}
export function pfdGetPanoramaGroupValue(item: PfdPanoramaDropItem, groupBy: PfdPanoramaGroupBy): unknown {
  if (groupBy === 'targetYear') return item.targetYear || '';
  if (groupBy === 'clientGroup') return item.clientGroup || '';
  if (groupBy === 'competitor') return item.competitor || '';
  if (groupBy === 'tag') return item.tag || '';
  if (groupBy === 'developGroup') return item.developGroup || '';
  return pfdConvertPanoramaPersonMonthsToCategory(item.personMonths);
}
function pfdApplyPanoramaDropTarget(patch: PfdPanoramaDropPatch, groupBy: PfdPanoramaGroupBy, value: unknown): void {
  if (groupBy === 'targetYear') patch.targetYear = value as number;
  else if (groupBy === 'clientGroup') patch.clientGroup = String(value);
  else if (groupBy === 'competitor') patch.competitor = String(value);
  else if (groupBy === 'tag') patch.tag = String(value);
  else if (groupBy === 'developGroup') patch.developGroup = String(value);
  else { const personMonths = pfdConvertPanoramaPersonMonthsTarget(value); if (personMonths !== undefined) patch.personMonths = personMonths; }
}
export function pfdPlanPanoramaDrop(item: PfdPanoramaDropItem, rowGroupBy: PfdPanoramaGroupBy, colGroupBy: PfdPanoramaGroupBy, targetRow: unknown, targetCol: unknown): PfdPanoramaDropPatch | null {
  if (pfdGetPanoramaGroupValue(item, rowGroupBy) === targetRow && pfdGetPanoramaGroupValue(item, colGroupBy) === targetCol) return null;
  const patch: PfdPanoramaDropPatch = {};
  pfdApplyPanoramaDropTarget(patch, rowGroupBy, targetRow);
  pfdApplyPanoramaDropTarget(patch, colGroupBy, targetCol);
  return patch;
}
