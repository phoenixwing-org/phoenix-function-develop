// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { computed, shallowRef } from 'vue';
import { ElMessageBox } from 'element-plus';
import type { PnwEditorDrawerCloseContext } from 'phoenix-wing';
import { dataApi, type FunctionItem } from '../api/data';
import { useFunctionStore } from '../stores/functionStore';
import { useOutputStore } from '../stores/outputStore';
import { message } from '../utils/message';
import {
  pfdCloseFunctionEditor,
  pfdConfirmFunctionEditorDiscard,
  pfdCreateFunctionEditorState,
  pfdExecuteFunctionEditorSave,
  pfdOpenFunctionCreate,
  pfdOpenFunctionEdit,
  pfdOpenFunctionView,
  pfdSetFunctionEditorBusy,
  pfdSetFunctionEditorDirty,
  pfdSetFunctionEditorEditMode,
  pfdSetFunctionEditorVisible,
  type PfdFunctionEditorPersistence,
  type PfdFunctionEditorSaveRequest,
  type PfdFunctionEditorState,
} from '../domain/PfdFunctionEditor';

export type PfdFunctionEditorRequest = PfdFunctionEditorSaveRequest<
  FunctionItem,
  Partial<FunctionItem>
>;

export type PfdFunctionEditorControllerDependencies = {
  persistence: PfdFunctionEditorPersistence<FunctionItem, Partial<FunctionItem>>;
  updateCache: (item: FunctionItem) => void;
  refresh: () => Promise<void> | void;
  confirmDiscard: (context?: PnwEditorDrawerCloseContext) => Promise<boolean>;
  notify: {
    success: (text: string) => unknown;
    error: (text: string) => unknown;
    warning: (text: string) => unknown;
    info: (text: string) => unknown;
  };
  output: (
    text: string,
    type?: 'success' | 'error' | 'warning' | 'info',
  ) => void;
  sourceLabel: string;
};

const pfdErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error !== 'object' || error === null) return fallback;

  const response = Reflect.get(error, 'response');
  if (typeof response === 'object' && response !== null) {
    const data = Reflect.get(response, 'data');
    if (typeof data === 'object' && data !== null) {
      const responseMessage = Reflect.get(data, 'message');
      if (typeof responseMessage === 'string' && responseMessage) {
        return responseMessage;
      }
    }
  }

  return fallback;
};

