// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import pfdAssert from 'node:assert/strict';
import { test as pfdTest } from 'node:test';
import {
  pfdBuildFunctionChangeSet,
  pfdFindMismatchedFunctionFields,
  pfdFunctionFieldValuesEqual,
} from '../midway/phoenix-function-develop/domain/PfdFunctionChangeSet.ts';

pfdTest('PfdFunctionChangeSet：null、undefined 与空字符串保持双向等价', () => {
  const pfdEquivalentPairs: Array<[unknown, unknown]> = [
    [null, undefined],
    [null, ''],
    [undefined, ''],
  ];

  for (const [pfdLeftValue, pfdRightValue] of pfdEquivalentPairs) {
    pfdAssert.equal(
      pfdFunctionFieldValuesEqual(pfdLeftValue, pfdRightValue),
      true,
    );
    pfdAssert.equal(
      pfdFunctionFieldValuesEqual(pfdRightValue, pfdLeftValue),
      true,
    );
  }

  pfdAssert.equal(pfdFunctionFieldValuesEqual(null, 0), false);
  pfdAssert.equal(pfdFunctionFieldValuesEqual(undefined, false), false);
  pfdAssert.equal(pfdFunctionFieldValuesEqual('', 0), false);
});

pfdTest('PfdFunctionChangeSet：数字精度边界及非有限数保持既有结果', () => {
  pfdAssert.equal(pfdFunctionFieldValuesEqual(0, 0.000099999), true);
  pfdAssert.equal(pfdFunctionFieldValuesEqual(0, 0.0001), false);
  pfdAssert.equal(pfdFunctionFieldValuesEqual(0, -0), true);
  pfdAssert.equal(pfdFunctionFieldValuesEqual(Number.NaN, Number.NaN), false);
  pfdAssert.equal(
    pfdFunctionFieldValuesEqual(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY),
    false,
  );
  pfdAssert.equal(
    pfdFunctionFieldValuesEqual(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY),
    false,
  );
});

pfdTest('PfdFunctionChangeSet：字符串裁剪、布尔严格及跨类型比较不变', () => {
  const pfdSharedSymbol = Symbol('pfd-shared');

  pfdAssert.equal(pfdFunctionFieldValuesEqual(' 功能 ', '功能'), true);
  pfdAssert.equal(pfdFunctionFieldValuesEqual('', ' \t'), true);
  pfdAssert.equal(pfdFunctionFieldValuesEqual(true, true), true);
  pfdAssert.equal(pfdFunctionFieldValuesEqual(true, false), false);
  pfdAssert.equal(pfdFunctionFieldValuesEqual(true, 1), false);
  pfdAssert.equal(pfdFunctionFieldValuesEqual('1', 1), false);
  pfdAssert.equal(
    pfdFunctionFieldValuesEqual(pfdSharedSymbol, pfdSharedSymbol),
    true,
  );
});

pfdTest('PfdFunctionChangeSet：对象根键排序及嵌套键忽略缺陷保持兼容', () => {
  const pfdLeftRootOrder = { second: 2, first: 1 };
  const pfdRightRootOrder = { first: 1, second: 2 };
  const pfdLeftNested = { wrapper: { leftOnly: 1 } };
  const pfdRightNested = { wrapper: { rightOnly: 999 } };

  pfdAssert.equal(
    pfdFunctionFieldValuesEqual(pfdLeftRootOrder, pfdRightRootOrder),
    true,
  );
  pfdAssert.equal(
    pfdFunctionFieldValuesEqual(pfdLeftNested, pfdRightNested),
    true,
  );
  pfdAssert.equal(
    pfdFunctionFieldValuesEqual({ first: 1 }, { second: 1 }),
    false,
  );
});

pfdTest('PfdFunctionChangeSet：循环引用及 toJSON 异常原样传播', () => {
  const pfdCyclicValue: Record<string, any> = {};
  pfdCyclicValue.self = pfdCyclicValue;
  const pfdToJsonError = new Error('pfd-to-json-error');
  const pfdToJsonValue = {
    value: 1,
    toJSON() {
      throw pfdToJsonError;
    },
  };

  pfdAssert.throws(
    () => pfdFunctionFieldValuesEqual(pfdCyclicValue, { self: {} }),
    TypeError,
  );
  pfdAssert.throws(
    () => pfdFunctionFieldValuesEqual(pfdToJsonValue, { value: 1 }),
    (pfdError: unknown) => pfdError === pfdToJsonError,
  );
});

