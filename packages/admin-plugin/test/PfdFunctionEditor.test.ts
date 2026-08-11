// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdCloseFunctionEditor,
  pfdConfirmFunctionEditorDiscard,
  pfdCompleteFunctionCreate,
  pfdCompleteFunctionNoChange,
  pfdCompleteFunctionUpdate,
  pfdCreateFunctionEditorState,
  pfdCreateFunctionCreateRequest,
  pfdCreateFunctionSynchronizeRequest,
  pfdCreateFunctionUpdateRequest,
  pfdExecuteFunctionEditorSave,
  pfdHasFunctionEditorChanges,
  pfdOpenFunctionCreate,
  pfdOpenFunctionEdit,
  pfdOpenFunctionView,
  pfdSetFunctionEditorEditMode,
  pfdSetFunctionEditorBusy,
  pfdSetFunctionEditorDirty,
  pfdSetFunctionEditorVisible,
} from '../vue/phoenix-function-develop/domain/PfdFunctionEditor.ts';

type PfdEditorItem = {
  id?: number;
  function: string;
};

const PfdItem: PfdEditorItem & { id: number } = { id: 7, function: '参数化建模' };

test('PfdFunctionEditor：初始和关闭状态完全清空', () => {
  assert.deepEqual(pfdCreateFunctionEditorState<PfdEditorItem>(), {
    visible: false,
    editMode: false,
    isNew: false,
    dirty: false,
    busy: false,
    currentItem: null,
  });
  assert.deepEqual(
    pfdCloseFunctionEditor<PfdEditorItem>(),
    pfdCreateFunctionEditorState<PfdEditorItem>(),
  );
});

test('PfdFunctionEditor：查看和编辑入口复制记录而不直接编辑列表对象', () => {
  const viewState = pfdOpenFunctionView(PfdItem);
  const editState = pfdOpenFunctionEdit(PfdItem);

  assert.deepEqual(viewState, {
    visible: true,
    editMode: false,
    isNew: false,
    dirty: false,
    busy: false,
    currentItem: PfdItem,
  });
  assert.deepEqual(editState, {
    visible: true,
    editMode: true,
    isNew: false,
    dirty: false,
    busy: false,
    currentItem: PfdItem,
  });
  assert.notEqual(viewState.currentItem, PfdItem);
  assert.notEqual(editState.currentItem, PfdItem);
});

test('PfdFunctionEditor：新建入口打开未保存的空白编辑会话', () => {
  assert.deepEqual(pfdOpenFunctionCreate<PfdEditorItem>(), {
    visible: true,
    editMode: true,
    isNew: true,
    dirty: true,
    busy: false,
    currentItem: null,
  });
});

test('PfdFunctionEditor：Wing v-model 与关闭守卫只更新对应状态', () => {
  const creating = pfdOpenFunctionCreate<PfdEditorItem>();
  const hidden = pfdSetFunctionEditorVisible(creating, false);
  const confirmed = pfdSetFunctionEditorEditMode(hidden, false);

  assert.deepEqual(hidden, { ...creating, visible: false });
  assert.deepEqual(confirmed, { ...hidden, editMode: false, dirty: false });
  assert.equal(confirmed.isNew, true);
});

