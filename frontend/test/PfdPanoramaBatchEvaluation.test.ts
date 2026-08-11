// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdAnalyzePanoramaEvaluationChange,
  pfdMatchesPanoramaEvaluationResponse,
  pfdMatchesPanoramaFunctionResponse,
  pfdPlanPanoramaBatchSave,
  pfdResolvePanoramaEvaluationValues,
  type PfdPanoramaEvaluationResult,
} from '../src/domain/PfdPanoramaBatchEvaluation.ts';

test('PfdPanoramaBatchEvaluation：只对实际人月或费用变化要求评估', () => {
  assert.deepEqual(
    pfdAnalyzePanoramaEvaluationChange(
      { personMonths: 12, outsourceCost: null },
      { personMonths: 18 },
    ),
    {
      personMonthsChange: true,
      outsourceCostChange: false,
      matchesEvaluationSnapshot: false,
      invalidatesEvaluationSnapshot: false,
      requiresEvaluation: true,
    },
  );
  assert.deepEqual(
    pfdAnalyzePanoramaEvaluationChange(
      { personMonths: null, outsourceCost: 0 },
      { personMonths: 0, outsourceCost: null },
    ),
    {
      personMonthsChange: false,
      outsourceCostChange: false,
      matchesEvaluationSnapshot: false,
      invalidatesEvaluationSnapshot: false,
      requiresEvaluation: false,
    },
  );
});

test('PfdPanoramaBatchEvaluation：匹配评估值快照时重试不重复评估', () => {
  assert.deepEqual(
    pfdAnalyzePanoramaEvaluationChange(
      { personMonths: 12 },
      { personMonths: 18, adoptedEvaluationId: 101 },
      {
        personMonths: 18,
        outsourceCost: 0,
        evaluationId: 101,
        autoAdopt: true,
      },
    ),
    {
      personMonthsChange: true,
      outsourceCostChange: false,
      matchesEvaluationSnapshot: true,
      invalidatesEvaluationSnapshot: false,
      requiresEvaluation: false,
    },
  );
});

test('PfdPanoramaBatchEvaluation：敏感值变化后旧评估快照自动失效', () => {
  assert.equal(
    pfdAnalyzePanoramaEvaluationChange(
      { personMonths: 12 },
      { personMonths: 24, adoptedEvaluationId: 101 },
      {
        personMonths: 18,
        evaluationId: 101,
        autoAdopt: true,
      },
    ).requiresEvaluation,
    true,
  );
  assert.equal(
    pfdAnalyzePanoramaEvaluationChange(
      { personMonths: 12 },
      { personMonths: 18, adoptedEvaluationId: 101 },
    ).requiresEvaluation,
    true,
  );
});

test('PfdPanoramaBatchEvaluation：改回原值会让旧评估快照失效且不要求新评估', () => {
  assert.deepEqual(
    pfdAnalyzePanoramaEvaluationChange(
      { personMonths: 12, adoptedEvaluationId: 50 },
      { personMonths: 12, adoptedEvaluationId: 101 },
      {
        personMonths: 18,
        outsourceCost: 0,
        evaluationId: 101,
        autoAdopt: true,
      },
    ),
    {
      personMonthsChange: false,
      outsourceCostChange: false,
      matchesEvaluationSnapshot: false,
      invalidatesEvaluationSnapshot: true,
      requiresEvaluation: false,
    },
  );
});

test('PfdPanoramaBatchEvaluation：评估值使用补丁应用后的完整人月和费用', () => {
  assert.deepEqual(
    pfdResolvePanoramaEvaluationValues(
      { personMonths: 12, outsourceCost: 10 },
      { personMonths: 18 },
    ),
    { personMonths: 18, outsourceCost: 10 },
  );
  assert.deepEqual(
    pfdResolvePanoramaEvaluationValues(
      { personMonths: 12, outsourceCost: 10 },
      { outsourceCost: null },
    ),
    { personMonths: 12, outsourceCost: 0 },
  );
});

