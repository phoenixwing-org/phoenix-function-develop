// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdConvertPanoramaPersonMonthsTarget,
  pfdConvertPanoramaPersonMonthsToCategory,
  pfdGetPanoramaGroupValue,
  pfdPlanPanoramaDrop,
  type PfdPanoramaDropItem,
} from '../src/domain/PfdPanoramaDropPlanning.ts';

test('PfdPanoramaDropPlanning：仅行列源值与目标值都严格相等时取消', () => {
  const pfdItem = { targetYear: 2025, clientGroup: '甲组' };

  assert.equal(
    pfdPlanPanoramaDrop(pfdItem, 'targetYear', 'clientGroup', 2025, '甲组'),
    null,
  );
  assert.deepEqual(
    pfdPlanPanoramaDrop(pfdItem, 'targetYear', 'clientGroup', '2025', '甲组'),
    { targetYear: '2025', clientGroup: '甲组' },
  );
});

test('PfdPanoramaDropPlanning：行补丁先写、列补丁后写并覆盖同字段', () => {
  const pfdOrderedPatch = pfdPlanPanoramaDrop(
    { clientGroup: '旧组', targetYear: 2024 },
    'clientGroup',
    'targetYear',
    '行组',
    2026,
  );
  const pfdOverriddenPatch = pfdPlanPanoramaDrop(
    { clientGroup: '旧组' },
    'clientGroup',
    'clientGroup',
    '行组',
    '列组',
  );

  assert.deepEqual(pfdOrderedPatch, { clientGroup: '行组', targetYear: 2026 });
  assert.deepEqual(Object.keys(pfdOrderedPatch ?? {}), ['clientGroup', 'targetYear']);
  assert.deepEqual(pfdOverriddenPatch, { clientGroup: '列组' });
  assert.deepEqual(Object.keys(pfdOverriddenPatch ?? {}), ['clientGroup']);
});

test('PfdPanoramaDropPlanning：目标年份保留运行时目标值而不做转换', () => {
  const pfdTargetYear = { value: '2027' };
  const pfdPatch = pfdPlanPanoramaDrop(
    { targetYear: 2025, tag: '旧标签' },
    'targetYear',
    'tag',
    pfdTargetYear,
    '新标签',
  );

  assert.equal(pfdPatch?.targetYear, pfdTargetYear);
  assert.deepEqual(pfdPatch?.tag, '新标签');
});

test('PfdPanoramaDropPlanning：字符串分组使用 String 且不裁剪空白', () => {
  const pfdPatch = pfdPlanPanoramaDrop(
    { clientGroup: '旧组', tag: '旧标签' },
    'clientGroup',
    'tag',
    '  新组  ',
    0,
  );

  assert.deepEqual(pfdPatch, { clientGroup: '  新组  ', tag: '0' });
});

test('PfdPanoramaDropPlanning：源人月沿用 parseFloat、全局 isNaN 与向上取整边界', () => {
  const pfdCoercibleNumber = new Number(1.2) as unknown as number;

  assert.equal(pfdConvertPanoramaPersonMonthsToCategory(null), '');
  assert.equal(pfdConvertPanoramaPersonMonthsToCategory(undefined), '');
  assert.equal(pfdConvertPanoramaPersonMonthsToCategory(0), '');
  assert.equal(pfdConvertPanoramaPersonMonthsToCategory(-1), '');
  assert.equal(pfdConvertPanoramaPersonMonthsToCategory(Number.NaN), '');
  assert.equal(pfdConvertPanoramaPersonMonthsToCategory('无效'), '');
  assert.equal(pfdConvertPanoramaPersonMonthsToCategory('1.2尾随内容'), '2人月');
  assert.equal(pfdConvertPanoramaPersonMonthsToCategory(pfdCoercibleNumber), '2人月');
  assert.equal(pfdConvertPanoramaPersonMonthsToCategory(12), '12人月');
  assert.equal(pfdConvertPanoramaPersonMonthsToCategory(12.01), '多于12人月');
  assert.equal(pfdConvertPanoramaPersonMonthsToCategory(Number.POSITIVE_INFINITY), '多于12人月');
});

