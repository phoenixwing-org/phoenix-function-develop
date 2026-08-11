// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdDoesPmsGanttTaskOverlapDateCell,
  type PfdPmsGanttDateCellInput,
  type PfdPmsGanttTaskRangeInput,
} from '../vue/phoenix-function-develop/domain/PfdPmsGanttDateRange.ts';

function pfdLocalDate(
  pfdYear: number,
  pfdMonthIndex: number,
  pfdDay: number,
  pfdHour = 12,
): Date {
  return new Date(pfdYear, pfdMonthIndex, pfdDay, pfdHour, 30, 15, 250);
}

test('PfdPmsGanttDateRange：任务起止沿用 truthy 缺失判断，数值零不作为日期', () => {
  const pfdCell = {
    startDate: pfdLocalDate(2025, 0, 1),
    endDate: pfdLocalDate(2025, 0, 31),
  };

  for (const pfdMissingStart of [undefined, null, false, 0, Number.NaN, 0n, '']) {
    assert.equal(
      pfdDoesPmsGanttTaskOverlapDateCell(pfdCell, {
        start: pfdMissingStart,
        end: pfdLocalDate(2025, 0, 2),
      }),
      false,
    );
  }
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell(pfdCell, {
      start: pfdLocalDate(2025, 0, 2),
      end: 0,
    }),
    false,
  );
});

test('PfdPmsGanttDateRange：未展开年份分支先于已判定的单日分支', () => {
  const pfdCell = {
    year: 2025,
    month: 2,
    day: 15,
    date: pfdLocalDate(2025, 2, 15),
    startDate: pfdLocalDate(2025, 1, 1),
    endDate: pfdLocalDate(2025, 1, 28),
    isExpanded: false,
  };

  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell(pfdCell, {
      start: pfdLocalDate(2025, 1, 10),
      end: pfdLocalDate(2025, 1, 10),
    }),
    true,
  );
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell(pfdCell, {
      start: pfdLocalDate(2025, 2, 15),
      end: pfdLocalDate(2025, 2, 15),
    }),
    false,
  );
});

test('PfdPmsGanttDateRange：未展开年份的精确字符串继续按本地年月日构造并允许溢出', () => {
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell({
      year: 2025,
      startDate: '2025-13-01',
      endDate: '2025-13-01',
      isExpanded: false,
    }, {
      start: pfdLocalDate(2026, 0, 1),
      end: pfdLocalDate(2026, 0, 1),
    }),
    true,
  );
});

test('PfdPmsGanttDateRange：单日精确字符串继续按本地年月日构造并允许溢出', () => {
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell({
      day: 1,
      date: '2025-13-01',
    }, {
      start: pfdLocalDate(2026, 0, 1),
      end: pfdLocalDate(2026, 0, 1),
    }),
    true,
  );
});

test('PfdPmsGanttDateRange：月份分支继续使用原生 Date 字符串解析', () => {
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell({
      month: 13,
      startDate: '2025-13-01',
      endDate: '2025-12-31',
    }, {
      start: pfdLocalDate(2026, 0, 1),
      end: pfdLocalDate(2026, 0, 1),
    }),
    false,
  );
});

test('PfdPmsGanttDateRange：月份单元格继续按起止日期形成闭区间', () => {
  const pfdCell = {
    month: 2,
    startDate: pfdLocalDate(2025, 1, 1),
    endDate: pfdLocalDate(2025, 1, 28),
  };

  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell(pfdCell, {
      start: pfdLocalDate(2025, 0, 31),
      end: pfdLocalDate(2025, 1, 1),
    }),
    true,
  );
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell(pfdCell, {
      start: pfdLocalDate(2025, 1, 28),
      end: pfdLocalDate(2025, 2, 1),
    }),
    true,
  );
});

