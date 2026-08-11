// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdPanoramaGroupBy =
  | 'clientGroup'
  | 'targetYear'
  | 'competitor'
  | 'tag'
  | 'developGroup'
  | 'personMonths';

export type PfdPanoramaDropItem = {
  readonly clientGroup?: unknown;
  readonly targetYear?: unknown;
  readonly competitor?: unknown;
  readonly tag?: unknown;
  readonly developGroup?: unknown;
  readonly personMonths?: number | string | null;
};

export type PfdPanoramaDropPatch = {
  clientGroup?: string;
  targetYear?: number;
  competitor?: string;
  tag?: string;
  developGroup?: string;
  personMonths?: number;
};

export function pfdConvertPanoramaPersonMonthsToCategory(
  pfdPersonMonths: number | string | null | undefined,
): string {
  if (pfdPersonMonths == null || pfdPersonMonths === undefined) return '';
  const pfdNumber = typeof pfdPersonMonths === 'string'
    ? parseFloat(pfdPersonMonths)
    : pfdPersonMonths;
  if (isNaN(pfdNumber) || pfdNumber <= 0) return '';
  if (pfdNumber <= 12) return `${Math.ceil(pfdNumber)}人月`;
  return '多于12人月';
}

export function pfdConvertPanoramaPersonMonthsTarget(
  pfdCategory: unknown,
): number | undefined {
  if (typeof pfdCategory === 'number') return pfdCategory;
  const pfdCategoryText = String(pfdCategory);
  if (pfdCategoryText === '多于12人月') return 13;
  const pfdMatch = pfdCategoryText.match(/^(\d+)人月$/);
  if (pfdMatch && pfdMatch[1]) return parseInt(pfdMatch[1]);
  return undefined;
}

export function pfdGetPanoramaGroupValue(
  pfdItem: PfdPanoramaDropItem,
  pfdGroupBy: PfdPanoramaGroupBy,
): unknown {
  if (pfdGroupBy === 'targetYear') return pfdItem.targetYear || '';
  if (pfdGroupBy === 'clientGroup') return pfdItem.clientGroup || '';
  if (pfdGroupBy === 'competitor') return pfdItem.competitor || '';
  if (pfdGroupBy === 'tag') return pfdItem.tag || '';
  if (pfdGroupBy === 'developGroup') return pfdItem.developGroup || '';
  if (pfdGroupBy === 'personMonths') {
    return pfdConvertPanoramaPersonMonthsToCategory(pfdItem.personMonths);
  }
  return '';
}

function pfdApplyPanoramaDropTarget(
  pfdPatch: PfdPanoramaDropPatch,
  pfdGroupBy: PfdPanoramaGroupBy,
  pfdTargetValue: unknown,
): void {
  if (pfdGroupBy === 'targetYear') {
    pfdPatch.targetYear = pfdTargetValue as number;
  } else if (pfdGroupBy === 'clientGroup') {
    pfdPatch.clientGroup = String(pfdTargetValue);
  } else if (pfdGroupBy === 'competitor') {
    pfdPatch.competitor = String(pfdTargetValue);
  } else if (pfdGroupBy === 'tag') {
    pfdPatch.tag = String(pfdTargetValue);
  } else if (pfdGroupBy === 'developGroup') {
    pfdPatch.developGroup = String(pfdTargetValue);
  } else if (pfdGroupBy === 'personMonths') {
    const pfdPersonMonths = pfdConvertPanoramaPersonMonthsTarget(pfdTargetValue);
    if (pfdPersonMonths !== undefined) pfdPatch.personMonths = pfdPersonMonths;
  }
}

export function pfdPlanPanoramaDrop(
  pfdItem: PfdPanoramaDropItem,
  pfdRowGroupBy: PfdPanoramaGroupBy,
  pfdColGroupBy: PfdPanoramaGroupBy,
  pfdTargetRow: unknown,
  pfdTargetCol: unknown,
): PfdPanoramaDropPatch | null {
  const pfdSourceRow = pfdGetPanoramaGroupValue(pfdItem, pfdRowGroupBy);
  const pfdSourceCol = pfdGetPanoramaGroupValue(pfdItem, pfdColGroupBy);

  if (pfdSourceRow === pfdTargetRow && pfdSourceCol === pfdTargetCol) return null;

  const pfdPatch: PfdPanoramaDropPatch = {};
  pfdApplyPanoramaDropTarget(pfdPatch, pfdRowGroupBy, pfdTargetRow);
  pfdApplyPanoramaDropTarget(pfdPatch, pfdColGroupBy, pfdTargetCol);
  return pfdPatch;
}
