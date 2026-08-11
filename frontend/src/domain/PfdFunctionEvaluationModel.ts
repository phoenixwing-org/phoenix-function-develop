// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export interface PfdFunctionEvaluationRecord {
  functionId: number;
  evaluator?: string | null;
  evaluatedAt: string;
  personMonths?: unknown;
  outsourceCost?: unknown;
  reason?: string | null;
  status?: unknown;
}

export interface PfdFunctionEvaluationForm {
  functionId: number;
  evaluator: string;
  evaluatedAt: string;
  personMonths?: number;
  outsourceCost?: number;
  reason: string;
}

export interface PfdFunctionEvaluationAverage {
  average: number | null;
  count: number;
}

export interface PfdFunctionEvaluationValidationIssue {
  severity: 'error' | 'warning';
  message: string;
}

export const pfdCreateFunctionEvaluationForm = (
  pfdFunctionId: number | undefined,
  pfdEvaluator: string | null | undefined,
  pfdEvaluatedAtIso: string,
): PfdFunctionEvaluationForm => ({
  functionId: pfdFunctionId || 0,
  evaluator: pfdEvaluator || '用户',
  evaluatedAt: pfdEvaluatedAtIso,
  personMonths: 6,
  outsourceCost: 0,
  reason: '',
});

export const pfdBuildFunctionEvaluationEditForm = (
  pfdEvaluation: PfdFunctionEvaluationRecord,
): PfdFunctionEvaluationForm => {
  const pfdPersonMonths = pfdEvaluation.personMonths
    ? (
      typeof pfdEvaluation.personMonths === 'string'
        ? parseFloat(pfdEvaluation.personMonths)
        : Number(pfdEvaluation.personMonths)
    )
    : undefined;
  const pfdOutsourceCost = pfdEvaluation.outsourceCost
    ? (
      typeof pfdEvaluation.outsourceCost === 'string'
        ? parseFloat(pfdEvaluation.outsourceCost)
        : Number(pfdEvaluation.outsourceCost)
    )
    : undefined;

  return {
    functionId: pfdEvaluation.functionId,
    evaluator: pfdEvaluation.evaluator || '用户',
    evaluatedAt: pfdEvaluation.evaluatedAt,
    personMonths: pfdPersonMonths,
    outsourceCost: pfdOutsourceCost,
    reason: pfdEvaluation.reason || '',
  };
};

export const pfdValidateFunctionEvaluationForm = (
  pfdForm: PfdFunctionEvaluationForm,
): PfdFunctionEvaluationValidationIssue | null => {
  if (pfdForm.personMonths !== undefined && pfdForm.personMonths !== null) {
    if (pfdForm.personMonths < 0) {
      return { severity: 'error', message: '人月数不能小于0' };
    }
    if (pfdForm.personMonths > 10000) {
      return { severity: 'error', message: '人月数不能超过10000' };
    }
  }

  if (pfdForm.outsourceCost !== undefined && pfdForm.outsourceCost !== null) {
    if (pfdForm.outsourceCost < 0) {
      return { severity: 'error', message: '外包费用不能小于0' };
    }
    if (pfdForm.outsourceCost > 10000000000) {
      return {
        severity: 'error',
        message: '外包费用不能超过1000000万元（100亿元）',
      };
    }
  }

  if (!pfdForm.personMonths && !pfdForm.outsourceCost) {
    return { severity: 'warning', message: '请至少填写人月数或外包费用' };
  }

  return null;
};

export const pfdCalculateFunctionEvaluationPersonMonthsAverage = (
  pfdEvaluations: readonly PfdFunctionEvaluationRecord[],
): PfdFunctionEvaluationAverage => {
  const pfdValidValues = pfdEvaluations
    .map(pfdEvaluation => {
      const pfdValue = pfdEvaluation.personMonths;
      if (pfdValue === null || pfdValue === undefined) return null;
      const pfdNumber = typeof pfdValue === 'string'
        ? parseFloat(pfdValue)
        : Number(pfdValue);
      return isNaN(pfdNumber) ? null : pfdNumber;
    })
    .filter((pfdValue): pfdValue is number => pfdValue !== null && pfdValue !== 0);

  if (pfdValidValues.length === 0) {
    return { average: null, count: 0 };
  }

  const pfdSum = pfdValidValues.reduce(
    (pfdAccumulator, pfdValue) => pfdAccumulator + pfdValue,
    0,
  );
  return {
    average: parseFloat((pfdSum / pfdValidValues.length).toFixed(1)),
    count: pfdValidValues.length,
  };
};

export const pfdCalculateFunctionEvaluationOutsourceCostAverage = (
  pfdEvaluations: readonly PfdFunctionEvaluationRecord[],
): PfdFunctionEvaluationAverage => {
  const pfdValidValues = pfdEvaluations
    .map(pfdEvaluation => {
      const pfdValue = pfdEvaluation.outsourceCost;
      if (pfdValue === null || pfdValue === undefined) return null;
      const pfdNumber = typeof pfdValue === 'string'
        ? parseFloat(pfdValue)
        : Number(pfdValue);
      return isNaN(pfdNumber) ? null : pfdNumber;
    })
    .filter((pfdValue): pfdValue is number => pfdValue !== null && pfdValue !== 0);

  if (pfdValidValues.length === 0) {
    return { average: null, count: 0 };
  }

  const pfdSum = pfdValidValues.reduce(
    (pfdAccumulator, pfdValue) => pfdAccumulator + pfdValue,
    0,
  );
  return {
    average: Math.round(pfdSum / pfdValidValues.length),
    count: pfdValidValues.length,
  };
};
