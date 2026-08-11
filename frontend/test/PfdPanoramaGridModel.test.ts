// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildPanoramaCellDataMap,
  pfdBuildPanoramaGroupValues,
  pfdFormatPanoramaAxisValue,
  pfdGetPanoramaCellData,
  pfdGetPanoramaGroupLabel,
  pfdGetPanoramaYearKey,
  pfdHasPanoramaOutsourceCost,
  pfdIsPanoramaYearVisible,
  type PfdPanoramaGridItem,
  type PfdPanoramaGridOptions,
  type PfdPanoramaYearRule,
} from '../src/domain/PfdPanoramaGridModel.ts';

function pfdCreatePanoramaGridOptions(
  pfdOverrides: Partial<PfdPanoramaGridOptions> = {},
): PfdPanoramaGridOptions {
  return {
    isYearVisible: () => true,
    showOnlyOutsource: false,
    showAllPersonMonths: false,
    ...pfdOverrides,
  };
}

test('PfdPanoramaGridModel：年份 key 保留 before、after 与 String 数字口径', () => {
  assert.equal(pfdGetPanoramaYearKey('before'), 'before');
  assert.equal(pfdGetPanoramaYearKey('after'), 'after');
  assert.equal(pfdGetPanoramaYearKey(2025), '2025');
  assert.equal(pfdGetPanoramaYearKey(-0), '0');
  assert.equal(pfdGetPanoramaYearKey(Number.POSITIVE_INFINITY), 'Infinity');
});

test('PfdPanoramaGridModel：年份规则按数组首项匹配固定边界与精确年份', () => {
  const pfdRules: PfdPanoramaYearRule[] = [
    { year: 'before' },
    { year: 2024 },
    { year: 'after' },
    { year: 2030 },
    { year: 2025 },
  ];
  const pfdVisibleYears = {
    before: false,
    2024: true,
    after: false,
    2030: true,
    2025: false,
  };

  const pfdGetVisibleYears = () => pfdVisibleYears;

  assert.equal(pfdIsPanoramaYearVisible(2023, pfdRules, pfdGetVisibleYears), false);
  assert.equal(pfdIsPanoramaYearVisible(2024, pfdRules, pfdGetVisibleYears), false);
  assert.equal(pfdIsPanoramaYearVisible(2025, pfdRules, pfdGetVisibleYears), false);
  assert.equal(pfdIsPanoramaYearVisible(2029, pfdRules, pfdGetVisibleYears), true);
  assert.equal(pfdIsPanoramaYearVisible(2030, pfdRules, pfdGetVisibleYears), false);
  assert.equal(pfdIsPanoramaYearVisible(2031, pfdRules, pfdGetVisibleYears), false);
});

test('PfdPanoramaGridModel：无匹配规则默认显示且只有严格 false 隐藏', () => {
  assert.equal(
    pfdIsPanoramaYearVisible(2025, [], () => {
      throw new Error('无匹配规则不应读取可见状态');
    }),
    true,
  );

  for (const pfdVisibility of [true, undefined, null, 0, 'false']) {
    const pfdVisibleYears = { 2025: pfdVisibility } as unknown as Record<string, boolean>;
    assert.equal(
      pfdIsPanoramaYearVisible(2025, [{ year: 2025 }], () => pfdVisibleYears),
      true,
    );
  }
  assert.equal(
    pfdIsPanoramaYearVisible(2025, [{ year: 2025 }], () => ({ 2025: false })),
    false,
  );
});

