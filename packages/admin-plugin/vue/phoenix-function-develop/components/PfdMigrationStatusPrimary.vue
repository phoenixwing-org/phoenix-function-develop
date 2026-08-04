<script setup lang="ts">
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';

type PfdPrimarySection = { id: string; title: string; lines: readonly string[] };
const props = defineProps<{ title: string; sections: readonly PfdPrimarySection[] }>();
</script>

<template>
  <PnwPrimaryPanel :title="title" aria-label="页面属性和迁移状态" body-scroll>
    <PnwPrimarySection v-for="section in sections" :key="section.id" :title="section.title">
      <ul class="pfd-migration-primary__list"><li v-for="line in section.lines" :key="line">{{ line }}</li></ul>
    </PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-migration-primary__list { display: grid; gap: 8px; margin: 0; padding: 8px 8px 8px 26px; color: var(--el-text-color-secondary); font-size: 13px; line-height: 1.6; }
</style>
