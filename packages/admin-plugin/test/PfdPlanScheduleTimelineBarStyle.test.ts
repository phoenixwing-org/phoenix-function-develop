// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildPlanTimelineBarStyle,
  pfdCreatePlanTimelineFallbackBarStyle,
  pfdMovePlanTimelineDateRange,
  type PfdPlanTimelineBarSource,
} from '../vue/phoenix-function-develop/domain/PfdPlanScheduleTimeline.ts';

test('PfdPlanScheduleTimeline：计划条保持 36 旬和既有浮点百分比', () => {
  const pfdResult = pfdBuildPlanTimelineBarStyle({
    startDate: '2025-01-11',
    endDate: '2025-02-20',
    status: '进行中',
  }, () => 2025);

  assert.equal(pfdResult.invalidDate, false);
  assert.deepEqual(pfdResult.style, {
    left: '2.7777777777777777%',
    width: '11.11111111111111%',
    backgroundColor: '#409eff',
    opacity: 1,
  });
  assert.deepEqual(Object.keys(pfdResult.style), [
    'left',
    'width',
    'backgroundColor',
    'opacity',
  ]);
});

test('PfdPlanScheduleTimeline：单旬宽度保持 2.78 下限且反向跨年不扩展', () => {
  const pfdResult = pfdBuildPlanTimelineBarStyle({
    startDate: '2024-12-31',
    endDate: '2025-01-01',
    status: '已完成',
  }, () => 2025);

  assert.deepEqual(pfdResult.style, {
    left: '97.22222222222221%',
    width: '2.78%',
    backgroundColor: '#67c23a',
    opacity: 1,
  });
});

test('PfdPlanScheduleTimeline：拖动保持时长并将年末计划回推至年度边界', () => {
  assert.deepEqual(pfdMovePlanTimelineDateRange({
    startDate: '2025-11-21',
    endDate: '2025-12-31',
  }, 2025, 1199, 1200), {
    startDate: '2025-11-21',
    endDate: '2025-12-31',
  });
  assert.deepEqual(pfdMovePlanTimelineDateRange({
    startDate: '2025-01-01',
    endDate: '2025-01-11',
  }, 2025, 400, 1200), {
    startDate: '2025-04-21',
    endDate: '2025-05-01',
  });
});

test('PfdPlanScheduleTimeline：状态颜色保留普通对象原型键的弱行为', () => {
  const pfdToStringResult = pfdBuildPlanTimelineBarStyle({
    startDate: '2025-01-01',
    endDate: '2025-01-01',
    status: 'toString',
  }, () => 2025);
  const pfdProtoResult = pfdBuildPlanTimelineBarStyle({
    startDate: '2025-01-01',
    endDate: '2025-01-01',
    status: '__proto__',
  }, () => 2025);
  const pfdUnknownResult = pfdBuildPlanTimelineBarStyle({
    startDate: '2025-01-01',
    endDate: '2025-01-01',
    status: '未知',
  }, () => 2025);

  assert.equal(
    pfdToStringResult.style.backgroundColor,
    Object.prototype.toString,
  );
  assert.equal(
    pfdProtoResult.style.backgroundColor,
    Object.prototype,
  );
  assert.equal(pfdUnknownResult.style.backgroundColor, '#909399');
});

test('PfdPlanScheduleTimeline：只按大写 T 截断日期时间', () => {
  const pfdUppercaseResult = pfdBuildPlanTimelineBarStyle({
    startDate: '2025-02-21T20:00:00Z',
    endDate: '2025-02-21T21:00:00Z',
  }, () => 2025);
  const pfdLowercaseResult = pfdBuildPlanTimelineBarStyle({
    startDate: '2025-02-21t20:00:00',
    endDate: '2025-02-21t21:00:00',
  }, () => 2025);

  assert.equal(pfdUppercaseResult.invalidDate, false);
  assert.equal(pfdUppercaseResult.style.left, '13.88888888888889%');
  assert.equal(pfdLowercaseResult.invalidDate, true);
});

test('PfdPlanScheduleTimeline：无效日期和兜底样式每次返回无透明度新对象', () => {
  const pfdFirst = pfdBuildPlanTimelineBarStyle({
    startDate: 'invalid',
    endDate: '2025-01-01',
  }, () => {
    throw new Error('无效日期不应读取年份');
  });
  const pfdSecond = pfdBuildPlanTimelineBarStyle({
    startDate: 'invalid',
    endDate: '2025-01-01',
  }, () => 2025);
  const pfdFallbackFirst = pfdCreatePlanTimelineFallbackBarStyle();
  const pfdFallbackSecond = pfdCreatePlanTimelineFallbackBarStyle();

  assert.equal(pfdFirst.invalidDate, true);
  assert.deepEqual(pfdFirst.style, pfdFallbackFirst);
  assert.deepEqual(Object.keys(pfdFirst.style), [
    'left',
    'width',
    'backgroundColor',
  ]);
  assert.notEqual(pfdFirst.style, pfdSecond.style);
  assert.notEqual(pfdFallbackFirst, pfdFallbackSecond);
});

test('PfdPlanScheduleTimeline：原生日期归一化先于旬位置计算', () => {
  const pfdResult = pfdBuildPlanTimelineBarStyle({
    startDate: '2025-02-30',
    endDate: '2025-02-30',
  }, () => 2025);

  assert.equal(pfdResult.invalidDate, false);
  assert.equal(pfdResult.style.left, '16.666666666666664%');
  assert.equal(pfdResult.style.width, '2.78%');
});

