<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { PnwPageLayout } from 'phoenix-wing';

defineProps<{ title: string; legacyView: string }>();
</script>

<template>
  <PnwPageLayout :title="title">
    <section class="pfd-migration-placeholder" role="status" aria-live="polite">
      <h2>{{ title }}</h2>
      <p>此页面已进入 Phoenix Function Develop 插件导航，业务内容正在按冻结版本迁入。</p>
      <p class="pfd-migration-source">Legacy 来源：{{ legacyView }}</p>
      <el-tag type="info">迁移中</el-tag>
    </section>
  </PnwPageLayout>
</template>

<style scoped>
.pfd-migration-placeholder { min-height: 220px; padding: 32px; border: 1px dashed var(--el-border-color); border-radius: 8px; background: var(--el-bg-color); color: var(--el-text-color-regular); }
.pfd-migration-placeholder h2 { margin: 0 0 12px; color: var(--el-text-color-primary); }.pfd-migration-placeholder p { margin: 8px 0; }.pfd-migration-source { color: var(--el-text-color-secondary); font-size: 13px; }
</style>