test('PfdPanoramaGridModel：外包判断保留空值回退与大于零的弱转换', () => {
  const pfdPositiveString = { outsourceCost: '1' as unknown as number };
  const pfdBoxedNumber = { outsourceCost: new Number(2) as unknown as number };

  assert.equal(pfdHasPanoramaOutsourceCost({}), false);
  assert.equal(pfdHasPanoramaOutsourceCost({ outsourceCost: null }), false);
  assert.equal(pfdHasPanoramaOutsourceCost({ outsourceCost: 0 }), false);
  assert.equal(pfdHasPanoramaOutsourceCost({ outsourceCost: -1 }), false);
  assert.equal(pfdHasPanoramaOutsourceCost({ outsourceCost: Number.NaN }), false);
  assert.equal(pfdHasPanoramaOutsourceCost(pfdPositiveString), true);
  assert.equal(pfdHasPanoramaOutsourceCost(pfdBoxedNumber), true);
  assert.equal(
    pfdHasPanoramaOutsourceCost({ outsourceCost: '   ' as unknown as number }),
    false,
  );
});

test('PfdPanoramaGridModel：目标年份使用 truthy 过滤、首匹配可见性与数字排序', () => {
  const pfdItems: PfdPanoramaGridItem[] = [
    { targetYear: 2027 },
    { targetYear: 0 },
    { targetYear: 2025 },
    { targetYear: Number.NaN },
    { targetYear: -1 },
    { targetYear: 2026 },
    { targetYear: 2025 },
  ];
  const pfdOptions = pfdCreatePanoramaGridOptions({
    isYearVisible: pfdYear => pfdYear !== 2026,
  });
  let pfdGetItemsCalls = 0;
  const pfdGetItems = () => {
    pfdGetItemsCalls++;
    return pfdItems;
  };

  assert.deepEqual(
    pfdBuildPanoramaGroupValues(pfdGetItems, 'targetYear', pfdOptions),
    [-1, 2025, 2027],
  );
  assert.equal(pfdGetItemsCalls, 1);
});

test('PfdPanoramaGridModel：普通分类保留 filter Boolean、Set 去重与原生字符串排序', () => {
  const pfdItems: PfdPanoramaGridItem[] = [
    { clientGroup: '2', targetYear: 2025, outsourceCost: 1 },
    { clientGroup: '10', targetYear: 2025, outsourceCost: 1 },
    { clientGroup: '', targetYear: 2025, outsourceCost: 1 },
    { clientGroup: 'A', targetYear: 2025, outsourceCost: 1 },
    { clientGroup: '2', targetYear: 2025, outsourceCost: 1 },
    { clientGroup: '被年份过滤', targetYear: 2026, outsourceCost: 1 },
    { clientGroup: '被外包过滤', targetYear: 2025, outsourceCost: 0 },
  ];
  const pfdOptions = pfdCreatePanoramaGridOptions({
    isYearVisible: pfdYear => pfdYear !== 2026,
    showOnlyOutsource: true,
  });
  let pfdGetItemsCalls = 0;

  assert.deepEqual(
    pfdBuildPanoramaGroupValues(() => {
      pfdGetItemsCalls++;
      return pfdItems;
    }, 'clientGroup', pfdOptions),
    ['10', '2', 'A'],
  );
  assert.equal(pfdGetItemsCalls, 1);
});

test('PfdPanoramaGridModel：显示全部人月固定返回 1 至 12 与大于 12 分类', () => {
  const pfdOptions = pfdCreatePanoramaGridOptions({
    isYearVisible: () => {
      throw new Error('空数据不应检查年份');
    },
    showOnlyOutsource: true,
    showAllPersonMonths: true,
  });

  assert.deepEqual(
    pfdBuildPanoramaGroupValues(() => {
      throw new Error('显示全部人月不应读取列表');
    }, 'personMonths', pfdOptions),
    [
      '1人月', '2人月', '3人月', '4人月', '5人月', '6人月',
      '7人月', '8人月', '9人月', '10人月', '11人月', '12人月',
      '多于12人月',
    ],
  );
});

