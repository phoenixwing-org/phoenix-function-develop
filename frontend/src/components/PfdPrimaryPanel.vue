<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
import { computed } from 'vue';
import { Close } from '@element-plus/icons-vue';
import PnwSidebarBlock from 'phoenix-wing/layout/PnwSidebarBlock.vue';

export type PfdPrimaryPage = {
  id: string;
  label: string;
};

const props = withDefaults(defineProps<{
  open: boolean;
  pages: PfdPrimaryPage[];
  activePageId: string;
  width?: number;
}>(), {
  width: 286,
});

const emit = defineEmits<{
  close: [];
  'update:width': [width: number];
}>();

const pfdActivePage = computed(() =>
  props.pages.find((page) => page.id === props.activePageId),
);

const pfdPrimaryTitle = computed(() =>
  pfdActivePage.value ? `${pfdActivePage.value.label} Primary` : 'Primary',
);

const pfdStartPrimaryResize = (event: PointerEvent) => {
  event.preventDefault();
  const pfdStartX = event.clientX;
  const pfdStartWidth = props.width;

  const pfdHandlePrimaryResize = (moveEvent: PointerEvent) => {
    const pfdNextWidth = Math.min(480, Math.max(240, pfdStartWidth + moveEvent.clientX - pfdStartX));
    emit('update:width', Math.round(pfdNextWidth));
  };

  const pfdStopPrimaryResize = () => {
    window.removeEventListener('pointermove', pfdHandlePrimaryResize);
    window.removeEventListener('pointerup', pfdStopPrimaryResize);
  };

  window.addEventListener('pointermove', pfdHandlePrimaryResize);
  window.addEventListener('pointerup', pfdStopPrimaryResize, { once: true });
};
</script>

<template>
  <aside
    v-show="open"
    class="pfd-primary-panel"
    :style="{ width: `${width}px`, flexBasis: `${width}px` }"
    aria-label="当前页面 Primary"
  >
    <PnwSidebarBlock
      :title="pfdPrimaryTitle"
      :collapsible="false"
      body-scroll
      class="pfd-primary-block"
    >
      <template #actions>
        <button
          type="button"
          class="pfd-primary-close"
          title="收起左侧 Primary"
          aria-label="收起左侧 Primary"
          @click="emit('close')"
        >
          <el-icon><Close /></el-icon>
        </button>
      </template>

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
    </PnwSidebarBlock>
    <div
      class="pfd-primary-resizer"
      title="拖动调节 Primary 宽度"
      aria-hidden="true"
      @pointerdown="pfdStartPrimaryResize"
    />
  </aside>
</template>

<style scoped>
.pfd-primary-panel {
  --sidebar-bg: #f8fafc;
  --panel-head-bg: #f1f5f9;
  --border: #d7deea;
  --border-strong: #c5cfdd;
  --muted: #64748b;
  --text: #253047;
  box-sizing: border-box;
  display: flex;
  flex: 0 0 auto;
  min-width: 240px;
  max-width: 480px;
  min-height: 0;
  overflow: hidden;
  background: var(--sidebar-bg);
  border-right: 1px solid var(--border);
  position: relative;
}

.pfd-primary-block {
  width: 100%;
}

.pfd-primary-close {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: 0;
  padding: 0;
  color: #64748b;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 4px;
  cursor: pointer;
}

.pfd-primary-close:hover {
  color: #1d4ed8;
  background: #e8eef8;
  border-color: #c8d5e7;
}

.pfd-primary-target {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 100%;
  color: #334155;
  font-size: 13px;
}

.pfd-primary-target:empty::after,
.pfd-primary-empty {
  display: grid;
  min-height: 180px;
  padding: 20px;
  place-items: center;
  color: #94a3b8;
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
}

.pfd-primary-target:empty::after {
  content: attr(data-empty-text);
}

.pfd-primary-target :deep(h3) {
  margin: 0 0 10px;
  color: #253047;
  font-size: 13px;
  font-weight: 650;
}

.pfd-primary-resizer {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 6px;
  cursor: col-resize;
  z-index: 5;
}

.pfd-primary-resizer:hover {
  background: rgba(37, 99, 235, 0.24);
}
</style>
