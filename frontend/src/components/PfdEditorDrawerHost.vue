<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
import {
  PnwEditorDrawerHost,
  type PnwEditorDrawerCloseContext,
  type PnwEditorDrawerCloseGuard,
  type PnwEditorDrawerMode,
  type PnwEditorDrawerSide,
} from 'phoenix-wing';

const pfdOpen = defineModel<boolean>({ default: false });

withDefaults(
  defineProps<{
    title?: string;
    ariaLabel?: string;
    editorId?: string;
    pageId?: string;
    tabId?: string;
    resourceKey?: string | number;
    mode?: PnwEditorDrawerMode;
    dirty?: boolean;
    busy?: boolean;
    size?: string | number;
    side?: PnwEditorDrawerSide;
    showHeader?: boolean;
    closeOnBackdrop?: boolean;
    closeOnEscape?: boolean;
    destroyOnClose?: boolean;
    guardClose?: PnwEditorDrawerCloseGuard;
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
  closeBlocked: [context: PnwEditorDrawerCloseContext];
  guardError: [error: unknown, context: PnwEditorDrawerCloseContext];
}>();

function pfdForwardGuardError(error: unknown, context: PnwEditorDrawerCloseContext) {
  emit('guardError', error, context);
}
</script>

<template>
  <PnwEditorDrawerHost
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
  </PnwEditorDrawerHost>
</template>
