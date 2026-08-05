import { service } from '/@/cool';
import type { PfdFunctionCatalogItem } from './PfdFunctionCatalogApi';

const PFD_MODULE_API_PREFIX = 'admin/phoenix-function-develop';

export type PfdFunctionImportResult = {
  total: number;
  inserted: number;
  updated: 0;
  ids: number[];
};

export type PfdFunctionImportPreview = {
  dryRun: true;
  total: number;
  ids: number[];
  canCommit: boolean;
  existingCount: number;
  sample: PfdFunctionCatalogItem[];
};

export type PfdLegacyFunctionBackupPreview = PfdFunctionImportPreview & {
  source: 'versioned-package' | 'legacy-array';
  schemaVersion: number | null;
  producer: { product: string; version: string } | null;
  createdAt: string | null;
  integrity: { algorithm: 'sha256'; payloadSha256: string; payloadByteLength: number };
  corrections: Array<{ row: number; field: string; action: string; message: string }>;
};

export type PfdLegacyFunctionBackupExport = {
  fileName: string;
  content: string;
  total: number;
  format: 'phoenix-function-develop/function-backup';
  schemaVersion: 1;
  createdAt: string;
  integrity: { algorithm: 'sha256'; payloadSha256: string; payloadByteLength: number };
};

const pfdImportForm = (file: File, mode: 'preview' | 'commit') => {
  const form = new FormData();
  form.append('mode', mode);
  // Cool Admin 的标准上传字段名；Midway 的 @Files() 会统一收集该字段。
  form.append('file', file);
  return form;
};

/** 仅允许空库导入；服务端负责字段校验、事务与 PostgreSQL sequence 对齐。 */
export async function pfdPreviewFunctionImport(file: File): Promise<PfdFunctionImportPreview> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/function/import`,
    method: 'POST',
    data: pfdImportForm(file, 'preview'),
    headers: { 'Content-Type': 'multipart/form-data' },
  }) as Promise<PfdFunctionImportPreview>;
}

export async function pfdImportFunctions(file: File): Promise<PfdFunctionImportResult> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/function/import`,
    method: 'POST',
    data: pfdImportForm(file, 'commit'),
    headers: { 'Content-Type': 'multipart/form-data' },
  }) as Promise<PfdFunctionImportResult>;
}

/** 版本化 functions-only 包的预览和恢复；用户、权限和其他数据集不在此契约内。 */
export async function pfdPreviewLegacyFunctionBackup(data: unknown): Promise<PfdLegacyFunctionBackupPreview> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/function/backup/preview`,
    method: 'POST',
    data: { data },
  }) as Promise<PfdLegacyFunctionBackupPreview>;
}

/** 由服务端以当前可见资料生成 functions-only v1 包；浏览器只负责下载字节。 */
export async function pfdExportLegacyFunctionBackup(): Promise<PfdLegacyFunctionBackupExport> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/function/backup/export`,
    method: 'GET',
  }) as Promise<PfdLegacyFunctionBackupExport>;
}

export async function pfdRestoreLegacyFunctionBackup(data: unknown): Promise<PfdFunctionImportResult> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/function/backup/restore`,
    method: 'POST',
    data: { data },
  }) as Promise<PfdFunctionImportResult>;
}
