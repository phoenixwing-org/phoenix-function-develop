<script setup lang="ts">
import { PnwEditorDrawerHost } from 'phoenix-wing';

const pfdOpen = defineModel<boolean>({ default: false });
withDefaults(defineProps<{ editorId?: string; pageId?: string; resourceKey?: string | number; mode?: 'view' | 'edit' | 'create'; dirty?: boolean; busy?: boolean; size?: string | number; guardClose?: () => boolean | Promise<boolean> }>(), { editorId: '', pageId: '', resourceKey: '', mode: 'view', dirty: false, busy: false, size: '85%' });
</script>

<template>
  <PnwEditorDrawerHost v-model="pfdOpen" :editor-id="editorId" :page-id="pageId" :resource-key="resourceKey" :mode="mode" :dirty="dirty" :busy="busy" :size="size" :show-header="false" :guard-close="guardClose">
    <slot />
  </PnwEditorDrawerHost>
</template>
