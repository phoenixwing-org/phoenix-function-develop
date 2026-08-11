// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdPanoramaEvaluationResult =
  | {
    id: number;
    success: true;
    evaluationId: number;
  }
  | {
    id: number;
    success: false;
    error: unknown;
  };

export type PfdPanoramaBatchSavePlan = {
  saveIds: number[];
  successfulEvaluationIds: number[];
  failedEvaluationIds: number[];
};

export type PfdPanoramaEvaluationValues = {
  personMonths?: number | null;
  outsourceCost?: number | null;
  adoptedEvaluationId?: number;
};

export type PfdPanoramaEvaluationSnapshot = {
  personMonths?: number | null;
  outsourceCost?: number | null;
  evaluationId: number;
  autoAdopt: boolean;
};

export type PfdPanoramaEvaluationChange = {
  personMonthsChange: boolean;
  outsourceCostChange: boolean;
  matchesEvaluationSnapshot: boolean;
  invalidatesEvaluationSnapshot: boolean;
  requiresEvaluation: boolean;
};

export type PfdPanoramaResolvedEvaluationValues = {
  personMonths: number;
  outsourceCost: number;
};

export type PfdPanoramaFunctionResponse = {
  id?: unknown;
} | null | undefined;

export type PfdPanoramaEvaluationResponse = {
  id?: unknown;
  functionId?: unknown;
} | null | undefined;

export function pfdResolvePanoramaEvaluationValues(
  original: PfdPanoramaEvaluationValues,
  modification: PfdPanoramaEvaluationValues,
): PfdPanoramaResolvedEvaluationValues {
  return {
    personMonths: modification.personMonths !== undefined
      ? modification.personMonths ?? 0
      : original.personMonths ?? 0,
    outsourceCost: modification.outsourceCost !== undefined
      ? modification.outsourceCost ?? 0
      : original.outsourceCost ?? 0,
  };
}

export function pfdMatchesPanoramaFunctionResponse(
  requestedId: number,
  response: PfdPanoramaFunctionResponse,
): boolean {
  return response?.id === requestedId;
}

export function pfdMatchesPanoramaEvaluationResponse(
  requestedFunctionId: number,
  response: PfdPanoramaEvaluationResponse,
  requestedEvaluationId?: number,
): boolean {
  return typeof response?.id === 'number'
    && response.functionId === requestedFunctionId
    && (requestedEvaluationId === undefined || response.id === requestedEvaluationId);
}

export function pfdAnalyzePanoramaEvaluationChange(
  original: PfdPanoramaEvaluationValues,
  modification: PfdPanoramaEvaluationValues,
  evaluationSnapshot?: PfdPanoramaEvaluationSnapshot,
): PfdPanoramaEvaluationChange {
  const personMonthsChange = modification.personMonths !== undefined
    && (original.personMonths ?? 0) !== (modification.personMonths ?? 0);
  const outsourceCostChange = modification.outsourceCost !== undefined
    && (original.outsourceCost ?? 0) !== (modification.outsourceCost ?? 0);
  const resolvedValues = pfdResolvePanoramaEvaluationValues(original, modification);
  const snapshotCoversPersonMonths = evaluationSnapshot?.personMonths !== undefined;
  const snapshotCoversOutsourceCost = evaluationSnapshot?.outsourceCost !== undefined;
  const matchesEvaluationSnapshot = Boolean(evaluationSnapshot)
    && snapshotCoversPersonMonths
    && snapshotCoversOutsourceCost
    && (evaluationSnapshot?.personMonths ?? 0) === resolvedValues.personMonths
    && (evaluationSnapshot?.outsourceCost ?? 0) === resolvedValues.outsourceCost;

  return {
    personMonthsChange,
    outsourceCostChange,
    matchesEvaluationSnapshot,
    invalidatesEvaluationSnapshot: Boolean(evaluationSnapshot)
      && !matchesEvaluationSnapshot,
    requiresEvaluation:
      (personMonthsChange || outsourceCostChange) && !matchesEvaluationSnapshot,
  };
}

export function pfdPlanPanoramaBatchSave(
  modificationIds: readonly number[],
  evaluationTargetIds: readonly number[],
  evaluationResults: readonly PfdPanoramaEvaluationResult[],
): PfdPanoramaBatchSavePlan {
  const evaluationTargets = new Set(evaluationTargetIds);
  const successfulEvaluations = new Set(
    evaluationResults
      .filter(result => result.success)
      .map(result => result.id),
  );

  return {
    saveIds: Array.from(new Set(modificationIds)).filter(id =>
      !evaluationTargets.has(id) || successfulEvaluations.has(id)
    ),
    successfulEvaluationIds: Array.from(new Set(evaluationTargetIds)).filter(
      id => successfulEvaluations.has(id),
    ),
    failedEvaluationIds: Array.from(new Set(evaluationTargetIds)).filter(
      id => !successfulEvaluations.has(id),
    ),
  };
}
