<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
defineProps<{
  pageLabel: string;
  logCount: number;
  modificationCount: number;
}>();
</script>

<template>
  <div class="pfd-status-bar">
    <span class="pfd-status-main">
      【{{ pageLabel || '工作台' }}】
      <span v-if="modificationCount > 0" class="pfd-status-dirty">
        {{ modificationCount }} 项未保存
      </span>
      <span v-else>就绪</span>
    </span>

    <span class="pfd-status-log-count">运行记录 {{ logCount }}</span>
  </div>
</template>

<style scoped>
.pfd-status-bar {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  flex: 0 1 auto;
  min-width: 0;
  height: 22px;
  gap: 10px;
  padding: 0 8px 0 12px;
  color: #64748b;
  background: transparent;
  border: 0;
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

</style>
