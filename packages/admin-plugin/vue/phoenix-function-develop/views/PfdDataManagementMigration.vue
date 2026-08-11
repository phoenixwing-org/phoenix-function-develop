<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <PnwPageLayout title="数据管理">
    <main class="pfd-data-management">
      <input ref="fileInput" class="pfd-import-input" type="file" accept=".json,.xlsx" @change="previewFile" />
      <el-alert
        title="功能资料导入"
        type="info"
        :closable="false"
        description="推荐选择 example/functions_CAD_example.json。Legacy 裸 JSON 与 XLSX 走“导入”流程；仅带 v1 备份格式标识的 functions-only 包走“恢复”流程。服务端先校验预览，只有 phoenix_function 完全为空时才会在单一事务中保留源 ID 写入。"
      />

      <section class="pfd-data-section">
        <h2>导入文件</h2>
        <p v-if="!selectedFile" class="pfd-muted">请选择 example/functions_CAD_example.json（推荐）或同列结构的 .xlsx 文件。后端目录中的同名文件仅是开发期镜像，不作为页面使用说明。</p>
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
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { PnwPageLayout } from 'phoenix-wing';
import PfdDataManagementPrimary from '../components/PfdDataManagementPrimary.vue';
import { usePfdPagePrimaryContribution } from '../shell/PfdPrimaryContributions';
import { storage } from '/@/cool';
import { pfdFetchFunctionCatalog, type PfdFunctionCatalogItem } from '../api/PfdFunctionCatalogApi';
import {
  pfdImportFunctions,
  pfdExportLegacyFunctionBackup,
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
const currentDataCount = ref<number | null>(null);
const currentDataLoading = ref(false);
const currentDataStatus = ref('尚未读取当前可见功能资料。');
const isVersionedBackup = computed(() => Boolean(backupPayload.value));
const PFD_FUNCTION_BACKUP_FORMAT = 'phoenix-function-develop/function-backup';
const permissions = computed(() => {
  const values = storage.get('base.menuPerms');
  return Array.isArray(values) ? values.map(value => String(value).replace(/:/g, '/')) : [];
});
const hasPermission = (action: string) => permissions.value.includes(`phoenix-function-develop/function/${action}`);
const canImport = computed(() => hasPermission('import'));
const canFunctionRead = computed(() => hasPermission('read'));
const canBackupPreview = computed(() => hasPermission('backup/preview'));
const canBackupExport = computed(() => hasPermission('backup/export'));
const canBackupRestore = computed(() => hasPermission('backup/restore'));
const canChooseFile = computed(() => canImport.value || canBackupPreview.value);
const canCommit = computed(() => isVersionedBackup.value ? canBackupRestore.value : canImport.value);
const primarySections = reactive({ actions: true, stats: true, boundary: true });
/* Host capability 是唯一真源；不要在插件维护第二套用户或角色状态。 */

usePfdPagePrimaryContribution('/function-develop/data', {
  component: PfdDataManagementPrimary,
  props: { model: { sections: primarySections, busy, selectedFile, preview, currentDataCount, currentDataLoading, currentDataStatus, isVersionedBackup, canChooseFile, canCommit, canBackupExport, canFunctionRead, chooseFile, commitImport, exportFunctionBackup, exportCurrentFunctionsExcel, refreshCurrentDataState } },
});

const formatBytes = (value: number) => `${(value / 1024).toFixed(value < 1024 * 1024 ? 1 : 2)} ${value < 1024 * 1024 ? 'KB' : 'MB'}`;

function importErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string' && error.message) {
    return error.message;
  }
  return fallback;
}

/** 裸数组是 Legacy 导入，不得因为文件扩展名为 JSON 而误走备份恢复契约。 */
function isVersionedFunctionBackup(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
  const record = payload as Record<string, unknown>;
  return record.format === PFD_FUNCTION_BACKUP_FORMAT && record.schemaVersion === 1;
}

function chooseFile() {
  if (!canChooseFile.value) {
    ElMessage.warning('当前账号没有导入或备份预览权限');
    return;
  }
  fileInput.value?.click();
}

