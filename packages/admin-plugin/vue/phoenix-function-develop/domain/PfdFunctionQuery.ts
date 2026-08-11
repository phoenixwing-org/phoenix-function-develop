// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdFunctionQueryItem = {
  id?: number;
  function?: string;
  competitor?: string;
  targetYear?: number;
  phase?: string;
  personMonths?: number | null;
  outsourceCost?: number | null;
  clientGroup?: string;
  tag?: string;
  developGroup?: string;
  requirementDetail?: string;
  adoptedEvaluationId?: number;
  adoptedEvaluator?: string;
};

export type PfdFunctionSortOrder = 'ascending' | 'descending' | null;

export type PfdFunctionSortConfig = {
  prop: string | null;
  order: PfdFunctionSortOrder;
};

export type PfdFunctionFilterState = {
  clientGroup: string;
  competitor: string;
  hasOutsource: boolean[];
  hasEvaluated: boolean[];
  hasRequirement: boolean[];
  targetYears: number[];
  tags: string[];
  phases: string[];
  developGroups: string[];
  evaluators: string[];
};

export type PfdFunctionPagination = {
  page: number;
  pageSize: number;
};

export type PfdFunctionQuery = {
  keyword: string;
  filters: PfdFunctionFilterState;
  sort: PfdFunctionSortConfig;
  pagination: PfdFunctionPagination;
};

export type PfdFunctionQueryResult<T extends PfdFunctionQueryItem> = {
  allItems: T[];
  pageItems: T[];
  total: number;
};

export type PfdFunctionFilterOptions = {
  clientGroups: string[];
  competitors: string[];
  years: number[];
  tags: string[];
  phases: string[];
  developGroups: string[];
  evaluators: string[];
};

export const pfdCreateFunctionFilters = (): PfdFunctionFilterState => ({
  clientGroup: '',
  competitor: '',
  hasOutsource: [],
  hasEvaluated: [],
  hasRequirement: [],
  targetYears: [],
  tags: [],
  phases: [],
  developGroups: [],
  evaluators: [],
});

export const pfdNormalizeBooleanSelection = (
  values: readonly boolean[],
): boolean[] => {
  const lastValue = values[values.length - 1];
  return values.length > 1 && lastValue !== undefined
    ? [lastValue]
    : [...values];
};

export const pfdHasActiveFunctionFilters = (
  keyword: string,
  filters: PfdFunctionFilterState,
): boolean => Boolean(
  keyword
  || filters.clientGroup
  || filters.competitor
  || filters.hasOutsource.length
  || filters.hasEvaluated.length
  || filters.hasRequirement.length
  || filters.targetYears.length
  || filters.tags.length
  || filters.phases.length
  || filters.developGroups.length
  || filters.evaluators.length,
);

const pfdHasRequirement = (item: PfdFunctionQueryItem): boolean =>
  typeof item.requirementDetail === 'string'
  && item.requirementDetail.trim() !== '';

const pfdReadSortValue = (item: PfdFunctionQueryItem, prop: string): unknown =>
  (item as unknown as Record<string, unknown>)[prop];

const pfdCompareFunctionValues = (
  first: unknown,
  second: unknown,
  order: Exclude<PfdFunctionSortOrder, null>,
): number => {
  const firstValue = first ?? '';
  const secondValue = second ?? '';

  if (typeof firstValue === 'number' && typeof secondValue === 'number') {
    return order === 'ascending'
      ? firstValue - secondValue
      : secondValue - firstValue;
  }

  const firstText = String(firstValue);
  const secondText = String(secondValue);
  return order === 'ascending'
    ? firstText.localeCompare(secondText, 'zh-CN', { numeric: true })
    : secondText.localeCompare(firstText, 'zh-CN', { numeric: true });
};