test('PfdPmsGanttDateRange：带 months 的展开月份继续走独立月份分支', () => {
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell({
      year: 2025,
      month: 2,
      months: [],
      startDate: pfdLocalDate(2025, 1, 1),
      endDate: pfdLocalDate(2025, 1, 28),
    }, {
      start: pfdLocalDate(2025, 1, 14),
      end: pfdLocalDate(2025, 1, 14),
    }),
    true,
  );
});

test('PfdPmsGanttDateRange：同日 startDate/endDate 继续优先改用 date 字段', () => {
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell({
      startDate: new Date(2025, 0, 1, 1),
      endDate: new Date(2025, 0, 1, 23),
      date: pfdLocalDate(2025, 0, 20),
    }, {
      start: pfdLocalDate(2025, 0, 20),
      end: pfdLocalDate(2025, 0, 20),
    }),
    true,
  );
});

test('PfdPmsGanttDateRange：day 且无 days/months 时继续按单日 date 而非月份范围', () => {
  const pfdCell = {
    month: 1,
    day: 1,
    startDate: pfdLocalDate(2025, 0, 1),
    endDate: pfdLocalDate(2025, 0, 31),
    date: pfdLocalDate(2025, 0, 15),
  };

  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell(pfdCell, {
      start: pfdLocalDate(2025, 0, 15),
      end: pfdLocalDate(2025, 0, 15),
    }),
    true,
  );
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell(pfdCell, {
      start: pfdLocalDate(2025, 0, 2),
      end: pfdLocalDate(2025, 0, 2),
    }),
    false,
  );
});

test('PfdPmsGanttDateRange：默认缺失 endDate 保留范围起止同对象及本地 setHours 顺序', () => {
  const pfdOriginalDescriptor = Object.getOwnPropertyDescriptor(Date.prototype, 'setHours');
  assert.ok(pfdOriginalDescriptor);
  const pfdOriginalSetHours = Date.prototype.setHours;
  const pfdSetHoursCalls: Array<{
    pfdReceiver: Date;
    pfdArguments: [number, number, number, number];
  }> = [];

  Object.defineProperty(Date.prototype, 'setHours', {
    ...pfdOriginalDescriptor,
    value: function pfdTrackedSetHours(
      pfdHour: number,
      pfdMinute: number,
      pfdSecond: number,
      pfdMillisecond: number,
    ): number {
      pfdSetHoursCalls.push({
        pfdReceiver: this,
        pfdArguments: [pfdHour, pfdMinute, pfdSecond, pfdMillisecond],
      });
      return pfdOriginalSetHours.call(
        this,
        pfdHour,
        pfdMinute,
        pfdSecond,
        pfdMillisecond,
      );
    },
  });

  try {
    assert.equal(
      pfdDoesPmsGanttTaskOverlapDateCell({
        startDate: pfdLocalDate(2025, 0, 10),
      }, {
        start: pfdLocalDate(2025, 0, 10),
        end: pfdLocalDate(2025, 0, 10),
      }),
      true,
    );
  } finally {
    Object.defineProperty(Date.prototype, 'setHours', pfdOriginalDescriptor);
  }

  assert.equal(pfdSetHoursCalls.length, 4);
  assert.equal(pfdSetHoursCalls[0]?.pfdReceiver, pfdSetHoursCalls[1]?.pfdReceiver);
  assert.deepEqual(pfdSetHoursCalls.map((pfdCall) => pfdCall.pfdArguments), [
    [0, 0, 0, 0],
    [23, 59, 59, 999],
    [0, 0, 0, 0],
    [23, 59, 59, 999],
  ]);
  assert.equal(pfdSetHoursCalls[0]?.pfdReceiver.getHours(), 23);
});

test('PfdPmsGanttDateRange：反向任务范围不新增校验，仍按原重叠表达式计算', () => {
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell({
      year: 2025,
      startDate: pfdLocalDate(2025, 0, 1),
      endDate: pfdLocalDate(2025, 0, 31),
      isExpanded: false,
    }, {
      start: pfdLocalDate(2025, 0, 20),
      end: pfdLocalDate(2025, 0, 10),
    }),
    true,
  );
});