test('PfdPanoramaGridModel：已有的人月分类复用 parseFloat、全局 isNaN、ceil 与 Infinity', () => {
  const pfdBoxedNumber = new Number(1.1) as unknown as number;
  const pfdItems: PfdPanoramaGridItem[] = [
    { personMonths: null, outsourceCost: 1 },
    { personMonths: 0, outsourceCost: 1 },
    { personMonths: -1, outsourceCost: 1 },
    { personMonths: Number.NaN, outsourceCost: 1 },
    { personMonths: '1.2尾随内容', outsourceCost: 1 },
    { personMonths: pfdBoxedNumber, outsourceCost: 1 },
    { personMonths: 12, outsourceCost: 1 },
    { personMonths: 12.01, outsourceCost: 1 },
    { personMonths: Number.POSITIVE_INFINITY, outsourceCost: 1 },
    { personMonths: 3, targetYear: 2026, outsourceCost: 1 },
    { personMonths: 4, outsourceCost: 0 },
  ];
  const pfdOptions = pfdCreatePanoramaGridOptions({
    isYearVisible: pfdYear => pfdYear !== 2026,
    showOnlyOutsource: true,
  });
  let pfdGetItemsCalls = 0;

  assert.deepEqual(
    pfdBuildPanoramaGroupValues(() => {
      pfdGetItemsCalls++;
      return pfdItems;
    }, 'personMonths', pfdOptions),
    ['2人月', '12人月', '多于12人月'],
  );
  assert.equal(pfdGetItemsCalls, 1);
});

test('PfdPanoramaGridModel：单元格映射保留输入顺序、原引用与重复项', () => {
  const pfdFirst = { clientGroup: '甲', tag: '标签', outsourceCost: 1, pfdId: 1 };
  const pfdSecond = { clientGroup: '甲', tag: '标签', outsourceCost: 2, pfdId: 2 };
  const pfdHidden = {
    clientGroup: '甲',
    tag: '标签',
    targetYear: 2026,
    outsourceCost: 3,
    pfdId: 3,
  };
  const pfdNoOutsource = { clientGroup: '甲', tag: '标签', outsourceCost: 0, pfdId: 4 };
  const pfdOptions = pfdCreatePanoramaGridOptions({
    isYearVisible: pfdYear => pfdYear !== 2026,
    showOnlyOutsource: true,
  });
  const pfdMap = pfdBuildPanoramaCellDataMap(
    [pfdFirst, pfdSecond, pfdFirst, pfdHidden, pfdNoOutsource],
    'clientGroup',
    'tag',
    pfdOptions,
  );
  const pfdBucket = pfdGetPanoramaCellData(pfdMap, '甲', '标签');

  assert.deepEqual(pfdBucket, [pfdFirst, pfdSecond, pfdFirst]);
  assert.equal(pfdBucket[0], pfdFirst);
  assert.equal(pfdBucket[1], pfdSecond);
  assert.equal(pfdBucket[2], pfdFirst);
});

test('PfdPanoramaGridModel：单元格 key 保留连字符模板碰撞', () => {
  const pfdFirst = { clientGroup: 'a-b', tag: 'c' };
  const pfdSecond = { clientGroup: 'a', tag: 'b-c' };
  const pfdMap = pfdBuildPanoramaCellDataMap(
    [pfdFirst, pfdSecond],
    'clientGroup',
    'tag',
    pfdCreatePanoramaGridOptions(),
  );

  assert.deepEqual(pfdGetPanoramaCellData(pfdMap, 'a-b', 'c'), [pfdFirst, pfdSecond]);
  assert.deepEqual(pfdGetPanoramaCellData(pfdMap, 'a', 'b-c'), [pfdFirst, pfdSecond]);
});

test('PfdPanoramaGridModel：命中返回原数组且每次空查询返回新数组', () => {
  const pfdStoredBucket = [{ pfdId: 1 }];
  const pfdMap = new Map<string, Array<{ pfdId: number }>>([
    ['甲-乙', pfdStoredBucket],
  ]);
  const pfdFirstMissing = pfdGetPanoramaCellData(pfdMap, '空', '格');
  const pfdSecondMissing = pfdGetPanoramaCellData(pfdMap, '空', '格');

  assert.equal(pfdGetPanoramaCellData(pfdMap, '甲', '乙'), pfdStoredBucket);
  assert.deepEqual(pfdFirstMissing, []);
  assert.deepEqual(pfdSecondMissing, []);
  assert.notEqual(pfdFirstMissing, pfdSecondMissing);
});

