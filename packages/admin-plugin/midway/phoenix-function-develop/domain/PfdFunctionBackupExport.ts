import {
  PFD_LEGACY_FUNCTION_BACKUP_FORMAT,
  PFD_LEGACY_FUNCTION_BACKUP_SCHEMA_VERSION,
  pfdCreateLegacyFunctionBackupPackage,
  pfdSerializeLegacyFunctionBackupPackage,
  type PfdLegacyFunctionBackupIntegrity,
} from './PfdLegacyFunctionBackup';

export type PfdFunctionBackupExport = {
  fileName: string;
  content: string;
  total: number;
  format: typeof PFD_LEGACY_FUNCTION_BACKUP_FORMAT;
  schemaVersion: typeof PFD_LEGACY_FUNCTION_BACKUP_SCHEMA_VERSION;
  createdAt: string;
  integrity: PfdLegacyFunctionBackupIntegrity;
};

function pfdBackupFileTimestamp(createdAt: string): string {
  return createdAt.replace(/[-:]/g, '').replace('.000', '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * 生成可下载的 functions-only v1 包。
 *
 * 这里不重新实现字段白名单、规范化或 SHA-256：全部交给
 * PfdLegacyFunctionBackup，导出和随后导入使用同一条领域契约。
 */
export function pfdBuildFunctionBackupExport(
  functions: unknown,
  producerVersion: string,
  createdAt: string,
): PfdFunctionBackupExport {
  const pack = pfdCreateLegacyFunctionBackupPackage(
    functions,
    { product: 'phoenix-function-develop', version: producerVersion },
    createdAt,
  );
  return {
    fileName: `functions-only-backup-${pfdBackupFileTimestamp(pack.createdAt)}.json`,
    content: pfdSerializeLegacyFunctionBackupPackage(pack),
    total: pack.payload.functions.length,
    format: pack.format,
    schemaVersion: pack.schemaVersion,
    createdAt: pack.createdAt,
    integrity: pack.integrity,
  };
}
