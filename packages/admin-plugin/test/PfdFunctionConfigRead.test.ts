// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import { pfdBuildFunctionConfigSnapshot, pfdNormalizeFunctionConfigUpdate } from '../midway/phoenix-function-develop/domain/PfdFunctionConfigRead.ts';

test('PfdFunctionConfigRead：只投影配置白名单并保留 Legacy 默认值', () => {
  const snapshot = pfdBuildFunctionConfigSnapshot(new Map([
    ['company', { name: '宇宙科技', author: '编写人', owner: '责任人' }],
    ['panorama', { title: 'CAD 软件开发评估', subtitle: '没有银弹', width: 1700, contrastThreshold: 0.5 }],
    ['yearColors', [{ year: 2026, label: '二期', color: '#123456' }]],
    ['functionListColumns', [{ prop: 'function', label: '功能名称', width: 220, visible: true, fixed: 'left' }]],
    ['tags', ['不得进入 config:read 的业务字典']],
    ['planSchedule', { currentYear: 2030 }],
  ]));

  assert.deepEqual(snapshot.company, { name: '宇宙科技', author: '编写人', owner: '责任人' });
  assert.deepEqual(snapshot.panorama, { title: 'CAD 软件开发评估', subtitle: '没有银弹', width: 1700, contrastThreshold: 0.5 });
  assert.deepEqual(snapshot.yearColors, [{ year: 2026, label: '二期', color: '#123456' }]);
  assert.deepEqual(snapshot.functionListColumns, [{ prop: 'function', label: '功能名称', width: 220, visible: true, fixed: 'left' }]);
  assert.deepEqual(Object.keys(snapshot).sort(), ['company', 'functionListColumns', 'panorama', 'yearColors']);
});

test('PfdFunctionConfigRead：畸形配置安全回退，且不把无效数值透传到 UI', () => {
  const snapshot = pfdBuildFunctionConfigSnapshot(new Map([
    ['company', { name: '  ' }],
    ['panorama', { width: 99_999, contrastThreshold: -1 }],
    ['yearColors', [{ year: 'bad', label: '', color: '' }]],
    ['functionListColumns', [{ prop: '', label: '缺少字段名', width: 1, visible: 'yes' }]],
  ]));

  assert.equal(snapshot.company.name, 'Phoenix');
  assert.equal(snapshot.panorama.width, 1400);
  assert.equal(snapshot.panorama.contrastThreshold, 0.4);
  assert.equal(snapshot.yearColors.length, 7);
  assert.equal(snapshot.functionListColumns[0]?.prop, 'function');
  assert.equal(snapshot.functionListColumns[0]?.fixed, 'left');
  assert.equal(snapshot.functionListColumns.length, 16);
});

test('PfdFunctionConfigRead：写入仅接受四个 Function 自有配置键', () => {
  const input = pfdBuildFunctionConfigSnapshot(new Map());
  const normalized = pfdNormalizeFunctionConfigUpdate(input);
  assert.deepEqual(normalized, input);
  assert.throws(() => pfdNormalizeFunctionConfigUpdate({ ...input, tags: ['不得写入配置 JSON'] }), /不允许包含字段：tags/);
  assert.throws(() => pfdNormalizeFunctionConfigUpdate({ company: input.company }), /缺少字段/);
});
