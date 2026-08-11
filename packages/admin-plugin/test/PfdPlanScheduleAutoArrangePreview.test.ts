// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import test from 'node:test';
import assert from 'node:assert/strict';
import { pfdPreviewPlanScheduleAutoArrange } from '../vue/phoenix-function-develop/domain/PfdPlanScheduleAutoArrangePreview.ts';

test('Pfd 年度计划自动排列预览：按 Legacy 目标年和人月排序，只产生草稿', () => {
  const plans = [
    { id: 1, name: '旧计划 A', startDate: '2026-08-01', endDate: '2026-08-10', functionId: 1 },
    { id: 2, name: '旧计划 B', startDate: '2026-10-01', endDate: '2026-10-10', functionId: 2 },
  ];
  const drafts = pfdPreviewPlanScheduleAutoArrange(plans, [
    { id: 1, function: '功能 A', targetYear: 2026, personMonths: 3 },
    { id: 2, function: '功能 B', targetYear: 2025, personMonths: 2 },
  ], 2026);
  assert.deepEqual(drafts.map(item => item.plan.id), [2, 1]);
  assert.deepEqual(drafts.map(item => [item.name, item.startDate, item.endDate]), [
    ['功能 B', '2026-01-01', '2026-02-28'],
    ['功能 A', '2026-03-01', '2026-05-31'],
  ]);
  assert.equal(plans[0].startDate, '2026-08-01');
});
