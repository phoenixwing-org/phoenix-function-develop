// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdFormatWorkHoursExcelDate,
  pfdParseWorkHoursImportRow,
  type PfdWorkHoursImportColumnIndexes,
} from '../vue/phoenix-function-develop/domain/PfdWorkHoursImportParsing.ts';

const pfdColumns: PfdWorkHoursImportColumnIndexes = {
  monthIndex: 0,
  nameIndex: 1,
  hoursIndex: 2,
  functionIdIndex: 3,
};

test('PfdWorkHoursImportParsing：Date 使用本地年月日且不修改输入', () => {
  const pfdDate = new Date(2025, 0, 2, 15, 30);
  const pfdTimestamp = pfdDate.getTime();

  assert.equal(
    pfdFormatWorkHoursExcelDate(undefined, pfdDate),
    '2025年1月2日',
  );
  assert.equal(pfdDate.getTime(), pfdTimestamp);
});

test('PfdWorkHoursImportParsing：数字沿用序列号范围和既有纪元公式', () => {
  assert.equal(pfdFormatWorkHoursExcelDate(undefined, 1), '1899年12月30日');
  assert.equal(pfdFormatWorkHoursExcelDate(undefined, 0), '0');
  assert.equal(
    pfdFormatWorkHoursExcelDate({ numFmt: 'yyyy-mm-dd' }, 0),
    '1899年12月29日',
  );
  assert.equal(
    pfdFormatWorkHoursExcelDate({ numFmt: 'YYYY-MM-DD' }, 0),
    '0',
  );
});

test('PfdWorkHoursImportParsing：格式可强制转换范围外数字', () => {
  const pfdValue = 1_000_001;
  const pfdEpoch = new Date(1899, 11, 30);
  const pfdExpectedDate = new Date(
    pfdEpoch.getTime() + (pfdValue - 1) * 24 * 60 * 60 * 1000,
  );
  const pfdExpected = `${pfdExpectedDate.getFullYear()}年${pfdExpectedDate.getMonth() + 1}月${pfdExpectedDate.getDate()}日`;
  const pfdCell = { numFmt: 'm/d' };
  const pfdCellSnapshot = structuredClone(pfdCell);

  assert.equal(
    pfdFormatWorkHoursExcelDate(undefined, pfdValue),
    String(pfdValue),
  );
  assert.equal(pfdFormatWorkHoursExcelDate(pfdCell, pfdValue), pfdExpected);
  assert.deepEqual(pfdCell, pfdCellSnapshot);
});

test('PfdWorkHoursImportParsing：字符串、对象和空值保持既有转换', () => {
  assert.equal(pfdFormatWorkHoursExcelDate(undefined, '  日期  '), '日期');
  assert.equal(
    pfdFormatWorkHoursExcelDate(undefined, { text: '  文本  ' }),
    '文本',
  );
  assert.equal(
    pfdFormatWorkHoursExcelDate(undefined, { text: 0 }),
    '',
  );
  assert.equal(
    pfdFormatWorkHoursExcelDate(undefined, {
      richText: [{ text: '富文本' }],
    }),
    '[object Object]',
  );
  assert.equal(pfdFormatWorkHoursExcelDate(undefined, false), '');
  assert.equal(pfdFormatWorkHoursExcelDate(undefined, null), '');
  assert.equal(pfdFormatWorkHoursExcelDate(undefined, undefined), '');
  assert.equal(
    pfdFormatWorkHoursExcelDate(undefined, { other: '值' }),
    '[object Object]',
  );
});

test('PfdWorkHoursImportParsing：普通单元格沿用数值转换', () => {
  assert.deepEqual(
    pfdParseWorkHoursImportRow({
      values: ['2025年7月1日', '  编辑用户1  ', '2.5小时', '007'],
      cells: [{}, {}, {}, {}],
    }, pfdColumns),
    {
      workDate: '2025年7月1日',
      userName: '编辑用户1',
      hours: 2.5,
      functionId: 7,
    },
  );
});

