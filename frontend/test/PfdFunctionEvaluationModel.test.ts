// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { strict as pfdAssert } from 'node:assert';
import { test as pfdTest } from 'node:test';
import {
  pfdBuildFunctionEvaluationEditForm,
  pfdCalculateFunctionEvaluationOutsourceCostAverage,
  pfdCalculateFunctionEvaluationPersonMonthsAverage,
  pfdCreateFunctionEvaluationForm,
  pfdValidateFunctionEvaluationForm,
  type PfdFunctionEvaluationForm,
  type PfdFunctionEvaluationRecord,
} from '../src/domain/PfdFunctionEvaluationModel.ts';

const pfdEvaluatedAt = '2026-07-25T01:02:03.456Z';

const pfdCreateRecord = (
  pfdOverrides: Partial<PfdFunctionEvaluationRecord> = {},
): PfdFunctionEvaluationRecord => ({
  functionId: 7,
  evaluator: '评估人',
  evaluatedAt: pfdEvaluatedAt,
  reason: '说明',
  ...pfdOverrides,
});

pfdTest('新建表单使用调用处时间并保持既有默认值', () => {
  const pfdForm = pfdCreateFunctionEvaluationForm(
    undefined,
    undefined,
    pfdEvaluatedAt,
  );

  pfdAssert.deepEqual(pfdForm, {
    functionId: 0,
    evaluator: '用户',
    evaluatedAt: pfdEvaluatedAt,
    personMonths: 6,
    outsourceCost: 0,
    reason: '',
  });
});

pfdTest('新建表单透传功能与评估人且每次返回独立对象', () => {
  const pfdFirstForm = pfdCreateFunctionEvaluationForm(7, 'jzkl', pfdEvaluatedAt);
  const pfdSecondForm = pfdCreateFunctionEvaluationForm(7, 'jzkl', pfdEvaluatedAt);

  pfdAssert.equal(pfdFirstForm.functionId, 7);
  pfdAssert.equal(pfdFirstForm.evaluator, 'jzkl');
  pfdAssert.equal(pfdFirstForm.evaluatedAt, pfdEvaluatedAt);
  pfdAssert.notEqual(pfdFirstForm, pfdSecondForm);
});

pfdTest('编辑表单把既有 falsy 数值输入统一为 undefined', () => {
  const pfdFalsyValues = [0, -0, Number.NaN, '', null, undefined];

  for (const pfdFalsyValue of pfdFalsyValues) {
    const pfdRecord = pfdCreateRecord({
      personMonths: pfdFalsyValue,
      outsourceCost: pfdFalsyValue,
    });
    const pfdForm = pfdBuildFunctionEvaluationEditForm(pfdRecord);

    pfdAssert.equal(pfdForm.personMonths, undefined);
    pfdAssert.equal(pfdForm.outsourceCost, undefined);
    pfdAssert.equal(pfdRecord.personMonths, pfdFalsyValue);
    pfdAssert.equal(pfdRecord.outsourceCost, pfdFalsyValue);
  }
});

pfdTest('编辑表单对字符串 0 和前缀数值继续使用 parseFloat', () => {
  const pfdZeroForm = pfdBuildFunctionEvaluationEditForm(pfdCreateRecord({
    personMonths: '0',
    outsourceCost: '0',
  }));
  const pfdPrefixForm = pfdBuildFunctionEvaluationEditForm(pfdCreateRecord({
    personMonths: '12.5人月',
    outsourceCost: '123.75元',
  }));

  pfdAssert.equal(pfdZeroForm.personMonths, 0);
  pfdAssert.equal(pfdZeroForm.outsourceCost, 0);
  pfdAssert.equal(pfdPrefixForm.personMonths, 12.5);
  pfdAssert.equal(pfdPrefixForm.outsourceCost, 123.75);
});

pfdTest('编辑表单对 truthy 非字符串继续使用 Number 并传播转换异常', () => {
  const pfdConvertedForm = pfdBuildFunctionEvaluationEditForm(pfdCreateRecord({
    personMonths: true,
    outsourceCost: 12n,
  }));
  const pfdConversionError = new Error('数值转换失败');
  const pfdThrowingValue = {
    valueOf: () => {
      throw pfdConversionError;
    },
  };

  pfdAssert.equal(pfdConvertedForm.personMonths, 1);
  pfdAssert.equal(pfdConvertedForm.outsourceCost, 12);
  pfdAssert.throws(
    () => pfdBuildFunctionEvaluationEditForm(pfdCreateRecord({
      personMonths: pfdThrowingValue,
    })),
    pfdConversionError,
  );
});

