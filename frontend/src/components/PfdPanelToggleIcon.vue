<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
defineProps<{
  side: 'left' | 'bottom';
  active: boolean;
}>();
</script>

<template>
  <svg
    class="pfd-panel-toggle-icon"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <rect x="1.5" y="1.5" width="13" height="13" rx="2" stroke="currentColor" />
    <path v-if="side === 'left'" d="M5.5 2v12" stroke="currentColor" />
    <path v-else d="M2 10.5h12" stroke="currentColor" />
    <rect
      v-if="active && side === 'left'"
      x="2.5"
      y="2.5"
      width="2"
      height="11"
      rx="0.7"
      fill="currentColor"
    />
    <rect
      v-if="active && side === 'bottom'"
      x="2.5"
      y="11.5"
      width="11"
      height="2"
      rx="0.7"
      fill="currentColor"
    />
  </svg>
</template>

<style scoped>
.pfd-panel-toggle-icon {
  display: block;
  flex: 0 0 16px;
}
</style>
