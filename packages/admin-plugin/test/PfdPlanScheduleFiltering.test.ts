// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdFilterPlanScheduleImportableFunctions,
  pfdFilterPlanSchedulePlans,
} from '../vue/phoenix-function-develop/domain/PfdPlanScheduleFiltering.ts';

test('PfdPlanScheduleFiltering：计划列表只按开始年份筛选并保持顺序', () => {
  const pfdPlans = [
    { id: 1, startDate: '2024-12-31', endDate: '2025-01-02' },
    { id: 2, startDate: '2025-01-01', endDate: '2026-01-01' },
    { id: 3, startDate: 'not-a-date', endDate: '2025-12-31' },
    { id: 4, startDate: '2025-12-31', endDate: '2025-12-31' },
  ];

  assert.deepEqual(
    pfdFilterPlanSchedulePlans(pfdPlans, 2025, {
      status: '',
      functionId: undefined,
    }).map(plan => plan.id),
    [2, 4],
  );
});

test('PfdPlanScheduleFiltering：状态和功能 ID 沿用 truthy 筛选规则', () => {
  const pfdPlans = [
    { id: 1, startDate: '2025-01-01', status: '未开始', functionId: 0 },
    { id: 2, startDate: '2025-02-01', status: '进行中', functionId: 7 },
    { id: 3, startDate: '2025-03-01', status: '进行中', functionId: 8 },
  ];

  assert.deepEqual(
    pfdFilterPlanSchedulePlans(pfdPlans, 2025, {
      status: '',
      functionId: 0,
    }).map(plan => plan.id),
    [1, 2, 3],
  );
  assert.deepEqual(
    pfdFilterPlanSchedulePlans(pfdPlans, 2025, {
      status: '进行中',
      functionId: 7,
    }).map(plan => plan.id),
    [2],
  );
});

test('PfdPlanScheduleFiltering：导入候选保持两阶段年份筛选', () => {
  const pfdFunctions = [
    { id: 1, targetYear: 2024, function: '旧功能' },
    { id: 2, targetYear: 2025, function: '当前功能' },
    { id: 3, targetYear: 2025, function: '当前功能二' },
    { id: 4, targetYear: undefined, function: '无年份' },
  ];

  for (const pfdTargetYear of [undefined, 0, 2025]) {
    assert.deepEqual(
      pfdFilterPlanScheduleImportableFunctions(pfdFunctions, 2025, {
        targetYear: pfdTargetYear,
        keyword: '',
      }).map(func => func.id),
      [2, 3],
    );
  }
  assert.deepEqual(
    pfdFilterPlanScheduleImportableFunctions(pfdFunctions, 2025, {
      targetYear: 2024,
      keyword: '',
    }),
    [],
  );
});

test('PfdPlanScheduleFiltering：导入关键词忽略大小写但不裁剪空格', () => {
  const pfdFunctions = [
    { id: 1, targetYear: 2025, function: 'Alpha CAD' },
    { id: 2, targetYear: 2025, function: 'BOM Studio' },
    { id: 3, targetYear: 2025, function: undefined },
  ];

  assert.deepEqual(
    pfdFilterPlanScheduleImportableFunctions(pfdFunctions, 2025, {
      targetYear: 2025,
      keyword: 'cAd',
    }).map(func => func.id),
    [1],
  );
  assert.deepEqual(
    pfdFilterPlanScheduleImportableFunctions(pfdFunctions, 2025, {
      targetYear: 2025,
      keyword: ' CAD ',
    }),
    [],
  );
});

test('PfdPlanScheduleFiltering：筛选不修改输入记录和条件', () => {
  const pfdPlans = [
    { id: 1, startDate: '2025-01-01', status: '进行中', functionId: 7 },
  ];
  const pfdPlanFilters = { status: '进行中', functionId: 7 };
  const pfdFunctions = [
    { id: 1, targetYear: 2025, function: 'CAD' },
  ];
  const pfdImportFilters = { targetYear: 2025, keyword: 'cad' };
  const pfdSnapshot = structuredClone({
    pfdPlans,
    pfdPlanFilters,
    pfdFunctions,
    pfdImportFilters,
  });

  pfdFilterPlanSchedulePlans(pfdPlans, 2025, pfdPlanFilters);
  pfdFilterPlanScheduleImportableFunctions(
    pfdFunctions,
    2025,
    pfdImportFilters,
  );

  assert.deepEqual(
    { pfdPlans, pfdPlanFilters, pfdFunctions, pfdImportFilters },
    pfdSnapshot,
  );
});