test('PfdWorkHoursImportParsing：text 单元格沿用 falsy 回退与整数截断', () => {
  assert.deepEqual(
    pfdParseWorkHoursImportRow({
      values: [
        { text: '  2025年7月2日  ' },
        { text: '  编辑用户2  ' },
        { text: '3.75小时' },
        { text: '12.9' },
      ],
      cells: [{}, {}, {}, {}],
    }, pfdColumns),
    {
      workDate: '2025年7月2日',
      userName: '编辑用户2',
      hours: 3.75,
      functionId: 12,
    },
  );

  assert.equal(
    pfdParseWorkHoursImportRow({
      values: ['2025年7月2日', '编辑用户2', 1, { text: 0 }],
      cells: [{}, {}, {}, {}],
    }, pfdColumns)?.functionId,
    0,
  );
});

test('PfdWorkHoursImportParsing：缺少功能 ID 列时保持零值', () => {
  assert.deepEqual(
    pfdParseWorkHoursImportRow({
      values: ['2025年7月3日', '编辑用户3', 8],
      cells: [{}, {}, {}],
    }, { ...pfdColumns, functionIdIndex: -1 }),
    {
      workDate: '2025年7月3日',
      userName: '编辑用户3',
      hours: 8,
      functionId: 0,
    },
  );
});

test('PfdWorkHoursImportParsing：缺行、缺 values 与空 values 均跳过', () => {
  assert.equal(pfdParseWorkHoursImportRow(undefined, pfdColumns), null);
  assert.equal(pfdParseWorkHoursImportRow(null, pfdColumns), null);
  assert.equal(pfdParseWorkHoursImportRow({}, pfdColumns), null);
  assert.equal(pfdParseWorkHoursImportRow({ values: null }, pfdColumns), null);
  assert.equal(pfdParseWorkHoursImportRow({ values: [] }, pfdColumns), null);
});

test('PfdWorkHoursImportParsing：日期、姓名或正工时无效时跳过', () => {
  assert.equal(
    pfdParseWorkHoursImportRow({ values: [null, '用户', 1] }, pfdColumns),
    null,
  );
  assert.equal(
    pfdParseWorkHoursImportRow({ values: ['2025年7月4日', '  ', 1] }, pfdColumns),
    null,
  );
  assert.equal(
    pfdParseWorkHoursImportRow({ values: ['2025年7月4日', '用户', 0] }, pfdColumns),
    null,
  );
  assert.equal(
    pfdParseWorkHoursImportRow({ values: ['2025年7月4日', '用户', -1] }, pfdColumns),
    null,
  );
  assert.equal(
    pfdParseWorkHoursImportRow({ values: ['2025年7月4日', '用户', '无效'] }, pfdColumns),
    null,
  );
});

test('PfdWorkHoursImportParsing：数字日期使用对应单元格格式', () => {
  const pfdExpectedDate = new Date(1899, 11, 29);

  assert.deepEqual(
    pfdParseWorkHoursImportRow({
      values: [0, '用户', 1],
      cells: [{ numFmt: 'yyyy-mm-dd' }, {}, {}],
    }, pfdColumns),
    {
      workDate: `${pfdExpectedDate.getFullYear()}年${pfdExpectedDate.getMonth() + 1}月${pfdExpectedDate.getDate()}日`,
      userName: '用户',
      hours: 1,
      functionId: 0,
    },
  );
});

test('PfdWorkHoursImportParsing：接受 Infinity 且不修改输入', () => {
  const pfdRow = {
    values: ['2025年7月5日', '用户', 'Infinity', 'invalid'],
    cells: [{}, {}, {}, {}],
  };
  const pfdSnapshot = structuredClone(pfdRow);

  assert.deepEqual(
    pfdParseWorkHoursImportRow(pfdRow, pfdColumns),
    {
      workDate: '2025年7月5日',
      userName: '用户',
      hours: Infinity,
      functionId: 0,
    },
  );
  assert.deepEqual(pfdRow, pfdSnapshot);
});
