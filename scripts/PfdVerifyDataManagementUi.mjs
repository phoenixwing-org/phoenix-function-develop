import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdDataManagementMigration.vue', import.meta.url), 'utf8');
const primary = await readFile(new URL('../packages/admin-plugin/vue/phoenix-function-develop/components/PfdDataManagementPrimary.vue', import.meta.url), 'utf8');
const failures = [];

for (const anchor of ['PnwPageLayout title="数据管理"', 'example/functions_CAD_example.json', 'pfdPreviewFunctionImport', 'pfdImportFunctions', 'pfdPreviewLegacyFunctionBackup', 'pfdRestoreLegacyFunctionBackup', 'PFD_FUNCTION_BACKUP_FORMAT', 'isVersionedFunctionBackup(jsonPayload)', 'SHA-256', 'canImport', '旧 PostgreSQL 表不能从浏览器直接复制', 'PfdDataManagementPrimary']) {
  if (!source.includes(anchor)) failures.push(`数据管理缺少导入安全锚点：${anchor}`);
}
if (source.includes('PfdMigrationPlaceholder')) failures.push('数据管理仍是占位页');
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
for (const marker of ['数据操作', '数据统计', '数据库状态', '选择数据文件', '下载 functions-only 备份', '本地导出 Excel', '当前可见功能', '导入锁定记录']) {
  if (!primary.includes(marker)) throw new Error(`数据管理 Primary 未恢复 Legacy 信息层级：${marker}`);
}
if (source.includes('pfd-data-overview')) throw new Error('数据操作/统计仍重复滞留在 Editor，未迁入框架 Primary');
if (!source.includes('pfdFetchFunctionCatalog') || !source.includes('refreshCurrentDataState')) throw new Error('数据管理未通过 function:read 恢复当前可见功能统计');
if (
  !source.includes('exportCurrentFunctionsExcel') ||
  !(
    source.includes("await import('exceljs')") ||
    source.includes("PfdExcelRuntime") ||
    source.includes('../runtime/PfdExcelRuntime.js')
  )
) throw new Error('数据管理没有保真恢复浏览器本地 Excel 导出');

console.log('Function 数据管理 UI：JSON/XLSX 预览、Legacy 数据操作/统计层级、空库确认导入、浏览器本地 Excel 导出与旧库受控迁移边界已固定。');
}
