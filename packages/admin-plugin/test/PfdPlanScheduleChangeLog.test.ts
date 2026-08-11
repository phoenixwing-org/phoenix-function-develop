// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import { pfdBuildPlanScheduleDateChangeLogDraft } from '../vue/phoenix-function-develop/domain/PfdPlanScheduleChangeLog.ts';

test('PfdPlanScheduleChangeLog：起止日期均未变化时不生成草稿', () => {
  const pfdPlan = {
    id: 1,
    name: '计划一',
    startDate: '2025-01-01',
    endDate: '2025-02-01',
  };

  assert.equal(
    pfdBuildPlanScheduleDateChangeLogDraft(
      99,
      pfdPlan,
      pfdPlan,
      '2025-01-01',
      '2025-02-01',
    ),
    null,
  );
});

test('PfdPlanScheduleChangeLog：日期差异保持开始在前和显式 ID', () => {
  const pfdOriginalPlan = {
    id: 1,
    name: '旧计划',
    startDate: '2025-01-01',
    endDate: '2025-02-01',
    status: '未开始',
  };
  const pfdCurrentPlan = {
    ...pfdOriginalPlan,
    name: '新计划',
    startDate: '2025-03-01',
    endDate: '2025-04-01',
  };
  const pfdOriginalSnapshot = structuredClone(pfdOriginalPlan);
  const pfdCurrentSnapshot = structuredClone(pfdCurrentPlan);
  const pfdResult = pfdBuildPlanScheduleDateChangeLogDraft(
    99,
    pfdOriginalPlan,
    pfdCurrentPlan,
    '2025-03-01',
    '2025-04-01',
  );

  assert.ok(pfdResult);
  assert.equal(pfdResult.planId, 99);
  assert.equal(pfdResult.planName, '新计划');
  assert.equal(pfdResult.tag, '变更');
  assert.deepEqual(pfdResult.changes, [
    {
      field: 'startDate',
      oldValue: '2025-01-01',
      newValue: '2025-03-01',
    },
    {
      field: 'endDate',
      oldValue: '2025-02-01',
      newValue: '2025-04-01',
    },
  ]);
  assert.deepEqual(pfdResult.originalPlan, pfdOriginalPlan);
  assert.deepEqual(pfdResult.modifiedPlan, pfdCurrentPlan);
  assert.notEqual(pfdResult.originalPlan, pfdOriginalPlan);
  assert.notEqual(pfdResult.modifiedPlan, pfdCurrentPlan);
  assert.deepEqual(pfdOriginalPlan, pfdOriginalSnapshot);
  assert.deepEqual(pfdCurrentPlan, pfdCurrentSnapshot);
});

test('PfdPlanScheduleChangeLog：单字段变化与空名称沿用既有回退', () => {
  const pfdOriginalPlan = {
    name: '原名',
    startDate: '2025-01-01',
    endDate: '2025-02-01',
  };
  const pfdCurrentPlan = {
    ...pfdOriginalPlan,
    name: '',
    endDate: '2025-03-01',
  };
  const pfdResult = pfdBuildPlanScheduleDateChangeLogDraft(
    1,
    pfdOriginalPlan,
    pfdCurrentPlan,
    '2025-01-01',
    '2025-03-01',
  );

  assert.ok(pfdResult);
  assert.equal(pfdResult.planName, '未命名计划');
  assert.deepEqual(pfdResult.changes, [{
    field: 'endDate',
    oldValue: '2025-02-01',
    newValue: '2025-03-01',
  }]);
});
