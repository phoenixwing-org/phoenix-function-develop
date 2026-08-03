<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <PnwPageLayout title="数据管理">
    <template #actions>
      <el-button :disabled="busy || !canChooseFile" @click="chooseFile">选择数据文件</el-button>
      <el-button type="primary" :loading="busy" :disabled="!preview?.canCommit || !canCommit" @click="commitImport">
        {{ isVersionedBackup ? '确认恢复（仅空库）' : '确认导入（仅空库）' }}
      </el-button>
      <input ref="fileInput" class="pfd-import-input" type="file" accept=".json,.xlsx" @change="previewFile" />
    </template>

    <main class="pfd-data-management">
      <el-alert
        title="功能资料导入"
        type="info"
        :closable="false"
        description="支持 Legacy JSON、v1 functions-only 版本化备份包与 XLSX；服务端先校验预览，只有 phoenix_function 完全为空时才会在单一事务中保留源 ID 导入。"
      />

      <section class="pfd-data-section">
        <h2>导入文件</h2>
        <p v-if="!selectedFile" class="pfd-muted">请选择 example/functions_CAD_example.json 或同列结构的 .xlsx 文件。</p>
        <el-descriptions v-else :column="2" border>
          <el-descriptions-item label="文件名">{{ selectedFile.name }}</el-descriptions-item>
          <el-descriptions-item label="文件大小">{{ formatBytes(selectedFile.size) }}</el-descriptions-item>
          <el-descriptions-item label="预览记录数">{{ preview?.total ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="数据库现有记录">{{ preview?.existingCount ?? '-' }}</el-descriptions-item>
        </el-descriptions>
      </section>

      <section v-if="preview" class="pfd-data-section">
        <el-alert
          :type="preview.canCommit ? 'success' : 'warning'"
          :closable="false"
          :title="preview.canCommit ? '预览通过：可提交导入' : `导入已锁定：数据库已有 ${preview.existingCount} 条记录`"
          :description="preview.canCommit ? `将新增 ${preview.total} 条，并保留源 ID ${preview.ids[0]}–${preview.ids.at(-1)}。` : '为防止覆盖现有资料，系统不提供页面内合并或覆盖导入。'"
        />
        <el-table :data="preview.sample" max-height="360" class="pfd-import-preview">
          <el-table-column prop="id" label="ID" width="84" />
          <el-table-column prop="function" label="功能名称" min-width="220" />
          <el-table-column prop="targetYear" label="目标年" width="100" />
          <el-table-column prop="clientGroup" label="分组" min-width="150" />
          <el-table-column prop="developGroup" label="开发组" min-width="120" />
          <el-table-column prop="personMonths" label="人月" width="90" />
        </el-table>
        <template v-if="isVersionedBackup && backupPreview">
          <el-descriptions :column="2" border class="pfd-backup-metadata">
            <el-descriptions-item label="备份格式">{{ backupPreview.source === 'versioned-package' ? `v${backupPreview.schemaVersion}` : 'Legacy 裸数组' }}</el-descriptions-item>
            <el-descriptions-item label="来源">{{ backupPreview.producer ? `${backupPreview.producer.product}@${backupPreview.producer.version}` : 'Legacy 数据文件' }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ backupPreview.createdAt || '-' }}</el-descriptions-item>
            <el-descriptions-item label="SHA-256">{{ backupPreview.integrity.payloadSha256 }}</el-descriptions-item>
          </el-descriptions>
          <el-alert v-if="backupPreview.corrections.length" class="pfd-backup-metadata" type="warning" :closable="false" :title="`已记录 ${backupPreview.corrections.length} 项兼容修正`" description="修正仅作用于 functions 数据集；评估缓存、软删除历史和所有非 functions 数据集不会导入。" />
        </template>
      </section>

      <section class="pfd-data-section pfd-data-boundary">
        <h2>旧数据库迁移</h2>
        <p>旧 PostgreSQL 表不能从浏览器直接复制。请由管理员在受控窗口导出为 JSON/XLSX，或另行执行带备份、校验和恢复演练的运维迁移；本页只接收已审核的数据文件。</p>
      </section>
    </main>
  </PnwPageLayout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PnwPageLayout } from 'phoenix-wing';
import { storage } from '/@/cool';
import {
  pfdImportFunctions,
  pfdPreviewFunctionImport,
  pfdPreviewLegacyFunctionBackup,
  pfdRestoreLegacyFunctionBackup,
  type PfdLegacyFunctionBackupPreview,
  type PfdFunctionImportPreview,
} from '../api/PfdFunctionImportApi';

