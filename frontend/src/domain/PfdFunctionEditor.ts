// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdFunctionEditorState<TItem extends { id?: number }> = {
  visible: boolean;
  editMode: boolean;
  isNew: boolean;
  dirty: boolean;
  busy: boolean;
  currentItem: TItem | null;
};

export type PfdFunctionEditorDirtyOptions = {
  isNew: boolean;
  editMode: boolean;
  excludeFields?: readonly string[];
  isValueChanged: (originalValue: unknown, currentValue: unknown) => boolean;
};

export type PfdFunctionEditorPersistenceResponse<TItem extends { id?: number }> = {
  code: number;
  message?: string;
  data?: (TItem & { _noChange?: boolean }) | null;
};

export type PfdFunctionEditorPersistence<
  TItem extends { id?: number },
  TPatch extends object,
> = {
  create: (
    patch: TPatch,
  ) => Promise<PfdFunctionEditorPersistenceResponse<TItem>>;
  update: (
    id: number,
    patch: TPatch,
  ) => Promise<PfdFunctionEditorPersistenceResponse<TItem>>;
};

export type PfdFunctionEditorSaveResult<TItem extends { id?: number }> =
  | {
    kind: 'created' | 'updated' | 'synchronized';
    item: TItem & { id: number };
    message?: string;
    state: PfdFunctionEditorState<TItem>;
  }
  | {
    kind: 'no-change';
    message?: string;
    state: PfdFunctionEditorState<TItem>;
  }
  | {
    kind: 'rejected';
    message: string;
    state: PfdFunctionEditorState<TItem>;
  }
  | {
    kind: 'failed';
    error: unknown;
    state: PfdFunctionEditorState<TItem>;
  };

export type PfdFunctionEditorDiscardResolution<TItem extends { id?: number }> = {
  allowClose: boolean;
  state: PfdFunctionEditorState<TItem>;
};

export type PfdFunctionEditorSaveRequest<
  TItem extends { id?: number },
  TPatch extends object = Partial<TItem>,
> =
  | { kind: 'persist'; operation: 'create'; patch: TPatch }
  | { kind: 'persist'; operation: 'update'; id: number; patch: TPatch }
  | {
    kind: 'synchronize';
    reason: 'evaluation-adopted';
    item: TItem & { id: number };
  };

export const pfdCreateFunctionEditorState = <
  TItem extends { id?: number },
>(): PfdFunctionEditorState<TItem> => ({
  visible: false,
  editMode: false,
  isNew: false,
  dirty: false,
  busy: false,
  currentItem: null,
});

export const pfdOpenFunctionView = <TItem extends { id?: number }>(
  item: TItem,
): PfdFunctionEditorState<TItem> => ({
  visible: true,
  editMode: false,
  isNew: false,
  dirty: false,
  busy: false,
  currentItem: { ...item },
});

export const pfdOpenFunctionEdit = <TItem extends { id?: number }>(
  item: TItem,
): PfdFunctionEditorState<TItem> => ({
  visible: true,
  editMode: true,
  isNew: false,
  dirty: false,
  busy: false,
  currentItem: { ...item },
});

export const pfdOpenFunctionCreate = <
  TItem extends { id?: number },
>(): PfdFunctionEditorState<TItem> => ({
  visible: true,
  editMode: true,
  isNew: true,
  dirty: true,
  busy: false,
  currentItem: null,
});

export const pfdSetFunctionEditorVisible = <TItem extends { id?: number }>(
  state: PfdFunctionEditorState<TItem>,
  visible: boolean,
): PfdFunctionEditorState<TItem> => ({ ...state, visible });

export const pfdSetFunctionEditorEditMode = <TItem extends { id?: number }>(
  state: PfdFunctionEditorState<TItem>,
  editMode: boolean,
): PfdFunctionEditorState<TItem> => ({
  ...state,
  editMode,
  dirty: editMode ? state.dirty : false,
});

