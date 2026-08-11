// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdCollectFunctionFilterOptions,
  pfdCreateFunctionFilters,
  pfdFilterAndSortFunctions,
  pfdHasActiveFunctionFilters,
  pfdNormalizeBooleanSelection,
  pfdQueryFunctions,
  type PfdFunctionQueryItem,
} from '../vue/phoenix-function-develop/domain/PfdFunctionQuery.ts';

const pfdFunction = (
  id: number,
  name: string,
  overrides: Partial<PfdFunctionQueryItem> = {},
): PfdFunctionQueryItem => ({
  id,
  function: name,
  competitor: '软件A',
  targetYear: 2025,
  clientGroup: '分组一',
  tag: '建模',
  developGroup: '研发一组',
  ...overrides,
});

const PfdFunctions: PfdFunctionQueryItem[] = [
  pfdFunction(1, 'CAD 功能2', {
    phase: '设计',
    personMonths: 3,
    outsourceCost: 20_000,
    requirementDetail: '需求正文',
    adoptedEvaluationId: 7,
    adoptedEvaluator: '王工',
  }),
  pfdFunction(2, 'cad 功能10', {
    competitor: '软件B',
    targetYear: 2026,
    clientGroup: '分组二',
    tag: '仿真',
    developGroup: '研发二组',
    phase: '验证',
    personMonths: 12,
    outsourceCost: 0,
    requirementDetail: '   ',
  }),
  pfdFunction(3, 'CAM', {
    personMonths: 1,
    outsourceCost: null,
    requirementDetail: undefined,
    adoptedEvaluationId: 8,
    adoptedEvaluator: '李工',
  }),
];

test('PfdFunctionQuery：筛选状态工厂不会共享数组', () => {
  const first = pfdCreateFunctionFilters();
  const second = pfdCreateFunctionFilters();
  first.tags.push('建模');
  assert.deepEqual(second.tags, []);
});

test('PfdFunctionQuery：布尔筛选保持最后选择的互斥语义', () => {
  assert.deepEqual(pfdNormalizeBooleanSelection([]), []);
  assert.deepEqual(pfdNormalizeBooleanSelection([true]), [true]);
  assert.deepEqual(pfdNormalizeBooleanSelection([true, false]), [false]);
  assert.deepEqual(pfdNormalizeBooleanSelection([false, true]), [true]);
});

test('PfdFunctionQuery：关键词忽略大小写并与字段条件取交集', () => {
  const filters = pfdCreateFunctionFilters();
  filters.clientGroup = '分组一';
  const result = pfdFilterAndSortFunctions(
    PfdFunctions,
    'cad',
    filters,
    { prop: null, order: null },
  );
  assert.deepEqual(result.map((item) => item.id), [1]);
});

test('PfdFunctionQuery：外包、评估和需求布尔条件延续零值与空白规则', () => {
  const filters = pfdCreateFunctionFilters();
  filters.hasOutsource = [false];
  filters.hasEvaluated = [true];
  filters.hasRequirement = [false];

  const result = pfdFilterAndSortFunctions(
    PfdFunctions,
    '',
    filters,
    { prop: null, order: null },
  );
  assert.deepEqual(result.map((item) => item.id), [3]);
});

test('PfdFunctionQuery：卡片专用评估人条件可与公共条件组合', () => {
  const filters = pfdCreateFunctionFilters();
  filters.targetYears = [2025];
  filters.evaluators = ['李工'];

  const result = pfdFilterAndSortFunctions(
    PfdFunctions,
    '',
    filters,
    { prop: null, order: null },
  );
  assert.deepEqual(result.map((item) => item.id), [3]);
});

test('PfdFunctionQuery：多选字段内部取并集、不同字段之间取交集', () => {
  const filters = pfdCreateFunctionFilters();
  filters.tags = ['建模', '仿真'];
  filters.phases = ['设计', '验证'];
  filters.hasOutsource = [true, false];

  const result = pfdFilterAndSortFunctions(
    PfdFunctions,
    '',
    filters,
    { prop: null, order: null },
  );
  assert.deepEqual(result.map((item) => item.id), [1, 2]);
});

