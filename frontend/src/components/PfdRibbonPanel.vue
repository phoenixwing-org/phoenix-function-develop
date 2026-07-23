<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
import { ref } from 'vue';
import type { Component } from 'vue';
import PnwRibbonGroup from 'phoenix-wing/layout/PnwRibbonGroup.vue';
import PnwRibbonShell from 'phoenix-wing/layout/PnwRibbonShell.vue';

export type PfdRibbonItem = {
  pageId: string;
  label: string;
  icon: Component;
  active: boolean;
  disabled: boolean;
  title: string;
};

export type PfdRibbonGroup = {
  id: string;
  label: string;
  items: PfdRibbonItem[];
};

defineProps<{
  groups: PfdRibbonGroup[];
}>();

const emit = defineEmits<{
  open: [pageId: string];
}>();

const pfdRibbonLayout = ref<'stacked' | 'inline'>('stacked');
</script>

<template>
  <PnwRibbonShell
    v-if="groups.length > 0"
    v-model:layout="pfdRibbonLayout"
    class="pfd-ribbon-panel"
  >
    <section v-for="group in groups" :key="group.id" class="pfd-ribbon-section">
      <PnwRibbonGroup
        class="pfd-ribbon-group"
        :label="group.label"
        :items="group.items"
        :layout="pfdRibbonLayout"
        @open="emit('open', $event)"
      />
      <div class="pfd-ribbon-group-label">{{ group.label }}</div>
    </section>
  </PnwRibbonShell>
</template>

<style scoped>
.pfd-ribbon-panel {
  --border: #d7deea;
  --text: #263247;
  --ribbon-group-divider: #dde3ec;
  --ribbon-btn-hover: rgba(37, 99, 235, 0.08);
  --phoenix-wps-accent: #2563eb;
  flex: 0 0 76px;
  min-height: 76px;
  max-height: 76px;
  background: linear-gradient(180deg, #ffffff 0%, #f8faff 100%);
  box-shadow: 0 2px 5px rgba(15, 23, 42, 0.05);
  z-index: 2;
}

.pfd-ribbon-panel.inline {
  flex-basis: 44px;
  min-height: 44px;
  max-height: 44px;
}

.pfd-ribbon-section {
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  min-width: 0;
  border-right: 1px solid var(--ribbon-group-divider);
}

.pfd-ribbon-group {
  flex: 1 1 auto;
  border-right: 0;
  padding: 0 7px;
}

.pfd-ribbon-group-label {
  flex: 0 0 16px;
  height: 16px;
  color: #7a879a;
  font-size: 10px;
  line-height: 16px;
  text-align: center;
  white-space: nowrap;
}

.pfd-ribbon-panel.inline .pfd-ribbon-section {
  flex-direction: row;
  align-items: stretch;
}

.pfd-ribbon-panel.inline .pfd-ribbon-group-label {
  display: none;
}

.pfd-ribbon-panel :deep(.pnw-ribbon-layout-toggle) {
  box-sizing: border-box;
  width: 28px;
  height: 28px;
  margin: auto 6px;
  padding: 0;
  font: inherit;
}

.pfd-ribbon-panel :deep(.pnw-ribbon-layout-toggle svg) {
  display: block;
  flex: 0 0 14px;
  width: 14px;
  height: 14px;
  overflow: visible;
}

.pfd-ribbon-panel :deep(.pnw-ribbon-layout-toggle:focus) {
  outline: none;
}

.pfd-ribbon-panel :deep(.pnw-ribbon-layout-toggle:focus-visible) {
  outline: 2px solid #2563eb;
  outline-offset: 1px;
}
</style>