export const pfdSetFunctionEditorDirty = <TItem extends { id?: number }>(
  state: PfdFunctionEditorState<TItem>,
  dirty: boolean,
): PfdFunctionEditorState<TItem> => {
  const nextDirty = state.editMode && dirty;
  return state.dirty === nextDirty ? state : { ...state, dirty: nextDirty };
};

export const pfdSetFunctionEditorBusy = <TItem extends { id?: number }>(
  state: PfdFunctionEditorState<TItem>,
  busy: boolean,
): PfdFunctionEditorState<TItem> => ({ ...state, busy });

export const pfdCompleteFunctionCreate = <TItem extends { id?: number }>(
  item: TItem,
): PfdFunctionEditorState<TItem> => ({
  visible: false,
  editMode: false,
  isNew: false,
  dirty: false,
  busy: false,
  currentItem: item,
});

export const pfdCompleteFunctionUpdate = <TItem extends { id?: number }>(
  state: PfdFunctionEditorState<TItem>,
  item: TItem,
): PfdFunctionEditorState<TItem> => ({
  ...state,
  editMode: false,
  isNew: false,
  dirty: false,
  busy: false,
  currentItem: item,
});

export const pfdCompleteFunctionNoChange = <TItem extends { id?: number }>(
  state: PfdFunctionEditorState<TItem>,
): PfdFunctionEditorState<TItem> => ({
  ...state,
  editMode: false,
  isNew: false,
  dirty: false,
  busy: false,
});

export function pfdHasFunctionEditorChanges(
  original: Readonly<Record<string, unknown>> | null,
  current: Readonly<Record<string, unknown>>,
  options: PfdFunctionEditorDirtyOptions,
): boolean {
  if (options.isNew) return true;
  if (!original || !options.editMode) return false;

  const excluded = new Set(options.excludeFields ?? []);
  for (const [field, originalValue] of Object.entries(original)) {
    if (excluded.has(field)) continue;
    if (options.isValueChanged(originalValue, current[field])) return true;
  }

  for (const [field, currentValue] of Object.entries(current)) {
    if (excluded.has(field) || field in original) continue;
    if (currentValue !== undefined && currentValue !== null && currentValue !== '') {
      return true;
    }
  }

  return false;
}

export const pfdCloseFunctionEditor = <
  TItem extends { id?: number },
>(): PfdFunctionEditorState<TItem> => pfdCreateFunctionEditorState<TItem>();

export const pfdResolveFunctionEditorDiscard = <
  TItem extends { id?: number },
>(
  guardedState: PfdFunctionEditorState<TItem>,
  currentState: PfdFunctionEditorState<TItem>,
  confirmed: boolean,
): PfdFunctionEditorDiscardResolution<TItem> => {
  if (!confirmed || currentState !== guardedState) {
    return { allowClose: false, state: currentState };
  }

  return {
    allowClose: true,
    state: pfdSetFunctionEditorEditMode(currentState, false),
  };
};

export async function pfdConfirmFunctionEditorDiscard<
  TItem extends { id?: number },
>(
  getCurrentState: () => PfdFunctionEditorState<TItem>,
  confirm: () => Promise<boolean>,
): Promise<PfdFunctionEditorDiscardResolution<TItem>> {
  const guardedState = getCurrentState();
  const confirmed = await confirm();
  return pfdResolveFunctionEditorDiscard(
    guardedState,
    getCurrentState(),
    confirmed,
  );
}

export const pfdCreateFunctionCreateRequest = <
  TItem extends { id?: number },
  TPatch extends object = Partial<TItem>,
>(patch: TPatch): PfdFunctionEditorSaveRequest<TItem, TPatch> => ({
  kind: 'persist',
  operation: 'create',
  patch,
});

export const pfdCreateFunctionUpdateRequest = <
  TItem extends { id?: number },
  TPatch extends object = Partial<TItem>,
