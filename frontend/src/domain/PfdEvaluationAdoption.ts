// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdEvaluationAdoptionFunction = {
  id?: number;
  personMonths?: number | null;
  outsourceCost?: number | null;
  adoptedEvaluationId?: number;
  adoptedEvaluator?: string;
};

export type PfdEvaluationAdoptionRecord = {
  id: number;
  evaluator: string;
  evaluatorRealName?: string;
  personMonths?: number;
  outsourceCost?: number;
};

export type PfdEvaluationAdoptionPatch = Pick<
  PfdEvaluationAdoptionFunction,
  'personMonths' | 'outsourceCost' | 'adoptedEvaluationId'
>;

export type PfdPersistedFunctionItem<
  TItem extends PfdEvaluationAdoptionFunction,
> = TItem & { id: number };

export type PfdEvaluationAdoptionOutcome<
  TItem extends PfdEvaluationAdoptionFunction = PfdEvaluationAdoptionFunction,
> =
  | {
    kind: 'complete';
    item: PfdPersistedFunctionItem<TItem>;
  }
  | {
    kind: 'partial';
    item: PfdPersistedFunctionItem<TItem>;
    failedStep: 'archive-evaluation';
    error: unknown;
  }
  | {
    kind: 'cancelled';
  }
  | {
    kind: 'blocked';
    reason: 'busy';
  }
  | {
    kind: 'failed';
    failedStep: 'update-function';
    error: unknown;
  };

export type PfdEvaluationAdoptionResponse<TData> = {
  code: number;
  message?: string;
  data?: TData | null;
};

export type PfdEvaluationAdoptionDependencies<
  TItem extends PfdEvaluationAdoptionFunction,
> = {
  updateFunction: (
    id: number,
    patch: PfdEvaluationAdoptionPatch,
  ) => Promise<PfdEvaluationAdoptionResponse<TItem>>;
  archiveEvaluation: (
    id: number,
  ) => Promise<PfdEvaluationAdoptionResponse<unknown>>;
};

export const pfdCreateEvaluationAdoptionPatch = (
  evaluation: PfdEvaluationAdoptionRecord,
): PfdEvaluationAdoptionPatch => ({
  personMonths: evaluation.personMonths ?? 0,
  outsourceCost: evaluation.outsourceCost ?? 0,
  adoptedEvaluationId: evaluation.id,
});

export const pfdCreateCancelledEvaluationAdoption = (
): { kind: 'cancelled' } => ({ kind: 'cancelled' });

const pfdEvaluationAdoptionError = (
  message: string | undefined,
  fallback: string,
): Error => new Error(message || fallback);

export async function pfdExecuteEvaluationAdoption<
  TItem extends PfdEvaluationAdoptionFunction,
>(
  functionItem: TItem,
  evaluation: PfdEvaluationAdoptionRecord,
  dependencies: PfdEvaluationAdoptionDependencies<TItem>,
): Promise<PfdEvaluationAdoptionOutcome<TItem>> {
  const functionId = functionItem.id;
  if (typeof functionId !== 'number') {
    return {
      kind: 'failed',
      failedStep: 'update-function',
      error: new Error('功能ID不存在'),
    };
  }

  let item: PfdPersistedFunctionItem<TItem>;
  try {
    const response = await dependencies.updateFunction(
      functionId,
      pfdCreateEvaluationAdoptionPatch(evaluation),
    );
    if (response.code !== 200) {
      return {
        kind: 'failed',
        failedStep: 'update-function',
        error: pfdEvaluationAdoptionError(response.message, '采纳失败'),
      };
    }
    if (typeof response.data?.id !== 'number') {
      return {
        kind: 'failed',
        failedStep: 'update-function',
        error: new Error('采纳响应缺少功能 ID'),
      };
    }
    if (response.data.id !== functionId) {
      return {
        kind: 'failed',
        failedStep: 'update-function',
        error: new Error('采纳响应与当前功能不一致'),
      };
    }

    item = {
      ...response.data,
      id: response.data.id,
      adoptedEvaluator:
        evaluation.evaluatorRealName || evaluation.evaluator || '未知',
    };
  } catch (error) {
    return {
      kind: 'failed',
      failedStep: 'update-function',
      error,
    };
  }

  try {
    const response = await dependencies.archiveEvaluation(evaluation.id);
    if (response.code !== 200) {
      return {
        kind: 'partial',
        item,
        failedStep: 'archive-evaluation',
        error: pfdEvaluationAdoptionError(response.message, '评估归档失败'),
      };
    }
  } catch (error) {
    return {
      kind: 'partial',
      item,
      failedStep: 'archive-evaluation',
      error,
    };
  }

  return { kind: 'complete', item };
}