async function exportFunctionBackup() {
  if (!canBackupExport.value || busy.value) {
    ElMessage.warning('当前账号没有 Function 备份下载权限');
    return;
  }
  busy.value = true;
  try {
    const backup = await pfdExportLegacyFunctionBackup();
    const blob = new Blob([backup.content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backup.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    ElMessage.success(`已下载 ${backup.total} 条 functions-only 备份`);
  } catch (error) {
    ElMessage.error(importErrorMessage(error, '备份下载失败'));
  } finally {
    busy.value = false;
  }
}

/**
 * Legacy Excel 输出恢复为浏览器本地下载，只使用已经受 function:read 保护的
 * 当前资料和列配置；不向服务端回传表格、不创建 Host Output 或写数据库。
 */
async function exportCurrentFunctionsExcel() {
  if (!canFunctionRead.value || busy.value) {
    ElMessage.warning('当前账号没有读取 Function 资料的权限');
    return;
  }
  busy.value = true;
  try {
    const catalog = await pfdFetchFunctionCatalog();
    if (!catalog.functions.length) throw new Error('没有可导出的功能资料');
    const ExcelJS = (await import('../runtime/PfdExcelRuntime.js')).default;
    const columns = (catalog.functionListColumns || [])
      .filter(column => column.visible !== false && column.prop)
      .map(column => ({ key: column.prop, header: column.label || column.prop, width: Math.max(12, Math.min(40, Math.round((column.width || 120) / 8))) }));
    const fallbackColumns = [
      { key: 'id', header: 'ID', width: 10 }, { key: 'function', header: '功能名称', width: 32 },
      { key: 'targetYear', header: '目标年份', width: 12 }, { key: 'clientGroup', header: '自定义分组', width: 18 },
      { key: 'developGroup', header: '开发分组', width: 16 }, { key: 'personMonths', header: '人月', width: 12 },
      { key: 'outsourceCost', header: '外包费用', width: 16 },
    ];
    const exportColumns = columns.length ? columns : fallbackColumns;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('功能资料');
    worksheet.columns = exportColumns;
    for (const item of catalog.functions) {
      const row: Record<string, unknown> = {};
      for (const column of exportColumns) {
        const value = item[column.key as keyof PfdFunctionCatalogItem];
        row[column.key] = value && typeof value === 'object' ? JSON.stringify(value) : value ?? '';
      }
      worksheet.addRow(row);
    }
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF409EFF' } };
    worksheet.views = [{ state: 'frozen', ySplit: 1 }];
    const blob = new Blob([await workbook.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `功能列表_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    ElMessage.success(`已本地导出 ${catalog.functions.length} 条功能资料`);
  } catch (error) {
    ElMessage.error(importErrorMessage(error, '导出 Excel 失败'));
  } finally {
    busy.value = false;
  }
}

/** 只通过已有 function:read 读取可见资料；不探测或直连数据库表。 */
async function refreshCurrentDataState() {
  if (!canFunctionRead.value) {
    currentDataCount.value = null;
    currentDataStatus.value = '当前账号没有读取 Function 资料的权限。';
    return;
  }
  currentDataLoading.value = true;
  try {
    const catalog = await pfdFetchFunctionCatalog();
    currentDataCount.value = catalog.functions.length;
    currentDataStatus.value = '当前可见功能数来自已授权的 function:read；导入是否锁定仍以文件预检的服务端结果为准。';
  } catch (error) {
    currentDataCount.value = null;
    currentDataStatus.value = importErrorMessage(error, '当前功能资料读取失败');
  } finally {
    currentDataLoading.value = false;
  }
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
    const jsonPayload = file.name.toLowerCase().endsWith('.json')
      ? JSON.parse(await file.text()) as unknown
      : undefined;
    if (isVersionedFunctionBackup(jsonPayload)) {
      if (!canBackupPreview.value) throw new Error('当前账号没有 Function 备份预览权限');
      const result = await pfdPreviewLegacyFunctionBackup(jsonPayload);
      backupPayload.value = jsonPayload;
      backupPreview.value = result;
      preview.value = result;
    } else {
      if (!canImport.value) throw new Error('当前账号没有功能资料导入权限');
      preview.value = await pfdPreviewFunctionImport(file);
    }
    ElMessage.success(`已完成 ${preview.value.total} 条资料的只读预览`);
  } catch (error) {
    selectedFile.value = undefined;
    ElMessage.error(importErrorMessage(error, '导入文件预览失败'));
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
    currentDataCount.value = result.inserted;
    currentDataStatus.value = '导入已完成；当前可见功能数已按本次服务端结果更新。';
  } catch (error) {
    ElMessage.error(importErrorMessage(error, '导入失败'));
  } finally {
    busy.value = false;
  }
}

onMounted(() => { void refreshCurrentDataState(); });
</script>

<style scoped>
.pfd-data-management { min-height: 100%; padding: 10px; color: var(--el-text-color-regular); }.pfd-data-section { margin-top: 16px; padding: 16px; border: 1px solid var(--el-border-color); border-radius: 0; background: var(--el-bg-color); }.pfd-data-section h2 { margin: 0 0 12px; font-size: 16px; color: var(--el-text-color-primary); }.pfd-muted { margin: 0; color: var(--el-text-color-secondary); }.pfd-import-input { display: none; }.pfd-import-preview, .pfd-backup-metadata { width: 100%; margin-top: 12px; }.pfd-data-boundary { border-left: 3px solid var(--el-color-warning); }.pfd-data-boundary p { margin: 0; color: var(--el-text-color-secondary); line-height: 1.75; }
</style>