>(
  id: number,
  patch: TPatch,
): PfdFunctionEditorSaveRequest<TItem, TPatch> => ({
  kind: 'persist',
  operation: 'update',
  id,
  patch,
});

export const pfdCreateFunctionSynchronizeRequest = <TItem extends { id?: number }>(
  item: TItem & { id: number },
): PfdFunctionEditorSaveRequest<TItem> => ({
  kind: 'synchronize',
  reason: 'evaluation-adopted',
  item,
});

const pfdResetFunctionEditorBusy = <TItem extends { id?: number }>(
  state: PfdFunctionEditorState<TItem>,
): PfdFunctionEditorState<TItem> => pfdSetFunctionEditorBusy(state, false);

const pfdRejectFunctionEditorSave = <TItem extends { id?: number }>(
  state: PfdFunctionEditorState<TItem>,
  message: string,
): PfdFunctionEditorSaveResult<TItem> => ({
  kind: 'rejected',
  message,
  state: pfdResetFunctionEditorBusy(state),
});

const pfdRequirePersistedFunctionItem = <TItem extends { id?: number }>(
  item: (TItem & { _noChange?: boolean }) | null | undefined,
): (TItem & { id: number; _noChange?: boolean }) | null => {
  if (!item || typeof item.id !== 'number') return null;
  return item as TItem & { id: number; _noChange?: boolean };
};

export async function pfdExecuteFunctionEditorSave<
  TItem extends { id?: number },
  TPatch extends object,
>(
  state: PfdFunctionEditorState<TItem>,
  request: PfdFunctionEditorSaveRequest<TItem, TPatch>,
  persistence: PfdFunctionEditorPersistence<TItem, TPatch>,
): Promise<PfdFunctionEditorSaveResult<TItem>> {
  try {
    if (request.kind === 'synchronize') {
      const currentId = state.currentItem?.id;
      return {
        kind: 'synchronized',
        item: request.item,
        state: currentId === request.item.id
          ? pfdCompleteFunctionUpdate(state, request.item)
          : pfdResetFunctionEditorBusy(state),
      };
    }

    if (request.operation === 'create') {
      if (!state.isNew) {
        return pfdRejectFunctionEditorSave(state, '当前编辑会话不是新建模式');
      }

      const response = await persistence.create(request.patch);
      if (response.code !== 200) {
        return pfdRejectFunctionEditorSave(state, response.message || '创建失败');
      }

      const item = pfdRequirePersistedFunctionItem(response.data);
      if (!item) {
        return pfdRejectFunctionEditorSave(state, '创建成功响应缺少功能 ID');
      }

      return {
        kind: 'created',
        item,
        message: response.message,
        state: pfdCompleteFunctionCreate(item),
      };
    }

    const currentId = state.currentItem?.id;
    if (
      state.isNew
      || typeof currentId !== 'number'
      || currentId !== request.id
    ) {
      return pfdRejectFunctionEditorSave(state, '更新功能与当前打开的功能不一致');
    }

    const response = await persistence.update(request.id, request.patch);
    if (response.code !== 200) {
      return pfdRejectFunctionEditorSave(state, response.message || '更新失败');
    }

    const item = pfdRequirePersistedFunctionItem(response.data);
    if (!item) {
      return pfdRejectFunctionEditorSave(state, '更新成功响应缺少功能 ID');
    }
    if (item.id !== request.id) {
      return pfdRejectFunctionEditorSave(state, '更新响应与当前打开的功能不一致');
    }
    if (item._noChange) {
      return {
        kind: 'no-change',
        message: response.message,
        state: pfdCompleteFunctionNoChange(state),
      };
    }

    return {
      kind: 'updated',
      item,
      message: response.message,
      state: pfdCompleteFunctionUpdate(state, item),
    };
  } catch (error) {
    return {
      kind: 'failed',
      error,
      state: pfdResetFunctionEditorBusy(state),
    };
  }
}