test('PfdPanoramaBatchEvaluation：Function 与 Evaluation 响应必须匹配请求实体', () => {
  assert.equal(pfdMatchesPanoramaFunctionResponse(7, { id: 7 }), true);
  assert.equal(pfdMatchesPanoramaFunctionResponse(7, { id: 8 }), false);
  assert.equal(pfdMatchesPanoramaFunctionResponse(7, {}), false);

  assert.equal(
    pfdMatchesPanoramaEvaluationResponse(7, { id: 101, functionId: 7 }),
    true,
  );
  assert.equal(
    pfdMatchesPanoramaEvaluationResponse(7, { id: 101, functionId: 8 }),
    false,
  );
  assert.equal(
    pfdMatchesPanoramaEvaluationResponse(
      7,
      { id: 101, functionId: 7 },
      102,
    ),
    false,
  );
});

test('PfdPanoramaBatchEvaluation：旧快照未覆盖的字段后来改为零仍要求评估', () => {
  assert.equal(
    pfdAnalyzePanoramaEvaluationChange(
      { personMonths: 12, outsourceCost: 10 },
      { personMonths: 0 },
      {
        outsourceCost: 10,
        evaluationId: 101,
        autoAdopt: false,
      },
    ).requiresEvaluation,
    true,
  );
  assert.equal(
    pfdAnalyzePanoramaEvaluationChange(
      { personMonths: 12, outsourceCost: 10 },
      { outsourceCost: 0 },
      {
        personMonths: 12,
        evaluationId: 102,
        autoAdopt: false,
      },
    ).requiresEvaluation,
    true,
  );
});

test('PfdPanoramaBatchEvaluation：部分评估失败时只保存成功项和普通修改', () => {
  const results: PfdPanoramaEvaluationResult[] = [
    { id: 1, success: true, evaluationId: 101 },
    { id: 2, success: false, error: new Error('创建失败') },
  ];

  assert.deepEqual(
    pfdPlanPanoramaBatchSave([1, 2, 3], [1, 2], results),
    {
      saveIds: [1, 3],
      successfulEvaluationIds: [1],
      failedEvaluationIds: [2],
    },
  );
});

test('PfdPanoramaBatchEvaluation：评估全部失败仍允许保存非评估修改', () => {
  const results: PfdPanoramaEvaluationResult[] = [
    { id: 1, success: false, error: '失败' },
  ];

  assert.deepEqual(
    pfdPlanPanoramaBatchSave([1, 2], [1], results),
    {
      saveIds: [2],
      successfulEvaluationIds: [],
      failedEvaluationIds: [1],
    },
  );
});

test('PfdPanoramaBatchEvaluation：未返回结果的评估目标按失败保留', () => {
  assert.deepEqual(
    pfdPlanPanoramaBatchSave([1, 2], [1, 2], [
      { id: 1, success: true, evaluationId: 101 },
    ]),
    {
      saveIds: [1],
      successfulEvaluationIds: [1],
      failedEvaluationIds: [2],
    },
  );
});

test('PfdPanoramaBatchEvaluation：评估全部成功时保存全部修改', () => {
  assert.deepEqual(
    pfdPlanPanoramaBatchSave([1, 2, 3], [1, 2], [
      { id: 1, success: true, evaluationId: 101 },
      { id: 2, success: true, evaluationId: 102 },
    ]),
    {
      saveIds: [1, 2, 3],
      successfulEvaluationIds: [1, 2],
      failedEvaluationIds: [],
    },
  );
});

test('PfdPanoramaBatchEvaluation：重复 ID 不会造成重复保存或统计', () => {
  assert.deepEqual(
    pfdPlanPanoramaBatchSave([1, 1, 2], [1, 1], [
      { id: 1, success: true, evaluationId: 101 },
    ]),
    {
      saveIds: [1, 2],
      successfulEvaluationIds: [1],
      failedEvaluationIds: [],
    },
  );
});