pfdTest('PfdFunctionChangeSet：字段判定按完整原顺序执行且不短路', () => {
  const pfdReadKeys: string[] = [];
  const pfdFrontendExisting = new Proxy<Record<string, any>>(
    {
      first: 'old-first',
      second: 'same',
      third: 'old-third',
    },
    {
      get(pfdTarget, pfdKey, pfdReceiver) {
        pfdReadKeys.push(String(pfdKey));
        return Reflect.get(pfdTarget, pfdKey, pfdReceiver);
      },
    },
  );
  const pfdFrontendUpdateData = {
    first: 'new-first',
    second: 'same',
    third: 'new-third',
  };

  pfdAssert.deepEqual(
    pfdFindMismatchedFunctionFields(
      pfdFrontendExisting,
      pfdFrontendUpdateData,
    ),
    ['first', 'third'],
  );
  pfdAssert.deepEqual(pfdReadKeys, ['first', 'second', 'third']);
});

pfdTest('PfdFunctionChangeSet：仅遍历更新对象自有可枚举字符串键', () => {
  let pfdIgnoredGetterReads = 0;
  const pfdSymbolKey = Symbol('pfd-symbol-key');
  const pfdPrototype = {};
  Object.defineProperty(pfdPrototype, 'inherited', {
    enumerable: true,
    get() {
      pfdIgnoredGetterReads += 1;
      return 'new-inherited';
    },
  });
  const pfdFrontendUpdateData: Record<PropertyKey, any> = Object.create(
    pfdPrototype,
  );
  pfdFrontendUpdateData.visible = 'same';
  Object.defineProperty(pfdFrontendUpdateData, 'hidden', {
    enumerable: false,
    get() {
      pfdIgnoredGetterReads += 1;
      return 'new-hidden';
    },
  });
  Object.defineProperty(pfdFrontendUpdateData, pfdSymbolKey, {
    enumerable: true,
    get() {
      pfdIgnoredGetterReads += 1;
      return 'new-symbol';
    },
  });
  const pfdFrontendExisting = {
    visible: 'same',
    inherited: 'old-inherited',
    hidden: 'old-hidden',
    [pfdSymbolKey]: 'old-symbol',
  };

  pfdAssert.deepEqual(
    pfdFindMismatchedFunctionFields(
      pfdFrontendExisting,
      pfdFrontendUpdateData,
    ),
    [],
  );
  pfdAssert.deepEqual(
    pfdBuildFunctionChangeSet(
      pfdFrontendExisting,
      pfdFrontendUpdateData,
    ),
    {},
  );
  pfdAssert.equal(pfdIgnoredGetterReads, 0);
});

pfdTest('PfdFunctionChangeSet：变更值归一 nullish 并保留 falsy 与字段顺序', () => {
  const pfdFrontendExisting = {
    toNull: 1,
    toFalse: true,
    toZero: 1,
    toEmpty: 'filled',
    fromNull: null,
    sameEmpty: null,
  };
  const pfdFrontendUpdateData = {
    toNull: undefined,
    toFalse: false,
    toZero: 0,
    toEmpty: '',
    fromNull: 7,
    sameEmpty: '',
  };
  const pfdChanges = pfdBuildFunctionChangeSet(
    pfdFrontendExisting,
    pfdFrontendUpdateData,
  );

  pfdAssert.deepEqual(Object.keys(pfdChanges), [
    'toNull',
    'toFalse',
    'toZero',
    'toEmpty',
    'fromNull',
  ]);
  pfdAssert.deepEqual(pfdChanges, {
    toNull: [1, null],
    toFalse: [true, false],
    toZero: [1, 0],
    toEmpty: ['filled', ''],
    fromNull: [null, 7],
  });
});