test('PfdFunctionEditor：关闭确认只作用于发起确认时的编辑会话', async () => {
  const guardedState = pfdSetFunctionEditorDirty(
    pfdOpenFunctionEdit(PfdItem),
    true,
  );
  let currentState = guardedState;
  const confirmed = await pfdConfirmFunctionEditorDiscard(
    () => currentState,
    async () => true,
  );
  const cancelled = await pfdConfirmFunctionEditorDiscard(
    () => currentState,
    async () => false,
  );

  let resolveConfirmation: (confirmed: boolean) => void = () => undefined;
  const confirmation = new Promise<boolean>(resolve => {
    resolveConfirmation = resolve;
  });
  const pendingConfirmation = pfdConfirmFunctionEditorDiscard(
    () => currentState,
    () => confirmation,
  );
  const newerState = pfdOpenFunctionEdit({ id: 8, function: '新会话' });
  currentState = newerState;
  resolveConfirmation(true);
  const staleConfirmation = await pendingConfirmation;

  currentState = guardedState;
  let resolveDirtyConfirmation: (confirmed: boolean) => void = () => undefined;
  const dirtyConfirmation = new Promise<boolean>(resolve => {
    resolveDirtyConfirmation = resolve;
  });
  const pendingDirtyConfirmation = pfdConfirmFunctionEditorDiscard(
    () => currentState,
    () => dirtyConfirmation,
  );
  const revertedState = pfdSetFunctionEditorDirty(currentState, false);
  currentState = revertedState;
  resolveDirtyConfirmation(true);
  const changedDirtyConfirmation = await pendingDirtyConfirmation;

  assert.equal(confirmed.allowClose, true);
  assert.equal(confirmed.state.editMode, false);
  assert.equal(confirmed.state.dirty, false);
  assert.deepEqual(confirmed.state.currentItem, PfdItem);
  assert.deepEqual(cancelled, { allowClose: false, state: guardedState });
  assert.deepEqual(staleConfirmation, {
    allowClose: false,
    state: newerState,
  });
  assert.equal(staleConfirmation.state, newerState);
  assert.deepEqual(changedDirtyConfirmation, {
    allowClose: false,
    state: revertedState,
  });
});

test('PfdFunctionEditor：忙碌状态独立切换并保留编辑现场', () => {
  const editing = pfdOpenFunctionEdit(PfdItem);
  const busy = pfdSetFunctionEditorBusy(editing, true);
  assert.deepEqual(busy, { ...editing, busy: true });
});

test('PfdFunctionEditor：脏状态只在编辑会话中生效并随退出清空', () => {
  const editing = pfdOpenFunctionEdit(PfdItem);
  const dirty = pfdSetFunctionEditorDirty(editing, true);
  const clean = pfdSetFunctionEditorEditMode(dirty, false);
  const viewing = pfdSetFunctionEditorDirty(pfdOpenFunctionView(PfdItem), true);

  assert.equal(editing.dirty, false);
  assert.equal(dirty.dirty, true);
  assert.equal(pfdSetFunctionEditorDirty(dirty, true), dirty);
  assert.equal(clean.dirty, false);
  assert.equal(viewing.dirty, false);
});

test('PfdFunctionEditor：真实变更忽略只读字段与空追加字段', () => {
  const options = {
    isNew: false,
    editMode: true,
    excludeFields: ['id', 'personMonths'],
    isValueChanged: (originalValue: unknown, currentValue: unknown) =>
      JSON.stringify(originalValue) !== JSON.stringify(currentValue),
  };
  const original = {
    id: 7,
    function: '参数化建模',
    phase: null,
    personMonths: 12,
    attributes: { level: 1 },
  };

  assert.equal(
    pfdHasFunctionEditorChanges(
      original,
      {
        ...original,
        personMonths: 18,
      },
      options,
    ),
    false,
  );
  assert.equal(
    pfdHasFunctionEditorChanges(
      original,
      { ...original, attributes: { level: 2 } },
      options,
    ),
    true,
  );
  assert.equal(
    pfdHasFunctionEditorChanges(original, { ...original, remark: '' }, options),
    false,
  );
  assert.equal(
    pfdHasFunctionEditorChanges(original, { ...original, remark: '补充' }, options),
    true,
  );
  assert.equal(
    pfdHasFunctionEditorChanges(null, {}, { ...options, isNew: true }),
    true,
  );
  assert.equal(
    pfdHasFunctionEditorChanges(
      original,
      { ...original, function: '新名称' },
      { ...options, editMode: false },
    ),
    false,
  );
});