const fileInput = ref<HTMLInputElement>();
const selectedFile = ref<File>();
const preview = ref<PfdFunctionImportPreview>();
const backupPreview = ref<PfdLegacyFunctionBackupPreview>();
const backupPayload = ref<unknown>();
const busy = ref(false);
const isVersionedBackup = computed(() => Boolean(backupPayload.value));
const permissions = computed(() => {
  const values = storage.get('base.menuPerms');
  return Array.isArray(values) ? values.map(value => String(value).replace(/:/g, '/')) : [];
});
const hasPermission = (action: string) => permissions.value.includes(`phoenix-function-develop/function/${action}`);
const canImport = computed(() => hasPermission('import'));
const canBackupPreview = computed(() => hasPermission('backup/preview'));
const canBackupRestore = computed(() => hasPermission('backup/restore'));
const canChooseFile = computed(() => canImport.value || canBackupPreview.value);
const canCommit = computed(() => isVersionedBackup.value ? canBackupRestore.value : canImport.value);
/* Host capability 是唯一真源；不要在插件维护第二套用户或角色状态。 */

const formatBytes = (value: number) => `${(value / 1024).toFixed(value < 1024 * 1024 ? 1 : 2)} ${value < 1024 * 1024 ? 'KB' : 'MB'}`;

function chooseFile() {
  if (!canChooseFile.value) {
    ElMessage.warning('当前账号没有导入或备份预览权限');
    return;
  }
  fileInput.value?.click();
}

async function previewFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  selectedFile.value = file;
  preview.value = undefined;
  backupPreview.value = undefined;
  backupPayload.value = undefined;
  busy.value = true;
  try {
    if (file.name.toLowerCase().endsWith('.json') && canBackupPreview.value) {
      const payload = JSON.parse(await file.text()) as unknown;
      const result = await pfdPreviewLegacyFunctionBackup(payload);
      backupPayload.value = payload;
      backupPreview.value = result;
      preview.value = result;
    } else {
      if (!canImport.value) throw new Error('当前账号没有功能资料导入权限');
      preview.value = await pfdPreviewFunctionImport(file);
    }
    ElMessage.success(`已完成 ${preview.value.total} 条资料的只读预览`);
  } catch (error) {
    selectedFile.value = undefined;
    ElMessage.error(error instanceof Error ? error.message : '导入文件预览失败');
  } finally {
    busy.value = false;
    (event.target as HTMLInputElement).value = '';
  }
}

async function commitImport() {
  if (!selectedFile.value || !preview.value?.canCommit || !canCommit.value || busy.value) return;
  try {
    await ElMessageBox.confirm(
      `确认向空库${isVersionedBackup.value ? '恢复' : '导入'} ${preview.value.total} 条功能资料吗？此操作保留源 ID，完成后不能用本页覆盖导入。`,
      isVersionedBackup.value ? '确认恢复' : '确认导入',
      { type: 'warning', confirmButtonText: isVersionedBackup.value ? '确认恢复' : '确认导入', cancelButtonText: '取消' },
    );
  } catch {
    return;
  }
  busy.value = true;
  try {
    const result = backupPayload.value
      ? await pfdRestoreLegacyFunctionBackup(backupPayload.value)
      : await pfdImportFunctions(selectedFile.value);
    ElMessage.success(`已新增 ${result.inserted} 条功能资料`);
    preview.value = { ...preview.value, canCommit: false, existingCount: result.inserted };
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '导入失败');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.pfd-data-management { min-height: 100%; padding: 10px; color: var(--el-text-color-regular); }.pfd-data-section { margin-top: 16px; padding: 16px; border: 1px solid var(--el-border-color); border-radius: 0; background: var(--el-bg-color); }.pfd-data-section h2 { margin: 0 0 12px; font-size: 16px; color: var(--el-text-color-primary); }.pfd-muted { margin: 0; color: var(--el-text-color-secondary); }.pfd-import-input { display: none; }.pfd-import-preview, .pfd-backup-metadata { width: 100%; margin-top: 12px; }.pfd-data-boundary { border-left: 3px solid var(--el-color-warning); }.pfd-data-boundary p { margin: 0; color: var(--el-text-color-secondary); line-height: 1.75; }
</style>
