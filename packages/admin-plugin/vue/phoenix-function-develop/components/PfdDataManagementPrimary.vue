<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue';
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';
import type { PfdFunctionImportPreview } from '../api/PfdFunctionImportApi';

type PfdDataManagementPrimaryModel = {
  sections: { actions: boolean; stats: boolean; boundary: boolean };
  busy: Ref<boolean>;
  selectedFile: Ref<File | undefined>;
  preview: Ref<PfdFunctionImportPreview | undefined>;
  currentDataCount: Ref<number | null>;
  currentDataLoading: Ref<boolean>;
  currentDataStatus: Ref<string>;
  isVersionedBackup: ComputedRef<boolean>;
  canChooseFile: ComputedRef<boolean>;
  canCommit: ComputedRef<boolean>;
  canBackupExport: ComputedRef<boolean>;
  canFunctionRead: ComputedRef<boolean>;
  chooseFile: () => void;
  commitImport: () => Promise<void>;
  exportFunctionBackup: () => Promise<void>;
  exportCurrentFunctionsExcel: () => Promise<void>;
  refreshCurrentDataState: () => Promise<void>;
};

const props = defineProps<{ model: PfdDataManagementPrimaryModel }>();
const { sections, busy, selectedFile, preview, currentDataCount, currentDataLoading, currentDataStatus, isVersionedBackup, canChooseFile, canCommit, canBackupExport, canFunctionRead, chooseFile, commitImport, exportFunctionBackup, exportCurrentFunctionsExcel, refreshCurrentDataState } = props.model;
</script>

<template>
  <PnwPrimaryPanel title="数据管理 Primary" aria-label="数据导入操作和状态" body-scroll>
    <PnwPrimarySection v-model:expanded="sections.actions" title="数据操作">
      <div class="pfd-data-primary__actions">
        <el-button type="primary" :disabled="busy || !canChooseFile" @click="chooseFile">选择数据文件</el-button>
        <el-button type="primary" :loading="busy" :disabled="!preview?.canCommit || !canCommit" @click="commitImport">
          {{ isVersionedBackup ? '确认恢复（仅空库）' : '确认导入（仅空库）' }}
        </el-button>
        <el-button type="success" :loading="busy" :disabled="busy || !canBackupExport" @click="exportFunctionBackup">下载 functions-only 备份</el-button>
        <el-button type="warning" :loading="busy" :disabled="busy || !canFunctionRead" @click="exportCurrentFunctionsExcel">本地导出 Excel</el-button>
      </div>
      <p class="pfd-data-primary__muted">导入先执行只读预检；仅 `phoenix_function` 为空时才允许提交。备份只包含当前可见 functions，不含计划、配置、评估、用户、权限或系统字典。Excel 仅使用已读取资料在浏览器本地生成。</p>
    </PnwPrimarySection>

    <PnwPrimarySection v-model:expanded="sections.stats" title="数据统计">
      <div class="pfd-data-primary__state-action">
        <span>当前功能资料</span>
        <el-button link type="primary" :loading="currentDataLoading" :disabled="!canFunctionRead" @click="refreshCurrentDataState">刷新</el-button>
      </div>
      <dl class="pfd-data-primary__stats">
        <div><dt>当前可见功能</dt><dd>{{ currentDataCount ?? '-' }}</dd></div>
        <div><dt>预览记录数</dt><dd>{{ preview?.total ?? 0 }}</dd></div>
        <div><dt>已选文件</dt><dd>{{ selectedFile?.name || '未选择' }}</dd></div>
        <div><dt>导入锁定记录</dt><dd>{{ preview?.existingCount ?? '请先预检' }}</dd></div>
      </dl>
      <p class="pfd-data-primary__muted">{{ currentDataStatus }}</p>
    </PnwPrimarySection>

    <PnwPrimarySection v-model:expanded="sections.boundary" title="数据库状态">
      <p class="pfd-data-primary__muted">浏览器不直连、不初始化或修改数据库结构。旧 PostgreSQL 迁移、可信备份与恢复演练由 Host 受控执行。</p>
    </PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-data-primary__actions { display: grid; gap: 10px; padding: 8px; }
.pfd-data-primary__state-action { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 8px 0; color: var(--el-text-color-primary); font-size: 13px; }
.pfd-data-primary__stats { display: grid; gap: 8px; margin: 0; padding: 8px; }
.pfd-data-primary__stats div { display: flex; justify-content: space-between; gap: 12px; }
.pfd-data-primary__stats dt, .pfd-data-primary__muted { color: var(--el-text-color-secondary); }
.pfd-data-primary__stats dd { margin: 0; text-align: right; color: var(--el-text-color-primary); word-break: break-all; }
.pfd-data-primary__muted { margin: 0; padding: 8px; font-size: 13px; line-height: 1.7; }
</style>