export function pfdCreateFunctionEditorController(
  dependencies: PfdFunctionEditorControllerDependencies,
) {
  const state = shallowRef<PfdFunctionEditorState<FunctionItem>>(
    pfdCreateFunctionEditorState<FunctionItem>(),
  );
  const drawerSize = '85%';

  const drawerVisible = computed({
    get: () => state.value.visible,
    set: (visible: boolean) => {
      if (state.value.busy) return;
      state.value = visible
        ? pfdSetFunctionEditorVisible(state.value, true)
        : pfdCloseFunctionEditor<FunctionItem>();
    },
  });
  const drawerEditMode = computed({
    get: () => state.value.editMode,
    set: (editMode: boolean) => {
      if (state.value.busy) return;
      state.value = pfdSetFunctionEditorEditMode(state.value, editMode);
    },
  });
  const drawerIsNew = computed(() => state.value.isNew);
  const drawerDirty = computed(() => state.value.dirty);
  const drawerBusy = computed(() => state.value.busy);
  const currentFunction = computed(() => state.value.currentItem);

  const pfdRefreshAfterSave = async () => {
    try {
      await dependencies.refresh();
    } catch (error) {
      dependencies.output(
        `⚠️ [${dependencies.sourceLabel}] 数据已保存，但刷新失败: ${pfdErrorMessage(error, '未知错误')}`,
        'warning',
      );
      dependencies.notify.warning('数据已保存，但后台刷新失败；当前显示保存返回数据');
    }
  };

  const handleViewDetail = (item: FunctionItem) => {
    if (state.value.busy) return;
    state.value = pfdOpenFunctionView(item);
  };

  const handleEdit = (item: FunctionItem) => {
    if (state.value.busy) return;
    state.value = pfdOpenFunctionEdit(item);
  };

  const handleAdd = () => {
    if (state.value.busy) return;
    state.value = pfdOpenFunctionCreate<FunctionItem>();
  };

  const handleDrawerCloseGuard = async (
    context?: PnwEditorDrawerCloseContext,
  ): Promise<boolean> => {
    if (state.value.busy) return false;
    if (!state.value.dirty) return true;

    const resolution = await pfdConfirmFunctionEditorDiscard(
      () => state.value,
      () => dependencies.confirmDiscard(context),
    );
    state.value = resolution.state;
    return resolution.allowClose;
  };

  const handleDetailSave = async (request: PfdFunctionEditorRequest) => {
    if (state.value.busy) return;

    const operationLabel = request.kind === 'synchronize'
      ? '同步'
      : request.operation === 'create' ? '创建' : '更新';
    state.value = pfdSetFunctionEditorBusy(state.value, true);
    const result = await pfdExecuteFunctionEditorSave(
      state.value,
      request,
      dependencies.persistence,
    );
    state.value = result.state;

    if (
      result.kind === 'created'
      || result.kind === 'updated'
      || result.kind === 'synchronized'
    ) {
      dependencies.updateCache(result.item);

      if (result.kind === 'created') {
        dependencies.output(
          `新建功能成功: ID ${result.item.id}, 名称: ${result.item.function}`,
          'success',
        );
        dependencies.notify.success(`创建成功，ID: ${result.item.id}`);
      } else if (result.kind === 'updated') {
        dependencies.output(
          `更新功能成功: ID ${result.item.id}, 名称: ${result.item.function}`,
          'success',
        );
        dependencies.notify.success(result.message || '更新成功');
      }

      await pfdRefreshAfterSave();
      return;
    }

    if (result.kind === 'no-change') {
      dependencies.output('数据与数据库一致，无需更新', 'info');
      dependencies.notify.info(result.message || '数据与数据库一致，无需更新');
      return;
    }

    if (result.kind === 'rejected') {
      dependencies.notify.error(result.message);
      return;
    }

    if (result.kind !== 'failed') return;

    const errorText = pfdErrorMessage(result.error, `${operationLabel}失败`);
    dependencies.output(
      `❌ [${dependencies.sourceLabel}] ${operationLabel}失败: ${errorText}`,
      'error',
    );
    dependencies.notify.error(errorText);
    console.error(`${operationLabel}功能失败:`, result.error);
  };

  const handleDetailClose = () => {
    if (state.value.busy) return;
    state.value = pfdCloseFunctionEditor<FunctionItem>();
  };

  const handleDetailDirtyChange = (dirty: boolean) => {
    if (state.value.busy) return;
    state.value = pfdSetFunctionEditorDirty(state.value, dirty);
  };

  return {
    state,
    drawerVisible,
    drawerEditMode,
    drawerIsNew,
    drawerDirty,
    drawerBusy,
    currentFunction,
    drawerSize,
    handleViewDetail,
    handleEdit,
    handleAdd,
    handleDrawerCloseGuard,
    handleDetailSave,
    handleDetailClose,
    handleDetailDirtyChange,
  };
}

export function pfdUseFunctionEditorController(
  refresh: () => Promise<void> | void,
  sourceLabel = '功能列表编辑',
) {
  const functionStore = useFunctionStore();
  const outputStore = useOutputStore();

  return pfdCreateFunctionEditorController({
    persistence: {
      create: async patch => (await dataApi.createFunction(patch)).data,
      update: async (id, patch) => (await dataApi.updateFunction(id, patch)).data,
    },
    updateCache: item => functionStore.updateFunctionInCache(item),
    refresh,
    confirmDiscard: async () => {
      try {
        await ElMessageBox.confirm('编辑内容未保存，确定要关闭吗？', '提示', {
          type: 'warning',
        });
        return true;
      } catch {
        return false;
      }
    },
    notify: message,
    output: (text, type) => outputStore.addOutput(text, type),
    sourceLabel,
  });
}
