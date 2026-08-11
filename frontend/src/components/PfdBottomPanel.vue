<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
import { computed } from 'vue';
import { useOutputStore } from '../stores/outputStore';

const pfdOutputStore = useOutputStore();

const pfdLogText = computed(() =>
  pfdOutputStore.outputLines
    .map((line) => `[${line.time}] ${line.type.toUpperCase().padEnd(7)} ${line.message}`)
    .join('\n'),
);

</script>

<template>
  <section class="pfd-bottom-panel" aria-label="全局下方面板">
    <div class="pfd-bottom-panel-actions">
      <span>全局 · {{ pfdOutputStore.outputLines.length }} 条</span>
      <button type="button" :disabled="pfdOutputStore.outputLines.length === 0" @click="pfdOutputStore.clearOutput()">
        清空日志
      </button>
    </div>
    <pre v-if="pfdLogText" class="pfd-bottom-panel-log">{{ pfdLogText }}</pre>
    <p v-else class="pfd-bottom-panel-empty">尚无运行日志。操作提示、成功、警告和错误会集中显示在这里。</p>
  </section>
</template>

<style scoped>
.pfd-bottom-panel {
  --sidebar-bg: var(--pfd-workbench-surface, #fbfcfe);
  --border: var(--pfd-workbench-border, #d7deea);
  --muted: var(--pfd-workbench-muted, #64748b);
  --text: var(--pfd-workbench-text, #253047);
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--sidebar-bg);
}

.pfd-bottom-panel-actions {
  display: flex;
  flex: 0 0 30px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 12px;
  color: var(--muted);
  border-bottom: 1px solid var(--border);
  font-size: 11px;
}

.pfd-bottom-panel-actions button {
  box-sizing: border-box;
  margin: 0;
  padding: 3px 7px;
  color: var(--text);
  background: var(--pfd-workbench-bg, #fff);
  border: 1px solid var(--border);
  border-radius: 4px;
  font-family: inherit;
  font-size: 11px;
  line-height: 1.2;
  cursor: pointer;
}

.pfd-bottom-panel-actions button:disabled {
  cursor: default;
  opacity: .45;
}

.pfd-bottom-panel-log {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 10px 12px;
  overflow: auto;
  color: var(--text);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 1.55;
  white-space: pre-wrap;
}

.pfd-bottom-panel-empty {
  margin: 0;
  padding: 16px 12px;
  color: var(--muted);
  font-size: 12px;
}
</style>
