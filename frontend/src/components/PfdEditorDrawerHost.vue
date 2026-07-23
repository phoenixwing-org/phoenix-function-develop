<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
import { computed, type Component, useSlots } from 'vue';
import { ElDrawer } from 'element-plus';
import * as PfdPhoenixWing from 'phoenix-wing';

type PfdEditorDrawerMode = 'view' | 'create' | 'edit';
type PfdEditorDrawerSide = 'left' | 'right';

type PfdEditorDrawerCloseContext = {
  editorId?: string;
  pageId?: string;
  tabId?: string;
  resourceKey?: string | number;
  mode: PfdEditorDrawerMode;
  dirty: boolean;
};

type PfdEditorDrawerCloseGuard = (
  context: PfdEditorDrawerCloseContext,
) => boolean | Promise<boolean>;

const pfdOpen = defineModel<boolean>({ default: false });
const pfdSlots = useSlots();

const props = withDefaults(
  defineProps<{
    title?: string;
    ariaLabel?: string;
    editorId?: string;
    pageId?: string;
    tabId?: string;
    resourceKey?: string | number;
    mode?: PfdEditorDrawerMode;
    dirty?: boolean;
    busy?: boolean;
    size?: string | number;
    side?: PfdEditorDrawerSide;
    showHeader?: boolean;
    closeOnBackdrop?: boolean;
    closeOnEscape?: boolean;
    destroyOnClose?: boolean;
    guardClose?: PfdEditorDrawerCloseGuard;
  }>(),
  {
    title: '',
    ariaLabel: '编辑抽屉',
    mode: 'view',
    dirty: false,
    busy: false,
    size: '85%',
    side: 'right',
    showHeader: false,
    closeOnBackdrop: true,
    closeOnEscape: true,
    destroyOnClose: false,
  },
);

const emit = defineEmits<{
  opened: [];
  closed: [];
  closeBlocked: [context: PfdEditorDrawerCloseContext];
  guardError: [error: unknown, context: PfdEditorDrawerCloseContext];
}>();

const pfdWingEditorDrawerHost = Reflect.get(
  PfdPhoenixWing,
  'PnwEditorDrawerHost',
) as Component | undefined;
const pfdUsesWingHost = Boolean(pfdWingEditorDrawerHost);
const pfdLegacyDirection = computed(() => (props.side === 'left' ? 'ltr' : 'rtl'));
const pfdLegacyHasHeader = computed(() => props.showHeader || Boolean(pfdSlots.header));

function pfdCloseContext(): PfdEditorDrawerCloseContext {
  return {
    editorId: props.editorId,
    pageId: props.pageId,
    tabId: props.tabId,
    resourceKey: props.resourceKey,
    mode: props.mode,
    dirty: props.dirty,
  };
}

async function pfdBeforeLegacyClose(done: () => void) {
  const context = pfdCloseContext();
  if (!context.dirty || !props.guardClose) {
    done();
    return;
  }

  try {
    if (await props.guardClose(context)) {
      done();
      return;
    }
    emit('closeBlocked', context);
  } catch (error) {
    emit('guardError', error, context);
  }
}

function pfdForwardGuardError(error: unknown, context: PfdEditorDrawerCloseContext) {
  emit('guardError', error, context);
}
</script>

<template>
  <component
    :is="pfdWingEditorDrawerHost"
    v-if="pfdUsesWingHost"
    v-model="pfdOpen"
    class="pfd-editor-drawer-host"
    data-pfd-editor-host-source="wing"
    :title="title"
    :aria-label="ariaLabel"
    :editor-id="editorId"
    :page-id="pageId"
    :tab-id="tabId"
    :resource-key="resourceKey"
    :mode="mode"
    :dirty="dirty"
    :busy="busy"
    :size="size"
    :side="side"
    :show-header="showHeader"
    :close-on-backdrop="closeOnBackdrop"
    :close-on-escape="closeOnEscape"
    :destroy-on-close="destroyOnClose"
    :guard-close="guardClose"
    @opened="emit('opened')"
    @closed="emit('closed')"
    @close-blocked="emit('closeBlocked', $event)"
    @guard-error="pfdForwardGuardError"
  >
    <template v-if="$slots.header" #header>
      <slot name="header" />
    </template>
    <template v-if="$slots.toolbar" #toolbar>
      <slot name="toolbar" />
    </template>
    <slot />
    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </component>

  <ElDrawer
    v-else
    v-model="pfdOpen"
    class="pfd-editor-drawer-host"
    data-pfd-editor-host-source="registry-fallback"
    :title="title"
    :aria-label="ariaLabel"
    :size="size"
    :direction="pfdLegacyDirection"
    :with-header="pfdLegacyHasHeader"
    :close-on-click-modal="closeOnBackdrop"
    :close-on-press-escape="closeOnEscape"
    :destroy-on-close="destroyOnClose"
    :before-close="pfdBeforeLegacyClose"
    @opened="emit('opened')"
    @closed="emit('closed')"
  >
    <template v-if="pfdLegacyHasHeader" #header>
      <slot name="header">
        <span>{{ title }}</span>
      </slot>
    </template>
    <slot />
    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </ElDrawer>
</template>
