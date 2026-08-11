<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { Ref } from 'vue';
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';

type PfdConfigManagementPrimaryModel = {
  loading: Ref<boolean>;
  sourceSummary: Ref<string>;
  dictionarySummary: Ref<string>;
  loadError: Ref<string>;
  editing: Ref<boolean>;
  saving: Ref<boolean>;
  hasChanges: Ref<boolean>;
  canConfigUpdate: Ref<boolean>;
  startEdit: () => Promise<void>;
  cancelEdit: () => Promise<void>;
  saveConfig: () => Promise<void>;
  backupConfig: () => void;
  chooseConfigImport: () => void;
  openSystemDictionary: () => void;
  refreshPreview: () => Promise<void>;
};

const props = defineProps<{ model: PfdConfigManagementPrimaryModel }>();
const { loading, sourceSummary, dictionarySummary, loadError, editing, saving, hasChanges, canConfigUpdate, startEdit, cancelEdit, saveConfig, backupConfig, chooseConfigImport, openSystemDictionary, refreshPreview } = props.model;
</script>

<template>
  <PnwPrimaryPanel title="配置管理 Primary" aria-label="配置管理操作和状态" body-scroll>
    <PnwPrimarySection title="操作">
      <div class="pfd-config-primary__actions">
        <el-button :loading="loading" :disabled="editing" @click="refreshPreview">刷新预览</el-button>
        <el-button v-if="!editing" type="primary" :disabled="!canConfigUpdate" @click="startEdit">编辑配置</el-button>
        <template v-else>
          <el-button type="primary" :loading="saving" :disabled="!hasChanges" @click="saveConfig">保存配置</el-button>
          <el-button :disabled="saving" @click="cancelEdit">取消编辑</el-button>
        </template>
        <el-button :disabled="loading" @click="backupConfig">备份配置</el-button>
        <el-button :disabled="!canConfigUpdate || saving" @click="chooseConfigImport">导入 JSON</el-button>
      </div>
    </PnwPrimarySection>
    <PnwPrimarySection title="配置状态">
      <p class="pfd-config-primary__line">{{ sourceSummary }}</p>
      <p class="pfd-config-primary__line">{{ dictionarySummary }}</p>
      <el-alert v-if="loadError" type="warning" :closable="false" :title="loadError" />
      <p class="pfd-config-primary__line">标签、对标软件、分组和阶段复用 Host 业务数据字典；插件不创建本地 Pinia 或 localStorage 真源。</p>
    </PnwPrimarySection>
    <PnwPrimarySection title="迁移边界">
      <ul class="pfd-config-primary__list">
        <li>公司信息、全景图参数、年份颜色和列显示属于插件业务配置。</li>
        <li>用户、权限、菜单和 Host 设置由 Cool/Pah 复用，不参与 Function 配置导入。</li>
        <li>当前已接通 `config:read`、`config:update` 及本地 JSON 备份/导入；字典项只读展示，创建、修改和 reconcile 均由 Host 受控。</li>
      </ul>
      <el-button link type="primary" @click="openSystemDictionary">打开系统字典维护</el-button>
    </PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-config-primary__actions { display: grid; gap: 8px; padding: 8px; }.pfd-config-primary__line { margin: 0; padding: 8px; color: var(--el-text-color-secondary); font-size: 13px; line-height: 1.6; }.pfd-config-primary__list { display: grid; gap: 8px; margin: 0; padding: 8px 8px 8px 26px; color: var(--el-text-color-secondary); font-size: 13px; line-height: 1.6; }
</style>
