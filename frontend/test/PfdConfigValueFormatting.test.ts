// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import { pfdFormatConfigValue } from '../src/domain/PfdConfigValueFormatting.ts';

test('PfdConfigValueFormatting：空值保持既有展示', () => {
  assert.equal(pfdFormatConfigValue(null), '空');
  assert.equal(pfdFormatConfigValue(undefined), '空');
});

test('PfdConfigValueFormatting：空数组和对象首项数组只显示数量', () => {
  assert.equal(pfdFormatConfigValue([]), '空数组');
  assert.equal(pfdFormatConfigValue([{ name: '标签' }, 'ignored']), '2 项');
  assert.equal(pfdFormatConfigValue([null]), '1 项');
});

test('PfdConfigValueFormatting：普通数组以三项为摘要阈值', () => {
  assert.equal(pfdFormatConfigValue(['a', 'b', 'c']), 'a, b, c');
  assert.equal(
    pfdFormatConfigValue(['a', 'b', 'c', 'd']),
    'a, b, c... (共 4 项)',
  );
});

test('PfdConfigValueFormatting：对象过滤空展示值但保留零和布尔值', () => {
  assert.equal(
    pfdFormatConfigValue({
      first: null,
      second: undefined,
      third: '',
      zero: 0,
      disabled: false,
    }),
    'zero: 0, disabled: false',
  );
  assert.equal(pfdFormatConfigValue({ first: null, second: '' }), '空对象');
});

test('PfdConfigValueFormatting：对象保持 entries 顺序和浅层 String 转换', () => {
  assert.equal(
    pfdFormatConfigValue({ second: ['a', 'b'], first: { nested: true } }),
    'second: a,b, first: [object Object]',
  );
});

test('PfdConfigValueFormatting：基本类型直接使用 String 转换', () => {
  assert.equal(pfdFormatConfigValue(false), 'false');
  assert.equal(pfdFormatConfigValue(0), '0');
  assert.equal(pfdFormatConfigValue('text'), 'text');
});

test('PfdConfigValueFormatting：格式化不修改输入', () => {
  const pfdValue = {
    company: { name: '宇宙科技' },
    tags: ['CAD', 'BOM'],
    enabled: false,
  };
  const pfdSnapshot = structuredClone(pfdValue);

  pfdFormatConfigValue(pfdValue);

  assert.deepEqual(pfdValue, pfdSnapshot);
});