test('PfdFunctionEditor：新建成功关闭抽屉但保留后端返回记录', () => {
  assert.deepEqual(pfdCompleteFunctionCreate(PfdItem), {
    visible: false,
    editMode: false,
    isNew: false,
    dirty: false,
    busy: false,
    currentItem: PfdItem,
  });
});

test('PfdFunctionEditor：更新或外部同步成功保持抽屉并回到查看态', () => {
  const editing = pfdOpenFunctionEdit({ id: 7, function: '旧名称' });
  const completed = pfdCompleteFunctionUpdate(editing, PfdItem);

  assert.deepEqual(completed, {
    visible: true,
    editMode: false,
    isNew: false,
    dirty: false,
    busy: false,
    currentItem: PfdItem,
  });
});

test('PfdFunctionEditor：无变化仅退出编辑态并保留当前记录', () => {
  const editing = pfdOpenFunctionEdit(PfdItem);
  assert.deepEqual(pfdCompleteFunctionNoChange(editing), {
    ...editing,
    editMode: false,
    isNew: false,
  });
});

test('PfdFunctionEditor：保存协议显式区分持久化补丁与已保存实体', () => {
  assert.deepEqual(
    pfdCreateFunctionCreateRequest<PfdEditorItem>({ function: '新名称' }),
    { kind: 'persist', operation: 'create', patch: { function: '新名称' } },
  );
  assert.deepEqual(
    pfdCreateFunctionUpdateRequest<PfdEditorItem>(7, { function: '新名称' }),
    { kind: 'persist', operation: 'update', id: 7, patch: { function: '新名称' } },
  );
  assert.deepEqual(
    pfdCreateFunctionSynchronizeRequest(PfdItem),
    { kind: 'synchronize', reason: 'evaluation-adopted', item: PfdItem },
  );
});

test('PfdFunctionEditor：创建指令只调用一次创建接口', async () => {
  let createCount = 0;
  let updateCount = 0;
  const result = await pfdExecuteFunctionEditorSave(
    pfdSetFunctionEditorBusy(
      pfdSetFunctionEditorDirty(pfdOpenFunctionCreate<PfdEditorItem>(), true),
      true,
    ),
    pfdCreateFunctionCreateRequest<PfdEditorItem>({ function: '新功能' }),
    {
      create: async patch => {
        createCount += 1;
        return { code: 200, data: { id: 8, function: patch.function ?? '' } };
      },
      update: async () => {
        updateCount += 1;
        return { code: 200, data: PfdItem };
      },
    },
  );

  assert.equal(createCount, 1);
  assert.equal(updateCount, 0);
  assert.equal(result.kind, 'created');
  assert.deepEqual(result.state, pfdCompleteFunctionCreate({ id: 8, function: '新功能' }));
});

test('PfdFunctionEditor：带 ID 和多个字段的更新补丁仍恰好更新一次', async () => {
  let createCount = 0;
  let updateCount = 0;
  const patch = {
    id: 7,
    function: '新名称',
    clientGroup: '基础能力',
    tag: '核心',
  };
  const result = await pfdExecuteFunctionEditorSave(
    pfdSetFunctionEditorBusy(
      pfdSetFunctionEditorDirty(pfdOpenFunctionEdit(PfdItem), true),
      true,
    ),
    pfdCreateFunctionUpdateRequest<PfdEditorItem, typeof patch>(7, patch),
    {
      create: async () => {
        createCount += 1;
        return { code: 200, data: PfdItem };
      },
      update: async (id, receivedPatch) => {
        updateCount += 1;
        assert.equal(id, 7);
        assert.deepEqual(receivedPatch, patch);
        return { code: 200, data: { id, function: receivedPatch.function } };
      },
    },
  );

  assert.equal(createCount, 0);
  assert.equal(updateCount, 1);
  assert.equal(result.kind, 'updated');
});

