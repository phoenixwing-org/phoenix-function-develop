// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdCreateCancelledEvaluationAdoption,
  pfdCreateEvaluationAdoptionPatch,
  pfdExecuteEvaluationAdoption,
  type PfdEvaluationAdoptionFunction,
} from '../src/domain/PfdEvaluationAdoption.ts';

type PfdFunctionFixture = PfdEvaluationAdoptionFunction & {
  id: number;
  function: string;
  competitor: string;
  targetYear: number;
  clientGroup: string;
  tag: string;
  developGroup: string;
};

const PfdFunction: PfdFunctionFixture = {
  id: 7,
  function: '参数化建模',
  competitor: '',
  targetYear: 2026,
  clientGroup: '基础能力',
  tag: '核心',
  developGroup: '建模组',
  personMonths: 3,
  outsourceCost: 10000,
};

const PfdEvaluation = {
  id: 11,
  functionId: 7,
  evaluator: 'editor1',
  evaluatorRealName: '编辑用户1',
  evaluatedAt: '2026-07-24T12:00:00.000Z',
  personMonths: 8,
  outsourceCost: 20000,
  reason: '评估意见',
  status: 'draft',
  createdAt: '2026-07-24T12:00:00.000Z',
  updatedAt: '2026-07-24T12:00:00.000Z',
};

test('PfdEvaluationAdoption：持久化补丁不携带前端评估人缓存字段', () => {
  const patch = pfdCreateEvaluationAdoptionPatch(PfdEvaluation);

  assert.deepEqual(patch, {
    personMonths: 8,
    outsourceCost: 20000,
    adoptedEvaluationId: 11,
  });
  assert.equal('adoptedEvaluator' in patch, false);
});

test('PfdEvaluationAdoption：完整成功时两项写操作各执行一次', async () => {
  let updateCount = 0;
  let archiveCount = 0;
  const outcome = await pfdExecuteEvaluationAdoption(
    PfdFunction,
    PfdEvaluation,
    {
      updateFunction: async (id, patch) => {
        updateCount += 1;
        assert.equal(id, 7);
        assert.deepEqual(patch, pfdCreateEvaluationAdoptionPatch(PfdEvaluation));
        return { code: 200, data: { ...PfdFunction, ...patch } };
      },
      archiveEvaluation: async id => {
        archiveCount += 1;
        assert.equal(id, 11);
        return { code: 200 };
      },
    },
  );

  assert.equal(updateCount, 1);
  assert.equal(archiveCount, 1);
  assert.equal(outcome.kind, 'complete');
  if (outcome.kind === 'complete') {
    assert.equal(outcome.item.adoptedEvaluator, '编辑用户1');
    assert.equal(outcome.item.adoptedEvaluationId, 11);
  }
});

test('PfdEvaluationAdoption：归档失败仍返回已更新实体作为部分成功', async () => {
  let updateCount = 0;
  let archiveCount = 0;
  const outcome = await pfdExecuteEvaluationAdoption(
    PfdFunction,
    PfdEvaluation,
    {
      updateFunction: async (_id, patch) => {
        updateCount += 1;
        return { code: 200, data: { ...PfdFunction, ...patch } };
      },
      archiveEvaluation: async () => {
        archiveCount += 1;
        throw new Error('归档服务不可用');
      },
    },
  );

  assert.equal(updateCount, 1);
  assert.equal(archiveCount, 1);
  assert.equal(outcome.kind, 'partial');
  if (outcome.kind === 'partial') {
    assert.equal(outcome.item.id, 7);
    assert.equal(outcome.item.personMonths, 8);
    assert.equal(outcome.failedStep, 'archive-evaluation');
  }
});

test('PfdEvaluationAdoption：功能更新失败时不尝试归档', async () => {
  let archiveCount = 0;
  const outcome = await pfdExecuteEvaluationAdoption(
    PfdFunction,
    PfdEvaluation,
    {
      updateFunction: async () => {
        throw new Error('更新失败');
      },
      archiveEvaluation: async () => {
        archiveCount += 1;
        return { code: 200 };
      },
    },
  );

  assert.equal(archiveCount, 0);
  assert.equal(outcome.kind, 'failed');
});

test('PfdEvaluationAdoption：响应 ID 不一致时拒绝归档', async () => {
  let archiveCount = 0;
  const outcome = await pfdExecuteEvaluationAdoption(
    PfdFunction,
    PfdEvaluation,
    {
      updateFunction: async () => ({
        code: 200,
        data: { ...PfdFunction, id: 99 },
      }),
      archiveEvaluation: async () => {
        archiveCount += 1;
        return { code: 200 };
      },
    },
  );

  assert.equal(archiveCount, 0);
  assert.equal(outcome.kind, 'failed');
});

test('PfdEvaluationAdoption：取消结果不包含任何写入副作用', () => {
  assert.deepEqual(pfdCreateCancelledEvaluationAdoption(), { kind: 'cancelled' });
});
