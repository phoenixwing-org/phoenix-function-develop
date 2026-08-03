import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/PfdDataManagementMigration.vue', import.meta.url), 'utf8');
const failures = [];

for (const anchor of ['PnwPageLayout title="数据管理"', '选择数据文件', 'pfdPreviewFunctionImport', 'pfdImportFunctions', 'pfdPreviewLegacyFunctionBackup', 'pfdRestoreLegacyFunctionBackup', 'SHA-256', 'canImport', '旧 PostgreSQL 表不能从浏览器直接复制']) {
  if (!source.includes(anchor)) failures.push(`数据管理缺少导入安全锚点：${anchor}`);
}
if (source.includes('PfdMigrationPlaceholder')) failures.push('数据管理仍是占位页');
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Function 数据管理 UI：JSON/XLSX 预览、空库确认导入与旧库受控迁移边界已固定。');
}