test('PfdFunctionQuery：数字与中文自然排序保持原有比较规则且不改输入', () => {
  const originalIds = PfdFunctions.map((item) => item.id);
  const filters = pfdCreateFunctionFilters();

  const numeric = pfdFilterAndSortFunctions(
    PfdFunctions,
    '',
    filters,
    { prop: 'personMonths', order: 'descending' },
  );
  assert.deepEqual(numeric.map((item) => item.id), [2, 1, 3]);

  const natural = pfdFilterAndSortFunctions(
    PfdFunctions.slice(0, 2),
    '',
    filters,
    { prop: 'function', order: 'ascending' },
  );
  assert.deepEqual(natural.map((item) => item.id), [1, 2]);
  assert.deepEqual(PfdFunctions.map((item) => item.id), originalIds);
});

test('PfdFunctionQuery：分页同时返回完整筛选集与总数', () => {
  const result = pfdQueryFunctions(PfdFunctions, {
    keyword: '',
    filters: pfdCreateFunctionFilters(),
    sort: { prop: 'id', order: 'ascending' },
    pagination: { page: 2, pageSize: 2 },
  });

  assert.equal(result.total, 3);
  assert.deepEqual(result.allItems.map((item) => item.id), [1, 2, 3]);
  assert.deepEqual(result.pageItems.map((item) => item.id), [3]);
});

test('PfdFunctionQuery：越界分页延续返回空页且不钳制页码', () => {
  const result = pfdQueryFunctions(PfdFunctions, {
    keyword: '',
    filters: pfdCreateFunctionFilters(),
    sort: { prop: null, order: null },
    pagination: { page: 9, pageSize: 20 },
  });

  assert.equal(result.total, 3);
  assert.deepEqual(result.pageItems, []);
});

test('PfdFunctionQuery：空排序值按空字符串处理并支持自然降序', () => {
  const functions = [
    pfdFunction(1, '功能2', { personMonths: undefined }),
    pfdFunction(2, '功能10', { personMonths: 10 }),
  ];
  const filters = pfdCreateFunctionFilters();

  const emptyFirst = pfdFilterAndSortFunctions(
    functions,
    '',
    filters,
    { prop: 'personMonths', order: 'ascending' },
  );
  assert.deepEqual(emptyFirst.map((item) => item.id), [1, 2]);

  const naturalDescending = pfdFilterAndSortFunctions(
    functions,
    '',
    filters,
    { prop: 'function', order: 'descending' },
  );
  assert.deepEqual(naturalDescending.map((item) => item.id), [2, 1]);
});

test('PfdFunctionQuery：筛选选项去重并保持原有排序约定', () => {
  const options = pfdCollectFunctionFilterOptions([
    ...PfdFunctions,
    pfdFunction(4, '空选项', {
      competitor: '',
      targetYear: 0,
      clientGroup: '',
      tag: '',
      developGroup: '',
      phase: '',
      adoptedEvaluator: '',
    }),
  ]);
  assert.deepEqual(options.clientGroups, ['分组一', '分组二']);
  assert.deepEqual(options.competitors, ['软件A', '软件B']);
  assert.deepEqual(options.years, [2025, 2026]);
  assert.deepEqual(options.tags, ['建模', '仿真']);
  assert.deepEqual(options.phases, ['设计', '验证']);
  assert.deepEqual(options.developGroups, ['研发一组', '研发二组']);
  assert.deepEqual(options.evaluators, ['李工', '王工']);
});

test('PfdFunctionQuery：激活状态覆盖关键词与扩展筛选', () => {
  const filters = pfdCreateFunctionFilters();
  assert.equal(pfdHasActiveFunctionFilters('', filters), false);
  assert.equal(pfdHasActiveFunctionFilters('cad', filters), true);
  filters.evaluators = ['王工'];
  assert.equal(pfdHasActiveFunctionFilters('', filters), true);
});