test('PfdPmsGanttDateRange：无效任务日期或单元格日期返回 false', () => {
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell({
      startDate: pfdLocalDate(2025, 0, 1),
      endDate: pfdLocalDate(2025, 0, 31),
    }, {
      start: 'invalid',
      end: pfdLocalDate(2025, 0, 10),
    }),
    false,
  );
  assert.equal(
    pfdDoesPmsGanttTaskOverlapDateCell({
      startDate: 'invalid',
      endDate: pfdLocalDate(2025, 0, 31),
    }, {
      start: pfdLocalDate(2025, 0, 10),
      end: pfdLocalDate(2025, 0, 10),
    }),
    false,
  );
});

test('PfdPmsGanttDateRange：Date 输入不会被本地时间归一过程修改', () => {
  const pfdCellStart = pfdLocalDate(2025, 0, 1, 3);
  const pfdCellEnd = pfdLocalDate(2025, 0, 31, 4);
  const pfdTaskStart = pfdLocalDate(2025, 0, 10, 5);
  const pfdTaskEnd = pfdLocalDate(2025, 0, 20, 6);
  const pfdTimestamps = [pfdCellStart, pfdCellEnd, pfdTaskStart, pfdTaskEnd]
    .map((pfdDate) => pfdDate.getTime());

  pfdDoesPmsGanttTaskOverlapDateCell({
    month: 1,
    startDate: pfdCellStart,
    endDate: pfdCellEnd,
  }, {
    start: pfdTaskStart,
    end: pfdTaskEnd,
  });

  assert.deepEqual(
    [pfdCellStart, pfdCellEnd, pfdTaskStart, pfdTaskEnd]
      .map((pfdDate) => pfdDate.getTime()),
    pfdTimestamps,
  );
});

test('PfdPmsGanttDateRange：null 对象访问异常继续传播', () => {
  assert.throws(() => pfdDoesPmsGanttTaskOverlapDateCell(
    null as unknown as PfdPmsGanttDateCellInput,
    {
      start: pfdLocalDate(2025, 0, 1),
      end: pfdLocalDate(2025, 0, 1),
    },
  ), TypeError);
  assert.throws(() => pfdDoesPmsGanttTaskOverlapDateCell(
    {},
    null as unknown as PfdPmsGanttTaskRangeInput,
  ), TypeError);
});

test('PfdPmsGanttDateRange：Symbol 日期转换异常继续传播', () => {
  assert.throws(() => pfdDoesPmsGanttTaskOverlapDateCell({
    startDate: pfdLocalDate(2025, 0, 1),
    endDate: pfdLocalDate(2025, 0, 31),
  }, {
    start: Symbol('PfdTaskStart'),
    end: pfdLocalDate(2025, 0, 1),
  }), TypeError);
  assert.throws(() => pfdDoesPmsGanttTaskOverlapDateCell({
    year: 2025,
    isExpanded: false,
    startDate: Symbol('PfdCellStart'),
    endDate: pfdLocalDate(2025, 11, 31),
  }, {
    start: pfdLocalDate(2025, 0, 1),
    end: pfdLocalDate(2025, 0, 1),
  }), TypeError);
});

test('PfdPmsGanttDateRange：单日预判 getter 异常在年份分支前传播', () => {
  const pfdExpectedError = new Error('PfdStartDateGetter');
  const pfdCell: PfdPmsGanttDateCellInput = {
    year: 2025,
    isExpanded: false,
    get startDate(): unknown {
      throw pfdExpectedError;
    },
    endDate: pfdLocalDate(2025, 11, 31),
  };

  assert.throws(
    () => pfdDoesPmsGanttTaskOverlapDateCell(pfdCell, {
      start: pfdLocalDate(2025, 0, 1),
      end: pfdLocalDate(2025, 0, 1),
    }),
    (pfdError) => pfdError === pfdExpectedError,
  );
});
