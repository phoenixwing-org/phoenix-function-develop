// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PfdFunctionLoadResponseError,
  pfdDescribeFunctionLoadError,
  pfdLoadFunctionsWithCache,
} from '../src/domain/PfdFunctionLoad.ts';

type PfdLoadItem = { id: number; function: string };

const PfdCachedItems: PfdLoadItem[] = [{ id: 1, function: '缓存功能' }];
const PfdBackendItems: PfdLoadItem[] = [{ id: 2, function: '后端功能' }];

test('PfdFunctionLoad：后端成功时返回后端数据和数量', async () => {
  const result = await pfdLoadFunctionsWithCache(
    async () => ({ code: 200, data: PfdBackendItems }),
    PfdCachedItems,
  );

  assert.deepEqual(result, {
    source: 'backend',
    items: PfdBackendItems,
    count: 1,
  });
});

test('PfdFunctionLoad：空后端列表仍是成功结果而不是缓存回退', async () => {
  const result = await pfdLoadFunctionsWithCache(
    async () => ({ code: 200, data: [] }),
    PfdCachedItems,
  );

  assert.deepEqual(result, { source: 'backend', items: [], count: 0 });
});

test('PfdFunctionLoad：默认模式在网络失败且有缓存时回退', async () => {
  const backendError = new Error('网络失败');
  const result = await pfdLoadFunctionsWithCache(
    async () => { throw backendError; },
    PfdCachedItems,
  );

  assert.equal(result.source, 'cache');
  assert.equal(result.items, PfdCachedItems);
  assert.equal(result.count, 1);
  assert.equal(result.source === 'cache' ? result.error : null, backendError);
});

test('PfdFunctionLoad：严格模式即使有缓存也传播网络失败', async () => {
  const backendError = new Error('网络失败');
  await assert.rejects(
    pfdLoadFunctionsWithCache(
      async () => { throw backendError; },
      PfdCachedItems,
      'require-backend',
    ),
    error => error === backendError,
  );
});

test('PfdFunctionLoad：无缓存时默认模式也传播失败', async () => {
  await assert.rejects(
    pfdLoadFunctionsWithCache(
      async () => { throw new Error('后端不可用'); },
      [],
    ),
    /后端不可用/,
  );
});

test('PfdFunctionLoad：异常响应与网络异常遵循同一回退策略', async () => {
  const fallback = await pfdLoadFunctionsWithCache(
    async () => ({ code: 500, message: '服务异常', data: null }),
    PfdCachedItems,
  );

  assert.equal(fallback.source, 'cache');
  assert.ok(
    fallback.source === 'cache'
    && fallback.error instanceof PfdFunctionLoadResponseError,
  );
  await assert.rejects(
    pfdLoadFunctionsWithCache(
      async () => ({ code: 500, message: '服务异常', data: null }),
      PfdCachedItems,
      'require-backend',
    ),
    (error: unknown) => error instanceof PfdFunctionLoadResponseError
      && error.message === '服务异常',
  );
});

test('PfdFunctionLoad：错误提示优先使用规范化消息并保留兜底', () => {
  assert.equal(pfdDescribeFunctionLoadError(new Error('权限不足')), '权限不足');
  assert.equal(pfdDescribeFunctionLoadError('未知异常'), '加载数据失败');
  assert.equal(pfdDescribeFunctionLoadError(null, '刷新失败'), '刷新失败');
});
