<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
import { computed } from 'vue';
import PnwShellLogPanel from 'phoenix-wing/layout/PnwShellLogPanel.vue';
import { useOutputStore } from '../stores/outputStore';

const props = withDefaults(defineProps<{
  open: boolean;
  height?: number;
}>(), {
  height: 184,
});

const emit = defineEmits<{
  close: [];
  'update:height': [height: number];
}>();

const pfdOutputStore = useOutputStore();

const pfdLogText = computed(() =>
  pfdOutputStore.outputLines
    .map((line) => `[${line.time}] ${line.type.toUpperCase().padEnd(7)} ${line.message}`)
    .join('\n'),
);

const pfdSourceLabel = computed(() =>
  `全局 · ${pfdOutputStore.outputLines.length} 条`,
);

const pfdStartBottomResize = (event: PointerEvent) => {
  event.preventDefault();
  const pfdStartY = event.clientY;
  const pfdStartHeight = props.height;

  const pfdHandleBottomResize = (moveEvent: PointerEvent) => {
    const pfdNextHeight = Math.min(360, Math.max(120, pfdStartHeight + pfdStartY - moveEvent.clientY));
    emit('update:height', Math.round(pfdNextHeight));
  };

  const pfdStopBottomResize = () => {
    window.removeEventListener('pointermove', pfdHandleBottomResize);
    window.removeEventListener('pointerup', pfdStopBottomResize);
  };

  window.addEventListener('pointermove', pfdHandleBottomResize);
  window.addEventListener('pointerup', pfdStopBottomResize, { once: true });
};
</script>

<template>
  <section
    v-show="open"
    class="pfd-bottom-panel"
    :style="{ height: `${props.height}px`, flexBasis: `${props.height}px` }"
    aria-label="全局下方面板"
  >
    <div
      class="pfd-bottom-resizer"
      title="拖动调节下方面板高度"
      aria-hidden="true"
      @pointerdown="pfdStartBottomResize"
    />
    <PnwShellLogPanel
      :log-text="pfdLogText"
      :source-label="pfdSourceLabel"
      empty-text="尚无运行日志。操作提示、成功、警告和错误会集中显示在这里。"
      @clear="pfdOutputStore.clearOutput()"
      @close="emit('close')"
    />
  </section>
</template>

<style scoped>
.pfd-bottom-panel {
  --sidebar-bg: #fbfcfe;
  --panel-head-bg: #f1f5f9;
  --border: #d7deea;
  --muted: #64748b;
  --text: #253047;
  display: flex;
  flex: 0 0 auto;
  min-height: 120px;
  max-height: 360px;
  overflow: hidden;
  background: var(--sidebar-bg);
  border-top: 1px solid var(--border);
  position: relative;
}

.pfd-bottom-panel :deep(.pnw-log-panel) {
  width: 100%;
  height: 100%;
  border-top: 0;
}

.pfd-bottom-panel :deep(.pnw-log-btn) {
  box-sizing: border-box;
  margin: 0;
  font-family: inherit;
  line-height: 1.2;
}

.pfd-bottom-resizer {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 6px;
  cursor: row-resize;
  z-index: 5;
}

.pfd-bottom-resizer:hover {
  background: rgba(37, 99, 235, 0.24);
}
</style>