pfdTest('编辑表单保留字段映射、fallback 与输入不变性', () => {
  const pfdRecord = pfdCreateRecord({
    functionId: 9,
    evaluator: '',
    evaluatedAt: '2025-01-01T00:00:00.000Z',
    personMonths: 3,
    outsourceCost: 40000,
    reason: '',
  });
  const pfdSnapshot = { ...pfdRecord };

  pfdAssert.deepEqual(pfdBuildFunctionEvaluationEditForm(pfdRecord), {
    functionId: 9,
    evaluator: '用户',
    evaluatedAt: '2025-01-01T00:00:00.000Z',
    personMonths: 3,
    outsourceCost: 40000,
    reason: '',
  });
  pfdAssert.deepEqual(pfdRecord, pfdSnapshot);
});

pfdTest('保存前校验保持范围顺序与原中文文案', () => {
  const pfdCases: Array<{
    pfdPersonMonths: number;
    pfdOutsourceCost: number;
    pfdExpected: ReturnType<typeof pfdValidateFunctionEvaluationForm>;
  }> = [
    {
      pfdPersonMonths: -1,
      pfdOutsourceCost: -1,
      pfdExpected: { severity: 'error', message: '人月数不能小于0' },
    },
    {
      pfdPersonMonths: 10001,
      pfdOutsourceCost: -1,
      pfdExpected: { severity: 'error', message: '人月数不能超过10000' },
    },
    {
      pfdPersonMonths: 1,
      pfdOutsourceCost: -1,
      pfdExpected: { severity: 'error', message: '外包费用不能小于0' },
    },
    {
      pfdPersonMonths: 1,
      pfdOutsourceCost: 10000000001,
      pfdExpected: {
        severity: 'error',
        message: '外包费用不能超过1000000万元（100亿元）',
      },
    },
    {
      pfdPersonMonths: 0,
      pfdOutsourceCost: 0,
      pfdExpected: { severity: 'warning', message: '请至少填写人月数或外包费用' },
    },
  ];

  for (const pfdCase of pfdCases) {
    const pfdForm = pfdCreateFunctionEvaluationForm(7, '评估人', pfdEvaluatedAt);
    pfdForm.personMonths = pfdCase.pfdPersonMonths;
    pfdForm.outsourceCost = pfdCase.pfdOutsourceCost;
    pfdAssert.deepEqual(
      pfdValidateFunctionEvaluationForm(pfdForm),
      pfdCase.pfdExpected,
    );
  }
});

pfdTest('保存前校验接受上下边界且不新增 finite 判断', () => {
  const pfdPersonLowerBoundaryForm = pfdCreateFunctionEvaluationForm(
    7,
    '评估人',
    pfdEvaluatedAt,
  );
  pfdPersonLowerBoundaryForm.personMonths = 0;
  pfdPersonLowerBoundaryForm.outsourceCost = 1;

  const pfdCostLowerBoundaryForm = pfdCreateFunctionEvaluationForm(
    7,
    '评估人',
    pfdEvaluatedAt,
  );
  pfdCostLowerBoundaryForm.personMonths = 1;
  pfdCostLowerBoundaryForm.outsourceCost = 0;

  const pfdBoundaryForm = pfdCreateFunctionEvaluationForm(7, '评估人', pfdEvaluatedAt);
  pfdBoundaryForm.personMonths = 10000;
  pfdBoundaryForm.outsourceCost = 10000000000;

  const pfdNaNForm = pfdCreateFunctionEvaluationForm(7, '评估人', pfdEvaluatedAt);
  pfdNaNForm.personMonths = Number.NaN;
  pfdNaNForm.outsourceCost = 1;

  pfdAssert.equal(
    pfdValidateFunctionEvaluationForm(pfdPersonLowerBoundaryForm),
    null,
  );
  pfdAssert.equal(
    pfdValidateFunctionEvaluationForm(pfdCostLowerBoundaryForm),
    null,
  );
  pfdAssert.equal(pfdValidateFunctionEvaluationForm(pfdBoundaryForm), null);
  pfdAssert.equal(pfdValidateFunctionEvaluationForm(pfdNaNForm), null);
});

pfdTest('保存前校验不修改输入并把负零继续视为未填写', () => {
  const pfdForm: PfdFunctionEvaluationForm = {
    functionId: 7,
    evaluator: '评估人',
    evaluatedAt: pfdEvaluatedAt,
    personMonths: -0,
    outsourceCost: 0,
    reason: '',
  };
  const pfdIssue = pfdValidateFunctionEvaluationForm(pfdForm);

  pfdAssert.deepEqual(
    pfdIssue,
    { severity: 'warning', message: '请至少填写人月数或外包费用' },
  );
  pfdAssert.equal(Object.is(pfdForm.personMonths, -0), true);
});

