// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildFunctionConfigBackup,
  pfdPreviewFunctionConfigTransfer,
} from '../vue/phoenix-function-develop/domain/PfdFunctionConfigTransfer.ts';
import type { PfdFunctionConfigSnapshot } from '../vue/phoenix-function-develop/midway-types/PfdFunctionConfigTypes.ts';

const snapshot: PfdFunctionConfigSnapshot = {
  company: { name: '宇宙科技', author: '张三', owner: '李四' },
  panorama: { title: 'CAD 软件开发评估', subtitle: '没有银弹', width: 1700, contrastThreshold: 0.5 },
  yearColors: [{ year: 2026, label: '二期', color: '#123456' }],
  functionListColumns: [{ prop: 'function', label: '功能名称', width: 220, visible: true, fixed: 'left' }],
};

test('PfdFunctionConfigTransfer：版本化配置包仅包含四个 Function 自有键', () => {
  const content = pfdBuildFunctionConfigBackup(snapshot, '2026-08-05T00:00:00.000Z');
  const payload = JSON.parse(content) as Record<string, unknown>;
  assert.equal(payload.format, 'phoenix-function-develop/config-backup');
  assert.equal(payload.schemaVersion, 1);
  assert.deepEqual(Object.keys(payload.config as Record<string, unknown>).sort(), ['company', 'functionListColumns', 'panorama', 'yearColors']);
  assert.deepEqual(pfdPreviewFunctionConfigTransfer(payload), { snapshot, source: 'versioned-package', excludedKeys: [] });
});

test('PfdFunctionConfigTransfer：Legacy 配置仅投影四键并报告字典等额外键', () => {
  const preview = pfdPreviewFunctionConfigTransfer({ ...snapshot, tags: ['核心'], developGroups: ['平台'], planSchedule: { currentYear: 2027 } });
  assert.deepEqual(preview.snapshot, snapshot);
  assert.equal(preview.source, 'legacy-config');
  assert.deepEqual(preview.excludedKeys, ['tags', 'developGroups', 'planSchedule']);
});

test('PfdFunctionConfigTransfer：格式、字段和列名不完整时 fail closed', () => {
  assert.throws(() => pfdPreviewFunctionConfigTransfer({ format: 'other', schemaVersion: 1, config: snapshot }), /不支持/);
  assert.throws(() => pfdPreviewFunctionConfigTransfer({ company: snapshot.company }), /必须包含/);
  assert.throws(() => pfdPreviewFunctionConfigTransfer({ ...snapshot, functionListColumns: [] }), /至少各保留/);
  assert.throws(() => pfdPreviewFunctionConfigTransfer({ ...snapshot, functionListColumns: [{ ...snapshot.functionListColumns[0], prop: 'id' }] }), /功能名称列/);
});
