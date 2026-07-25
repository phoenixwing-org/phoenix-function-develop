<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<script setup lang="ts">
import { User, SwitchButton } from '@element-plus/icons-vue';
import PnwRibbonTabBar from 'phoenix-wing/layout/PnwRibbonTabBar.vue';
import PnwWorkbenchTabBar from 'phoenix-wing/layout/PnwWorkbenchTabBar.vue';

export type PfdToolbarRibbonTab = {
  id: string;
  label: string;
};

export type PfdToolbarWorkbenchTab = {
  id: string;
  pageId: string;
  title: string;
  subtitle?: string;
  dirty: boolean;
};

defineProps<{
  title: string;
  ribbonTabs: PfdToolbarRibbonTab[];
  activeRibbonTab: string;
  workbenchTabs: PfdToolbarWorkbenchTab[];
  activeWorkbenchTab: string;
  userLabel: string;
  primaryOpen: boolean;
}>();

const emit = defineEmits<{
  'update:activeRibbonTab': [tabId: string];
  selectWorkbenchTab: [tabId: string];
  closeWorkbenchTab: [tabId: string];
  closeAllWorkbenchTabs: [];
  togglePrimary: [];
  logout: [];
}>();
</script>

<template>
  <header class="pfd-app-toolbar">
    <div class="pfd-app-brand" :title="title">
      <button
        type="button"
        class="pfd-app-brand-mark"
        :title="primaryOpen ? '收起左侧 Primary' : '展开左侧 Primary'"
        :aria-label="primaryOpen ? '收起左侧 Primary' : '展开左侧 Primary'"
        aria-controls="pfd-primary-panel"
        :aria-expanded="primaryOpen"
        @click="emit('togglePrimary')"
      >
        P
      </button>
      <span class="pfd-app-brand-title">{{ title }}</span>
    </div>

    <PnwRibbonTabBar
      v-if="ribbonTabs.length > 0"
      class="pfd-app-ribbon-tabs"
      :tabs="ribbonTabs"
      :active-tab="activeRibbonTab"
      @update:active-tab="emit('update:activeRibbonTab', $event)"
    />

    <PnwWorkbenchTabBar
      class="pfd-app-workbench-tabs"
      :tabs="workbenchTabs"
      :active-tab-id="activeWorkbenchTab"
      :can-close-all="workbenchTabs.length > 0"
      in-header
      @select="emit('selectWorkbenchTab', $event)"
      @close="emit('closeWorkbenchTab', $event)"
      @close-all="emit('closeAllWorkbenchTabs')"
    />

    <div class="pfd-app-account">
      <span class="pfd-app-user" :title="userLabel">
        <el-icon><User /></el-icon>
        <span>{{ userLabel }}</span>
      </span>
      <el-button text size="small" type="danger" title="退出登录" @click="emit('logout')">
        <el-icon><SwitchButton /></el-icon>
        <span>退出</span>
      </el-button>
    </div>
  </header>
</template>

<style scoped>
.pfd-app-toolbar {
  --phoenix-wps-accent: #2563eb;
  --phoenix-accent-hover: #2563eb;
  --phoenix-text: #172033;
  --phoenix-text-secondary: #526076;
  --phoenix-ribbon-tab-track: rgba(68, 89, 122, 0.08);
  --phoenix-ribbon-tab-active-bg: #ffffff;
  --phoenix-border-subtle: #d6deea;
  --border: #d6deea;
  --shell-bg: #ffffff;
  --muted: #64748b;
  --page-bg: #ffffff;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  flex: 0 0 44px;
  gap: 8px;
  width: 100%;
  min-width: 0;
  height: 44px;
  padding: 0 10px;
  color: var(--phoenix-text);
  background: #ffffff;
  border-bottom: 1px solid var(--phoenix-border-subtle);
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
  z-index: 3;
}

.pfd-app-brand {
  display: flex;
  align-items: center;
  flex: 0 1 250px;
  min-width: 150px;
  max-width: 250px;
  gap: 8px;
  overflow: hidden;
}

.pfd-app-brand-mark {
  display: grid;
  place-items: center;
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 7px;
  color: #ffffff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 800;
  background: linear-gradient(135deg, #2563eb, #4f46e5);
  box-shadow: 0 3px 8px rgba(37, 99, 235, 0.24);
  cursor: pointer;
  transition: box-shadow 120ms ease, transform 120ms ease;
}

.pfd-app-brand-mark:hover {
  box-shadow: 0 4px 10px rgba(37, 99, 235, 0.36);
  transform: translateY(-1px);
}

.pfd-app-brand-mark:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

.pfd-app-brand-title {
  overflow: hidden;
  color: #253047;
  font-size: 13px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pfd-app-ribbon-tabs {
  flex: 0 0 auto;
  height: 100%;
}

.pfd-app-workbench-tabs {
  flex: 1 1 auto;
  min-width: 120px;
  height: 100%;
}

.pfd-app-account {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 4px;
}

.pfd-app-user {
  display: flex;
  align-items: center;
  max-width: 150px;
  gap: 5px;
  padding: 4px 7px;
  color: #526076;
  font-size: 12px;
}

.pfd-app-user span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 980px) {
  .pfd-app-brand {
    flex-basis: 44px;
    min-width: 36px;
  }

  .pfd-app-brand-title,
  .pfd-app-user span {
    display: none;
  }
}
</style>