pfdTest('PfdFunctionChangeSet：两阶段函数各自重新读取 entries 与现有值', () => {
  const pfdEvents: string[] = [];
  const pfdFrontendUpdateData = {};
  Object.defineProperties(pfdFrontendUpdateData, {
    first: {
      enumerable: true,
      get() {
        pfdEvents.push('update:first');
        return 'new-first';
      },
    },
    second: {
      enumerable: true,
      get() {
        pfdEvents.push('update:second');
        return 'same';
      },
    },
  });
  const pfdFrontendExisting = new Proxy<Record<string, any>>(
    {
      first: 'old-first',
      second: 'same',
    },
    {
      get(pfdTarget, pfdKey, pfdReceiver) {
        pfdEvents.push(`existing:${String(pfdKey)}`);
        return Reflect.get(pfdTarget, pfdKey, pfdReceiver);
      },
    },
  );

  pfdFindMismatchedFunctionFields(
    pfdFrontendExisting,
    pfdFrontendUpdateData,
  );
  pfdAssert.deepEqual(pfdEvents, [
    'update:first',
    'update:second',
    'existing:first',
    'existing:second',
  ]);

  pfdEvents.length = 0;
  pfdBuildFunctionChangeSet(
    pfdFrontendExisting,
    pfdFrontendUpdateData,
  );
  pfdAssert.deepEqual(pfdEvents, [
    'update:first',
    'update:second',
    'existing:first',
    'existing:second',
  ]);
});

pfdTest('PfdFunctionChangeSet：entries 先取完更新值，再按首个比较异常停止现有值读取', () => {
  const pfdHelpers = [
    pfdFindMismatchedFunctionFields,
    pfdBuildFunctionChangeSet,
  ];

  for (const pfdHelper of pfdHelpers) {
    const pfdEvents: string[] = [];
    const pfdCyclicValue: Record<string, any> = {};
    pfdCyclicValue.self = pfdCyclicValue;
    const pfdFrontendUpdateData = {};
    Object.defineProperties(pfdFrontendUpdateData, {
      first: {
        enumerable: true,
        get() {
          pfdEvents.push('update:first');
          return { self: {} };
        },
      },
      second: {
        enumerable: true,
        get() {
          pfdEvents.push('update:second');
          return 'new-second';
        },
      },
    });
    const pfdFrontendExisting = new Proxy<Record<string, any>>(
      {
        first: pfdCyclicValue,
        second: 'old-second',
      },
      {
        get(pfdTarget, pfdKey, pfdReceiver) {
          pfdEvents.push(`existing:${String(pfdKey)}`);
          return Reflect.get(pfdTarget, pfdKey, pfdReceiver);
        },
      },
    );

    pfdAssert.throws(
      () => pfdHelper(pfdFrontendExisting, pfdFrontendUpdateData),
      TypeError,
    );
    pfdAssert.deepEqual(pfdEvents, [
      'update:first',
      'update:second',
      'existing:first',
    ]);
  }
});

pfdTest('PfdFunctionChangeSet：空更新保持空结果且不读取现有对象', () => {
  let pfdExistingReads = 0;
  const pfdFrontendExisting = new Proxy<Record<string, any>>(
    {},
    {
      get() {
        pfdExistingReads += 1;
        return 'unexpected';
      },
    },
  );

  pfdAssert.deepEqual(
    pfdFindMismatchedFunctionFields(pfdFrontendExisting, {}),
    [],
  );
  pfdAssert.deepEqual(
    pfdBuildFunctionChangeSet(pfdFrontendExisting, {}),
    {},
  );
  pfdAssert.equal(pfdExistingReads, 0);
});

pfdTest('PfdFunctionChangeSet：比较与两阶段分析均不修改输入及嵌套引用', () => {
  const pfdExistingNested = Object.freeze({ nested: 1 });
  const pfdUpdateNested = Object.freeze({ nested: 2 });
  const pfdFrontendExisting = Object.freeze({
    text: ' old ',
    object: pfdExistingNested,
  });
  const pfdFrontendUpdateData = Object.freeze({
    text: 'new',
    object: pfdUpdateNested,
  });
  const pfdExistingSnapshot = JSON.stringify(pfdFrontendExisting);
  const pfdUpdateSnapshot = JSON.stringify(pfdFrontendUpdateData);

  pfdFunctionFieldValuesEqual(pfdExistingNested, pfdUpdateNested);
  pfdFindMismatchedFunctionFields(
    pfdFrontendExisting,
    pfdFrontendUpdateData,
  );
  pfdBuildFunctionChangeSet(
    pfdFrontendExisting,
    pfdFrontendUpdateData,
  );

  pfdAssert.equal(JSON.stringify(pfdFrontendExisting), pfdExistingSnapshot);
  pfdAssert.equal(JSON.stringify(pfdFrontendUpdateData), pfdUpdateSnapshot);
  pfdAssert.equal(pfdFrontendExisting.object, pfdExistingNested);
  pfdAssert.equal(pfdFrontendUpdateData.object, pfdUpdateNested);
});
