// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import { pfdPlanPanoramaDrop } from '../vue/phoenix-function-develop/domain/PfdPanoramaDropPlanning.ts';
import { pfdAnalyzePanoramaEvaluationChange, pfdPlanPanoramaBatchSave } from '../vue/phoenix-function-develop/domain/PfdPanoramaBatchEvaluation.ts';

test('Pfd 全景图：拖放补丁保持 Legacy 分组语义', () => {
  assert.deepEqual(
    pfdPlanPanoramaDrop({ targetYear: 2025, clientGroup: '甲', personMonths: 1.2 }, 'clientGroup', 'targetYear', '乙', 2027),
    { clientGroup: '乙', targetYear: 2027 },
  );
  assert.equal(
    pfdPlanPanoramaDrop({ targetYear: 2025, clientGroup: '甲' }, 'clientGroup', 'targetYear', '甲', 2025),
    null,
  );
});

test('Pfd 全景图：评估变更与批量保存不假定写接口成功', () => {
  assert.equal(pfdAnalyzePanoramaEvaluationChange({ personMonths: 12 }, { personMonths: 18 }).requiresEvaluation, true);
  assert.deepEqual(pfdPlanPanoramaBatchSave([1, 2, 3], [1, 2], [
    { id: 1, success: true, evaluationId: 101 },
    { id: 2, success: false, error: '拒绝' },
  ]), { saveIds: [1, 3], successfulEvaluationIds: [1], failedEvaluationIds: [2] });
});
