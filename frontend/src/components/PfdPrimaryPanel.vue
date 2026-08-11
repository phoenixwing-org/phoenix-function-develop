<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
import { computed } from 'vue';

export type PfdPrimaryPage = {
  id: string;
  label: string;
};

const props = withDefaults(defineProps<{
  pages: PfdPrimaryPage[];
  activePageId: string;
}>(), {});

const pfdActivePage = computed(() =>
  props.pages.find((page) => page.id === props.activePageId),
);

const pfdPrimaryTitle = computed(() =>
  pfdActivePage.value ? `${pfdActivePage.value.label} Primary` : 'Primary',
);

</script>

<template>
  <section
    id="pfd-primary-panel"
    class="pfd-primary-panel"
    aria-label="当前页面 Primary"
  >
    <header class="pfd-primary-head">{{ pfdPrimaryTitle }}</header>
    <div class="pfd-primary-content">
      <div
        v-if="!activePageId"
        class="pfd-primary-empty"
      >
        请先从 Ribbon 选择功能页面。
      </div>
      <div
        v-for="page in pages"
        :id="`pfd-primary-${page.id}`"
        :key="page.id"
        v-show="activePageId === page.id"
        class="pfd-primary-target"
        :data-empty-text="`${page.label} 暂无可常驻的 Primary 内容`"
      />
    </div>
  </section>
</template>

<style scoped>
.pfd-primary-panel {
  --sidebar-bg: var(--pfd-workbench-bg, #f8fafc);
  --panel-head-bg: var(--pfd-workbench-surface, #f1f5f9);
  --border: var(--pfd-workbench-border, #d7deea);
  --border-strong: var(--pfd-workbench-border, #c5cfdd);
  --muted: var(--pfd-workbench-muted, #64748b);
  --text: var(--pfd-workbench-text, #253047);
  box-sizing: border-box;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--sidebar-bg);
}

.pfd-primary-head {
  display: flex;
  flex: 0 0 36px;
  align-items: center;
  box-sizing: border-box;
  min-height: 36px;
  padding: 0 12px;
  color: var(--text);
  background: var(--panel-head-bg);
  border-bottom: 1px solid var(--border);
  font-size: 13px;
  font-weight: 650;
}

.pfd-primary-content {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow: auto;
}

.pfd-primary-target {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 100%;
  color: var(--text);
  font-size: 13px;
}

.pfd-primary-target :deep(.attributes-panel) {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 0;
}

.pfd-primary-target :deep(.filter-control-group) {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: start;
  gap: 4px 8px;
  margin: 0 0 8px;
}

.pfd-primary-target :deep(.filter-control-label) {
  min-width: 0;
  margin: 0;
  padding-top: 7px;
  line-height: 18px;
  overflow-wrap: anywhere;
}

.pfd-primary-target :deep(.filter-control-group > :not(.filter-control-label)) {
  min-width: 0;
}

.pfd-primary-target :deep(.filter-control-group > .filter-select),
.pfd-primary-target :deep(.filter-control-group > .el-select),
.pfd-primary-target :deep(.filter-control-group > .el-checkbox-group),
.pfd-primary-target :deep(.filter-control-group > .el-radio-group),
.pfd-primary-target :deep(.filter-control-group > .pfd-primary-field-control) {
  width: 100%;
  min-width: 0;
}

.pfd-primary-target :deep(.filter-control-group .el-checkbox-group),
.pfd-primary-target :deep(.filter-control-group .el-radio-group) {
  flex-wrap: wrap;
}

.pfd-primary-target :deep(.el-divider--horizontal) {
  margin: 12px 0;
}

.pfd-primary-target:empty::after,
.pfd-primary-empty {
  display: grid;
  min-height: 180px;
  padding: 20px;
  place-items: center;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
}

.pfd-primary-target:empty::after {
  content: attr(data-empty-text);
}

.pfd-primary-target :deep(h3) {
  margin: 0 0 10px;
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
}

</style>
