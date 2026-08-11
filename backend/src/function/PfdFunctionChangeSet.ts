// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdFunctionChangePair = [unknown | null, unknown | null];

export type PfdFunctionChangeSet = Record<string, PfdFunctionChangePair>;

export function pfdFunctionFieldValuesEqual(
  pfdLeftValue: any,
  pfdRightValue: any,
): boolean {
  if (pfdLeftValue === null || pfdLeftValue === undefined) {
    return pfdRightValue === null
      || pfdRightValue === undefined
      || pfdRightValue === '';
  }
  if (pfdRightValue === null || pfdRightValue === undefined) {
    return pfdLeftValue === null
      || pfdLeftValue === undefined
      || pfdLeftValue === '';
  }

  if (
    pfdLeftValue === ''
    && (pfdRightValue === null || pfdRightValue === undefined)
  ) {
    return true;
  }
  if (
    pfdRightValue === ''
    && (pfdLeftValue === null || pfdLeftValue === undefined)
  ) {
    return true;
  }

  if (
    typeof pfdLeftValue === 'number'
    && typeof pfdRightValue === 'number'
  ) {
    return Math.abs(pfdLeftValue - pfdRightValue) < 0.0001;
  }

  if (
    typeof pfdLeftValue === 'string'
    && typeof pfdRightValue === 'string'
  ) {
    return pfdLeftValue.trim() === pfdRightValue.trim();
  }

  if (
    typeof pfdLeftValue === 'boolean'
    && typeof pfdRightValue === 'boolean'
  ) {
    return pfdLeftValue === pfdRightValue;
  }

  if (
    typeof pfdLeftValue === 'object'
    && typeof pfdRightValue === 'object'
  ) {
    const pfdLeftSerialized = JSON.stringify(
      pfdLeftValue,
      Object.keys(pfdLeftValue).sort(),
    );
    const pfdRightSerialized = JSON.stringify(
      pfdRightValue,
      Object.keys(pfdRightValue).sort(),
    );
    return pfdLeftSerialized === pfdRightSerialized;
  }

  return pfdLeftValue === pfdRightValue;
}

export function pfdFindMismatchedFunctionFields(
  pfdFrontendExisting: Record<string, any>,
  pfdFrontendUpdateData: Record<string, any>,
): string[] {
  const pfdMismatchedFields: string[] = [];

  for (
    const [pfdFrontendKey, pfdNewValue]
    of Object.entries(pfdFrontendUpdateData)
  ) {
    const pfdOldValue = pfdFrontendExisting[pfdFrontendKey];
    if (!pfdFunctionFieldValuesEqual(pfdOldValue, pfdNewValue)) {
      pfdMismatchedFields.push(pfdFrontendKey);
    }
  }

  return pfdMismatchedFields;
}

export function pfdBuildFunctionChangeSet(
  pfdFrontendExisting: Record<string, any>,
  pfdFrontendUpdateData: Record<string, any>,
): PfdFunctionChangeSet {
  const pfdChanges: PfdFunctionChangeSet = {};

  for (
    const [pfdFrontendKey, pfdNewValue]
    of Object.entries(pfdFrontendUpdateData)
  ) {
    const pfdOldValue = pfdFrontendExisting[pfdFrontendKey];
    if (!pfdFunctionFieldValuesEqual(pfdOldValue, pfdNewValue)) {
      pfdChanges[pfdFrontendKey] = [
        pfdOldValue ?? null,
        pfdNewValue ?? null,
      ];
    }
  }

  return pfdChanges;
}
