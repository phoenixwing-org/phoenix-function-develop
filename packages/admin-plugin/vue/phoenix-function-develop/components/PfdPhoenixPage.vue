<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue';

const props = withDefaults(defineProps<{ title: string; attributesExpanded?: boolean; attributesWidth?: number; configKey?: string; pfdPrimaryId?: string }>(), { attributesExpanded: true, attributesWidth: 320, configKey: '', pfdPrimaryId: '' });
const emit = defineEmits<{ 'update:attributesExpanded': [value: boolean] }>();
const attributesExpanded = ref(props.attributesExpanded);
const sections = ref<Record<string, boolean>>({});
watch(() => props.attributesExpanded, value => { attributesExpanded.value = value; });
const asideWidth = computed(() => attributesExpanded.value ? `${props.attributesWidth}px` : '0');
function toggleAttributes() { attributesExpanded.value = !attributesExpanded.value; emit('update:attributesExpanded', attributesExpanded.value); }
function toggleSection(key: string) { sections.value[key] = !isSectionExpanded(key); }
function isSectionExpanded(key: string, defaultExpanded = true) { if (!(key in sections.value)) sections.value[key] = defaultExpanded; return sections.value[key]; }
</script>

<template>
  <div class="phoenix-page pfd-plugin">
    <el-header class="phoenix-header">
      <div class="header-left"><h3 class="page-title">{{ title }}</h3></div>
      <div class="header-center"><slot name="titleCenter" /></div>
      <div class="header-right"><slot name="titleActions" /></div>
    </el-header>
    <el-container class="phoenix-container">
      <div class="phoenix-main"><slot name="main" /></div>
      <div class="attributes-toggle" :style="{ right: attributesExpanded ? `${props.attributesWidth}px` : '0' }" @click="toggleAttributes"><el-icon><ArrowRight v-if="attributesExpanded" /><ArrowLeft v-else /></el-icon></div>
      <el-aside :width="asideWidth" class="phoenix-attributes"><div v-show="attributesExpanded" class="attributes-content"><slot name="attributes" :toggle-section="toggleSection" :is-section-expanded="isSectionExpanded" /></div></el-aside>
    </el-container>
  </div>
</template>

<style scoped>
.phoenix-page { height: 100%; display: flex; flex-direction: column; overflow: hidden; background: var(--pnw-workbench-surface, var(--el-bg-color)); }
.phoenix-header { height: 48px; display: flex; align-items: center; gap: 16px; padding: 0 20px; border-bottom: 1px solid var(--el-border-color); background: var(--pnw-workbench-bg, var(--el-fill-color-light)); }
.header-left,.header-right { flex: 0 0 auto; display: flex; align-items: center; gap: 10px; }.header-center { flex: 1; min-width: 0; display: flex; justify-content: center; }.page-title { margin: 0; font-size: 16px; white-space: nowrap; }
.phoenix-container { flex: 1; min-height: 0; overflow: hidden; position: relative; }.phoenix-main { flex: 1; min-width: 0; padding: 20px; overflow: auto; }.phoenix-attributes { flex: 0 0 auto; overflow: hidden; border-left: 1px solid var(--el-border-color); background: var(--el-fill-color-light); }.attributes-content { padding: 20px; overflow: auto; height: 100%; box-sizing: border-box; }.attributes-toggle { position: absolute; z-index: 2; top: 50%; width: 22px; height: 48px; display: grid; place-items: center; border: 1px solid var(--el-border-color); border-right: 0; background: var(--el-bg-color); cursor: pointer; }
</style>
