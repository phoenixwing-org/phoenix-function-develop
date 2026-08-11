// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdFunctionLoadMode = 'prefer-backend' | 'require-backend';

export type PfdFunctionLoadResponse<TItem> = {
  code: number;
  message?: string;
  data?: TItem[] | null;
};

export type PfdFunctionLoadResult<TItem> =
  | {
    source: 'backend';
    items: TItem[];
    count: number;
  }
  | {
    source: 'cache';
    items: readonly TItem[];
    count: number;
    error: unknown;
  };

export class PfdFunctionLoadResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PfdFunctionLoadResponseError';
  }
}

export function pfdDescribeFunctionLoadError(
  error: unknown,
  fallback = '加载数据失败',
): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export async function pfdLoadFunctionsWithCache<TItem>(
  requestBackend: () => Promise<PfdFunctionLoadResponse<TItem>>,
  cachedItems: readonly TItem[],
  mode: PfdFunctionLoadMode = 'prefer-backend',
): Promise<PfdFunctionLoadResult<TItem>> {
  try {
    const response = await requestBackend();
    if (response.code !== 200 || !response.data) {
      throw new PfdFunctionLoadResponseError(
        response.message || '加载数据失败',
      );
    }

    return {
      source: 'backend',
      items: response.data,
      count: response.data.length,
    };
  } catch (error) {
    if (mode === 'prefer-backend' && cachedItems.length > 0) {
      return {
        source: 'cache',
        items: cachedItems,
        count: cachedItems.length,
        error,
      };
    }
    throw error;
  }
}