test('PfdPanoramaGridModel：轴值和六类分组标签保留既有显示文本', () => {
  assert.equal(pfdFormatPanoramaAxisValue(2025, 'targetYear'), '2025年');
  assert.equal(pfdFormatPanoramaAxisValue(' 甲 ', 'clientGroup'), ' 甲 ');
  assert.equal(pfdGetPanoramaGroupLabel('clientGroup'), '自定义分组');
  assert.equal(pfdGetPanoramaGroupLabel('targetYear'), '目标年份');
  assert.equal(pfdGetPanoramaGroupLabel('competitor'), '对标软件');
  assert.equal(pfdGetPanoramaGroupLabel('tag'), '标签');
  assert.equal(pfdGetPanoramaGroupLabel('developGroup'), '开发分组');
  assert.equal(pfdGetPanoramaGroupLabel('personMonths'), '人月');
  assert.equal(
    pfdGetPanoramaGroupLabel('未知分类' as unknown as 'tag'),
    '未知分类',
  );
});

test('PfdPanoramaGridModel： getter、弱转换和 String 异常原样传播且不修改输入', () => {
  const pfdYearError = new Error('年份 getter 失败');
  const pfdGroupError = new Error('分组 getter 失败');
  const pfdStringError = new Error('String 失败');
  const pfdYearRule = Object.defineProperty({}, 'year', {
    get: () => {
      throw pfdYearError;
    },
  }) as PfdPanoramaYearRule;
  const pfdGroupItem = Object.defineProperty({}, 'clientGroup', {
    get: () => {
      throw pfdGroupError;
    },
  }) as PfdPanoramaGridItem;
  const pfdStringValue = {
    toString: () => {
      throw pfdStringError;
    },
  } as unknown as string;
  const pfdFrozenItem = Object.freeze({ clientGroup: '甲', tag: '标签' });
  const pfdFrozenItems = Object.freeze([pfdFrozenItem]);
  const pfdFrozenOptions = Object.freeze({
    isYearVisible: (pfdYear: number) => pfdYear > 0,
    showOnlyOutsource: false,
    showAllPersonMonths: false,
  });

  assert.throws(() => pfdIsPanoramaYearVisible(2025, [pfdYearRule], () => ({})), pfdYearError);
  assert.throws(
    () => pfdBuildPanoramaGroupValues(
      () => [pfdGroupItem],
      'clientGroup',
      pfdCreatePanoramaGridOptions(),
    ),
    pfdGroupError,
  );
  assert.deepEqual(
    pfdBuildPanoramaGroupValues(
      () => {
        throw new Error('未知分类不应读取列表');
      },
      '未知分类' as unknown as 'tag',
      pfdCreatePanoramaGridOptions({
        isYearVisible: () => {
          throw new Error('未知分类不应判断年份');
        },
        showOnlyOutsource: true,
      }),
    ),
    [],
  );
  assert.throws(
    () => pfdHasPanoramaOutsourceCost({
      outsourceCost: Symbol('费用') as unknown as number,
    }),
    TypeError,
  );
  assert.throws(
    () => pfdFormatPanoramaAxisValue(pfdStringValue, 'clientGroup'),
    pfdStringError,
  );

  assert.deepEqual(
    pfdBuildPanoramaGroupValues(() => pfdFrozenItems, 'clientGroup', pfdFrozenOptions),
    ['甲'],
  );
  const pfdMap = pfdBuildPanoramaCellDataMap(
    pfdFrozenItems,
    'clientGroup',
    'tag',
    pfdFrozenOptions,
  );
  assert.equal(pfdGetPanoramaCellData(pfdMap, '甲', '标签')[0], pfdFrozenItem);
  assert.deepEqual(pfdFrozenItems, [pfdFrozenItem]);
  assert.deepEqual(pfdFrozenOptions, {
    isYearVisible: pfdFrozenOptions.isYearVisible,
    showOnlyOutsource: false,
    showAllPersonMonths: false,
  });
});