test('PfdFunctionEditor：已保存实体同步时不调用任何持久化接口', async () => {
  let createCount = 0;
  let updateCount = 0;
  const synchronizedItem = { id: 7, function: '极简实体' };
  const result = await pfdExecuteFunctionEditorSave(
    pfdSetFunctionEditorBusy(pfdOpenFunctionView(PfdItem), true),
    pfdCreateFunctionSynchronizeRequest(synchronizedItem),
    {
      create: async () => {
        createCount += 1;
        return { code: 200, data: synchronizedItem };
      },
      update: async () => {
        updateCount += 1;
        return { code: 200, data: synchronizedItem };
      },
    },
  );

  assert.equal(createCount, 0);
  assert.equal(updateCount, 0);
  assert.equal(result.kind, 'synchronized');
  assert.deepEqual(result.state.currentItem, synchronizedItem);
});

test('PfdFunctionEditor：过期同步只更新外部缓存语义而不覆盖当前编辑对象', async () => {
  let updateCount = 0;
  const currentItem = { id: 7, function: '当前功能' };
  const staleResult = { id: 99, function: '后台完成的其他功能' };
  const result = await pfdExecuteFunctionEditorSave(
    pfdSetFunctionEditorBusy(pfdOpenFunctionView(currentItem), true),
    pfdCreateFunctionSynchronizeRequest(staleResult),
    {
      create: async () => ({ code: 200, data: staleResult }),
      update: async () => {
        updateCount += 1;
        return { code: 200, data: staleResult };
      },
    },
  );

  assert.equal(updateCount, 0);
  assert.equal(result.kind, 'synchronized');
  assert.deepEqual(result.state.currentItem, currentItem);
  assert.equal(result.state.busy, false);
});

test('PfdFunctionEditor：不匹配 ID 在调用接口前被拒绝', async () => {
  let updateCount = 0;
  const result = await pfdExecuteFunctionEditorSave(
    pfdSetFunctionEditorBusy(
      pfdSetFunctionEditorDirty(pfdOpenFunctionEdit(PfdItem), true),
      true,
    ),
    pfdCreateFunctionUpdateRequest<PfdEditorItem>(99, { function: '错误目标' }),
    {
      create: async () => ({ code: 200, data: PfdItem }),
      update: async () => {
        updateCount += 1;
        return { code: 200, data: PfdItem };
      },
    },
  );

  assert.equal(updateCount, 0);
  assert.equal(result.kind, 'rejected');
  assert.equal(result.state.busy, false);
  assert.equal(result.state.dirty, true);
});

test('PfdFunctionEditor：无变化和异常都保留编辑现场并解除忙碌', async () => {
  const editing = pfdSetFunctionEditorBusy(
    pfdSetFunctionEditorDirty(pfdOpenFunctionEdit(PfdItem), true),
    true,
  );
  const noChange = await pfdExecuteFunctionEditorSave(
    editing,
    pfdCreateFunctionUpdateRequest<PfdEditorItem>(7, { function: PfdItem.function }),
    {
      create: async () => ({ code: 500 }),
      update: async () => ({
        code: 200,
        message: '无需更新',
        data: { ...PfdItem, _noChange: true },
      }),
    },
  );
  const failed = await pfdExecuteFunctionEditorSave(
    editing,
    pfdCreateFunctionUpdateRequest<PfdEditorItem>(7, { function: '失败更新' }),
    {
      create: async () => ({ code: 500 }),
      update: async () => {
        throw new Error('网络失败');
      },
    },
  );

  assert.equal(noChange.kind, 'no-change');
  assert.deepEqual(noChange.state.currentItem, PfdItem);
  assert.equal(noChange.state.editMode, false);
  assert.equal(noChange.state.dirty, false);
  assert.equal(failed.kind, 'failed');
  assert.deepEqual(failed.state, { ...editing, busy: false });
  assert.equal(failed.state.dirty, true);
});