test('PfdPlanScheduleTimeline：闰日 setFullYear 溢出行为保持不变', () => {
  const pfdPlan = {
    startDate: '2024-02-29',
    endDate: '2024-02-29',
    status: '已取消',
  };
  const pfdSnapshot = structuredClone(pfdPlan);
  let pfdYearReadCount = 0;
  const pfdResult = pfdBuildPlanTimelineBarStyle(pfdPlan, () => {
    pfdYearReadCount += 1;
    return 2025;
  });

  assert.equal(pfdYearReadCount, 4);
  assert.equal(pfdResult.style.left, '16.666666666666664%');
  assert.equal(pfdResult.style.backgroundColor, '#f56c6c');
  assert.deepEqual(pfdPlan, pfdSnapshot);
});

test('PfdPlanScheduleTimeline：年份读取按条件及 setFullYear 参数逐次执行', () => {
  const pfdReads = [2025, 2026, 2025, 2027];
  const pfdResult = pfdBuildPlanTimelineBarStyle({
    startDate: '2024-01-01',
    endDate: '2024-01-01',
  }, () => {
    const pfdYear = pfdReads.shift();
    assert.notEqual(pfdYear, undefined);
    return pfdYear!;
  });

  assert.deepEqual(pfdReads, []);
  assert.equal(pfdResult.style.left, '0%');
  assert.equal(pfdResult.style.width, '2.78%');
  assert.throws(
    () => pfdBuildPlanTimelineBarStyle({
      startDate: '2025-01-01',
      endDate: '2025-01-01',
    }, () => {
      throw new Error('年份读取失败');
    }),
    /年份读取失败/,
  );
});

test('PfdPlanScheduleTimeline：NaN 年份仍沿用有效结果的 NaN 百分比', () => {
  let pfdReadCount = 0;
  const pfdResult = pfdBuildPlanTimelineBarStyle({
    startDate: '2025-01-01',
    endDate: '2025-01-01',
  }, () => {
    pfdReadCount += 1;
    return Number.NaN;
  });

  assert.equal(pfdReadCount, 4);
  assert.equal(pfdResult.invalidDate, false);
  assert.deepEqual(pfdResult.style, {
    left: 'NaN%',
    width: 'NaN%',
    backgroundColor: '#909399',
    opacity: 1,
  });
});

test('PfdPlanScheduleTimeline：Proxy 日期、年份及状态保持惰性读取顺序', () => {
  const pfdReads: string[] = [];
  const pfdPlan = new Proxy({
    startDate: '2025-01-01',
    endDate: '2025-01-01',
    status: '进行中',
  }, {
    get(pfdTarget, pfdProperty, pfdReceiver) {
      pfdReads.push(String(pfdProperty));
      return Reflect.get(pfdTarget, pfdProperty, pfdReceiver);
    },
  });

  pfdBuildPlanTimelineBarStyle(pfdPlan, () => {
    pfdReads.push('currentYear');
    return 2025;
  });

  assert.deepEqual(pfdReads, [
    'startDate',
    'startDate',
    'endDate',
    'endDate',
    'currentYear',
    'currentYear',
    'status',
  ]);
});

test('PfdPlanScheduleTimeline：无效日期不会读取年份和状态', () => {
  const pfdReads: string[] = [];
  const pfdPlan = new Proxy({
    startDate: 'invalid',
    endDate: '2025-01-01',
    status: '进行中',
  }, {
    get(pfdTarget, pfdProperty, pfdReceiver) {
      pfdReads.push(String(pfdProperty));
      return Reflect.get(pfdTarget, pfdProperty, pfdReceiver);
    },
  });

  const pfdResult = pfdBuildPlanTimelineBarStyle(pfdPlan, () => {
    pfdReads.push('currentYear');
    return 2025;
  });

  assert.equal(pfdResult.invalidDate, true);
  assert.deepEqual(pfdReads, [
    'startDate',
    'startDate',
    'endDate',
    'endDate',
  ]);
});

test('PfdPlanScheduleTimeline：非字符串日期异常原样向外传播', () => {
  const pfdNullDate = {
    startDate: null,
    endDate: '2025-01-01',
  } as unknown as PfdPlanTimelineBarSource;
  const pfdSymbolDate = {
    startDate: Symbol('start'),
    endDate: '2025-01-01',
  } as unknown as PfdPlanTimelineBarSource;

  assert.throws(
    () => pfdBuildPlanTimelineBarStyle(pfdNullDate, () => 2025),
    TypeError,
  );
  assert.throws(
    () => pfdBuildPlanTimelineBarStyle(pfdSymbolDate, () => 2025),
    TypeError,
  );

  const pfdCoercionReads: string[] = [];
  const pfdDateLike = {
    includes(pfdSearch: string) {
      pfdCoercionReads.push(`includes:${pfdSearch}`);
      return false;
    },
    [Symbol.toPrimitive](pfdHint: string) {
      pfdCoercionReads.push(`toPrimitive:${pfdHint}`);
      return '2025-01-01';
    },
  };
  const pfdDateLikePlan = {
    startDate: pfdDateLike,
    endDate: pfdDateLike,
  } as unknown as PfdPlanTimelineBarSource;

  assert.equal(
    pfdBuildPlanTimelineBarStyle(pfdDateLikePlan, () => 2025).invalidDate,
    false,
  );
  assert.deepEqual(pfdCoercionReads, [
    'includes:T',
    'includes:T',
    'toPrimitive:default',
    'toPrimitive:default',
  ]);
});