pfdTest('人月平均排除空值、NaN 与正负零并保留归档、负数和重复项', () => {
  const pfdRecords = [
    pfdCreateRecord({ personMonths: 1.2 }),
    pfdCreateRecord({ personMonths: 1.3 }),
    pfdCreateRecord({ personMonths: '2.5人月' }),
    pfdCreateRecord({ personMonths: -1, status: 'archived' }),
    pfdCreateRecord({ personMonths: -1 }),
    pfdCreateRecord({ personMonths: 0 }),
    pfdCreateRecord({ personMonths: -0 }),
    pfdCreateRecord({ personMonths: null }),
    pfdCreateRecord({ personMonths: undefined }),
    pfdCreateRecord({ personMonths: '不是数字' }),
  ];

  pfdAssert.deepEqual(
    pfdCalculateFunctionEvaluationPersonMonthsAverage(pfdRecords),
    { average: 0.6, count: 5 },
  );
});

pfdTest('人月平均继续先保留原始精度再按一位小数舍入', () => {
  const pfdRecords = [
    pfdCreateRecord({ personMonths: 1.2 }),
    pfdCreateRecord({ personMonths: 1.4 }),
    pfdCreateRecord({ personMonths: 1.5 }),
  ];

  pfdAssert.deepEqual(
    pfdCalculateFunctionEvaluationPersonMonthsAverage(pfdRecords),
    { average: 1.4, count: 3 },
  );
});

pfdTest('费用平均沿用 parseFloat、Number 与 Math.round 口径', () => {
  const pfdRecords = [
    pfdCreateRecord({ outsourceCost: 100.4 }),
    pfdCreateRecord({ outsourceCost: 101.4 }),
    pfdCreateRecord({ outsourceCost: '200.9元' }),
    pfdCreateRecord({ outsourceCost: -10, status: 'archived' }),
    pfdCreateRecord({ outsourceCost: -10 }),
    pfdCreateRecord({ outsourceCost: false }),
    pfdCreateRecord({ outsourceCost: '不是数字' }),
  ];

  pfdAssert.deepEqual(
    pfdCalculateFunctionEvaluationOutsourceCostAverage(pfdRecords),
    { average: 77, count: 5 },
  );
});

pfdTest('两列平均值独立读取各自字段', () => {
  const pfdPersonRecord: PfdFunctionEvaluationRecord = {
    functionId: 7,
    evaluatedAt: pfdEvaluatedAt,
    personMonths: 2,
    get outsourceCost() {
      throw new Error('不应读取费用');
    },
  };
  const pfdCostRecord: PfdFunctionEvaluationRecord = {
    functionId: 7,
    evaluatedAt: pfdEvaluatedAt,
    outsourceCost: 300,
    get personMonths() {
      throw new Error('不应读取人月');
    },
  };

  pfdAssert.deepEqual(
    pfdCalculateFunctionEvaluationPersonMonthsAverage([pfdPersonRecord]),
    { average: 2, count: 1 },
  );
  pfdAssert.deepEqual(
    pfdCalculateFunctionEvaluationOutsourceCostAverage([pfdCostRecord]),
    { average: 300, count: 1 },
  );
});

pfdTest('平均值传播当前列读取或数值转换异常', () => {
  const pfdReadError = new Error('读取失败');
  const pfdConvertError = new Error('转换失败');
  const pfdReadRecord: PfdFunctionEvaluationRecord = {
    functionId: 7,
    evaluatedAt: pfdEvaluatedAt,
    get personMonths() {
      throw pfdReadError;
    },
  };
  const pfdConvertRecord = pfdCreateRecord({
    outsourceCost: {
      valueOf: () => {
        throw pfdConvertError;
      },
    },
  });

  pfdAssert.throws(
    () => pfdCalculateFunctionEvaluationPersonMonthsAverage([pfdReadRecord]),
    pfdReadError,
  );
  pfdAssert.throws(
    () => pfdCalculateFunctionEvaluationOutsourceCostAverage([pfdConvertRecord]),
    pfdConvertError,
  );
});

pfdTest('平均值为空时返回空结果并且不排序、不修改输入', () => {
  const pfdFirstRecord = Object.freeze(pfdCreateRecord({
    personMonths: null,
    outsourceCost: undefined,
  }));
  const pfdSecondRecord = Object.freeze(pfdCreateRecord({
    personMonths: 0,
    outsourceCost: -0,
  }));
  const pfdRecords = Object.freeze([pfdFirstRecord, pfdSecondRecord]);

  pfdAssert.deepEqual(
    pfdCalculateFunctionEvaluationPersonMonthsAverage(pfdRecords),
    { average: null, count: 0 },
  );
  pfdAssert.deepEqual(
    pfdCalculateFunctionEvaluationOutsourceCostAverage(pfdRecords),
    { average: null, count: 0 },
  );
  pfdAssert.equal(pfdRecords[0], pfdFirstRecord);
  pfdAssert.equal(pfdRecords[1], pfdSecondRecord);
  pfdAssert.equal(Object.is(pfdSecondRecord.outsourceCost, -0), true);
});
