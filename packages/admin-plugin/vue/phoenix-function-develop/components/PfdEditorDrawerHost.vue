<script setup lang="ts">
import { PnwEditorDrawerHost } from 'phoenix-wing';

const pfdOpen = defineModel<boolean>({ default: false });
withDefaults(defineProps<{ editorId?: string; pageId?: string; resourceKey?: string | number; mode?: 'view' | 'edit' | 'create'; dirty?: boolean; busy?: boolean; size?: string | number; guardClose?: () => boolean | Promise<boolean> }>(), { editorId: '', pageId: '', resourceKey: '', mode: 'view', dirty: false, busy: false, size: '85%' });
</script>

<template>
  <PnwEditorDrawerHost v-model="pfdOpen" class="pfd-editor-drawer-host" :editor-id="editorId" :page-id="pageId" :resource-key="resourceKey" :mode="mode" :dirty="dirty" :busy="busy" :size="size" :show-header="false" :guard-close="guardClose">
    <slot />
  </PnwEditorDrawerHost>
</template>

<style>
/* Wing legacy drawer aliases consume Host semantic tokens; no product theme state or fixed palette. */
.pfd-editor-drawer-host {
  --page-bg: var(--el-bg-color);
  --panel-head-bg: var(--el-fill-color-light);
  --border: var(--el-border-color);
  --text: var(--el-text-color-primary);
}
</style>