export const pfdFilterAndSortFunctions = <T extends PfdFunctionQueryItem>(
  items: readonly T[],
  keyword: string,
  filters: PfdFunctionFilterState,
  sort: PfdFunctionSortConfig,
): T[] => {
  let result = [...items];

  if (keyword) {
    const normalizedKeyword = keyword.toLowerCase();
    result = result.filter((item) =>
      item.function?.toLowerCase().includes(normalizedKeyword),
    );
  }

  if (filters.clientGroup) {
    result = result.filter((item) => item.clientGroup === filters.clientGroup);
  }
  if (filters.competitor) {
    result = result.filter((item) => item.competitor === filters.competitor);
  }
  if (filters.hasOutsource.length > 0) {
    result = result.filter((item) =>
      filters.hasOutsource.includes((item.outsourceCost ?? 0) > 0),
    );
  }
  if (filters.hasEvaluated.length > 0) {
    result = result.filter((item) =>
      filters.hasEvaluated.includes((item.adoptedEvaluationId ?? 0) > 0),
    );
  }
  if (filters.hasRequirement.length > 0) {
    result = result.filter((item) =>
      filters.hasRequirement.includes(pfdHasRequirement(item)),
    );
  }
  if (filters.targetYears.length > 0) {
    result = result.filter((item) =>
      item.targetYear !== undefined && filters.targetYears.includes(item.targetYear),
    );
  }
  if (filters.tags.length > 0) {
    result = result.filter((item) => Boolean(item.tag && filters.tags.includes(item.tag)));
  }
  if (filters.phases.length > 0) {
    result = result.filter((item) => Boolean(item.phase && filters.phases.includes(item.phase)));
  }
  if (filters.developGroups.length > 0) {
    result = result.filter((item) =>
      Boolean(item.developGroup && filters.developGroups.includes(item.developGroup)),
    );
  }
  if (filters.evaluators.length > 0) {
    result = result.filter((item) =>
      Boolean(item.adoptedEvaluator && filters.evaluators.includes(item.adoptedEvaluator)),
    );
  }

  if (sort.prop && sort.order) {
    const { prop, order } = sort;
    result.sort((first, second) => pfdCompareFunctionValues(
      pfdReadSortValue(first, prop),
      pfdReadSortValue(second, prop),
      order,
    ));
  }

  return result;
};

export const pfdPaginateFunctions = <T extends PfdFunctionQueryItem>(
  items: readonly T[],
  pagination: PfdFunctionPagination,
): T[] => {
  const start = (pagination.page - 1) * pagination.pageSize;
  return items.slice(start, start + pagination.pageSize);
};

export const pfdQueryFunctions = <T extends PfdFunctionQueryItem>(
  items: readonly T[],
  query: PfdFunctionQuery,
): PfdFunctionQueryResult<T> => {
  const allItems = pfdFilterAndSortFunctions(
    items,
    query.keyword,
    query.filters,
    query.sort,
  );

  return {
    allItems,
    pageItems: pfdPaginateFunctions(allItems, query.pagination),
    total: allItems.length,
  };
};

const pfdUniqueStrings = (
  values: ReadonlyArray<string | null | undefined>,
): string[] => [...new Set(values.filter((value): value is string => Boolean(value)))];

export const pfdCollectFunctionFilterOptions = (
  items: readonly PfdFunctionQueryItem[],
): PfdFunctionFilterOptions => ({
  clientGroups: pfdUniqueStrings(items.map((item) => item.clientGroup)),
  competitors: pfdUniqueStrings(items.map((item) => item.competitor)),
  years: [...new Set(items
    .map((item) => item.targetYear)
    .filter((value): value is number => Boolean(value)))]
    .sort((first, second) => first - second),
  tags: pfdUniqueStrings(items.map((item) => item.tag)),
  phases: pfdUniqueStrings(items.map((item) => item.phase)),
  developGroups: pfdUniqueStrings(items.map((item) => item.developGroup)),
  evaluators: pfdUniqueStrings(items.map((item) => item.adoptedEvaluator)).sort(),
});