test('PfdPanoramaDropPlanning：目标人月保留数字并只识别既有精确分类', () => {
  const pfdNumericTargets = [-1, Number.NaN, Number.POSITIVE_INFINITY, 12.5];

  pfdNumericTargets.forEach(pfdTarget => {
    assert.equal(
      Object.is(pfdConvertPanoramaPersonMonthsTarget(pfdTarget), pfdTarget),
      true,
    );
  });
  assert.equal(pfdConvertPanoramaPersonMonthsTarget('多于12人月'), 13);
  assert.equal(pfdConvertPanoramaPersonMonthsTarget('001人月'), 1);
  assert.equal(pfdConvertPanoramaPersonMonthsTarget('12人月'), 12);
  assert.equal(pfdConvertPanoramaPersonMonthsTarget(' 1人月'), undefined);
  assert.equal(pfdConvertPanoramaPersonMonthsTarget('1人月 '), undefined);
  assert.equal(pfdConvertPanoramaPersonMonthsTarget('1.5人月'), undefined);
  assert.equal(pfdConvertPanoramaPersonMonthsTarget('13 人月'), undefined);
});

test('PfdPanoramaDropPlanning：非同格的非法人月目标返回空补丁而不取消', () => {
  assert.deepEqual(
    pfdPlanPanoramaDrop(
      { personMonths: 1 },
      'personMonths',
      'personMonths',
      '非法行分类',
      '非法列分类',
    ),
    {},
  );
});

test('PfdPanoramaDropPlanning：分组 getter 与目标 String 异常保持向上传播', () => {
  const pfdGetterError = new Error('getter 失败');
  const pfdStringError = new Error('String 失败');
  const pfdGetterItem = Object.defineProperty({}, 'clientGroup', {
    get: () => {
      throw pfdGetterError;
    },
  }) as PfdPanoramaDropItem;
  const pfdStringTarget = {
    toString: () => {
      throw pfdStringError;
    },
  };

  assert.throws(
    () => pfdPlanPanoramaDrop(pfdGetterItem, 'clientGroup', 'tag', '目标组', '目标标签'),
    pfdGetterError,
  );
  assert.throws(
    () => pfdPlanPanoramaDrop(
      { clientGroup: '源组', tag: '源标签' },
      'clientGroup',
      'tag',
      pfdStringTarget,
      '目标标签',
    ),
    pfdStringError,
  );
});

test('PfdPanoramaDropPlanning：固定分组取值口径且不修改输入', () => {
  const pfdItem = Object.freeze({
    targetYear: 0,
    clientGroup: '甲组',
    competitor: '',
    tag: '标签',
    developGroup: '开发组',
    personMonths: '2.2尾随内容',
  });
  const pfdBefore = { ...pfdItem };

  assert.equal(pfdGetPanoramaGroupValue(pfdItem, 'targetYear'), '');
  assert.equal(pfdGetPanoramaGroupValue(pfdItem, 'clientGroup'), '甲组');
  assert.equal(pfdGetPanoramaGroupValue(pfdItem, 'competitor'), '');
  assert.equal(pfdGetPanoramaGroupValue(pfdItem, 'tag'), '标签');
  assert.equal(pfdGetPanoramaGroupValue(pfdItem, 'developGroup'), '开发组');
  assert.equal(pfdGetPanoramaGroupValue(pfdItem, 'personMonths'), '3人月');
  assert.deepEqual(
    pfdPlanPanoramaDrop(pfdItem, 'clientGroup', 'targetYear', '乙组', 2026),
    { clientGroup: '乙组', targetYear: 2026 },
  );
  assert.deepEqual(pfdItem, pfdBefore);
});
