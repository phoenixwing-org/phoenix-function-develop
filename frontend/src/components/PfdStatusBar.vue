<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
import PfdPanelToggleIcon from './PfdPanelToggleIcon.vue';

defineProps<{
  pageLabel: string;
  primaryOpen: boolean;
  bottomOpen: boolean;
  logCount: number;
  modificationCount: number;
}>();

const emit = defineEmits<{
  togglePrimary: [];
  toggleBottom: [];
}>();
</script>

<template>
  <footer class="pfd-status-bar">
    <span class="pfd-status-main">
      【{{ pageLabel || '工作台' }}】
      <span v-if="modificationCount > 0" class="pfd-status-dirty">
        {{ modificationCount }} 项未保存
      </span>
      <span v-else>就绪</span>
    </span>

    <span class="pfd-status-log-count">运行记录 {{ logCount }}</span>

    <div class="pfd-status-toggles" role="group" aria-label="工作台布局">
      <button
        type="button"
        class="pfd-status-toggle"
        :class="{ active: primaryOpen }"
        :title="primaryOpen ? '收起左侧 Primary' : '展开左侧 Primary'"
        :aria-label="primaryOpen ? '收起左侧 Primary' : '展开左侧 Primary'"
        :aria-pressed="primaryOpen"
        @click="emit('togglePrimary')"
      >
        <PfdPanelToggleIcon side="left" :active="primaryOpen" />
      </button>
      <button
        type="button"
        class="pfd-status-toggle"
        :class="{ active: bottomOpen }"
        :title="bottomOpen ? '收起下方运行日志' : '展开下方运行日志'"
        :aria-label="bottomOpen ? '收起下方运行日志' : '展开下方运行日志'"
        :aria-pressed="bottomOpen"
        @click="emit('toggleBottom')"
      >
        <PfdPanelToggleIcon side="bottom" :active="bottomOpen" />
      </button>
    </div>
  </footer>
</template>

<style scoped>
.pfd-status-bar {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  flex: 0 0 26px;
  width: 100%;
  height: 26px;
  gap: 10px;
  padding: 0 8px 0 12px;
  color: #64748b;
  background: #f8fafc;
  border-top: 1px solid #d7deea;
  font-size: 11px;
  z-index: 4;
}

.pfd-status-main {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  min-width: 0;
  gap: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pfd-status-dirty {
  color: #b45309;
}

.pfd-status-log-count {
  flex: 0 0 auto;
  white-space: nowrap;
}

.pfd-status-toggles {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 2px;
}

.pfd-status-toggle {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 22px;
  margin: 0;
  padding: 0;
  color: #7b8799;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 3px;
  cursor: pointer;
}

.pfd-status-toggle:hover {
  color: #1d4ed8;
  background: #e8eef8;
  border-color: #c8d5e7;
}

.pfd-status-toggle.active {
  color: #2563eb;
  background: #eaf2ff;
}

.pfd-status-toggle:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 1px;
}
</style>
