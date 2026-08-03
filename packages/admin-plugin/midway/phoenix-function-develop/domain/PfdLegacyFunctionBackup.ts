import { createHash } from 'node:crypto';
import {
  pfdBuildFunctionImportPreview,
  type PfdFunctionImportItem,
} from './PfdFunctionImport';

export const PFD_LEGACY_FUNCTION_BACKUP_FORMAT = 'phoenix-function-develop/function-backup';
export const PFD_LEGACY_FUNCTION_BACKUP_SCHEMA_VERSION = 1;

const PFD_FUNCTION_FIELDS = new Set([
  'id',
  'function',
  'functionName',
  'competitor',
  'competitorMore',
  'targetYear',
  'phase',
  'personMonths',
  'outsourceCost',
  'clientGroup',
  'tag',
  'developGroup',
  'fatherFunctionId',
  'fatherFunction',
  'fatherFunctionName',
  'attributes',
  'remark',
  'requirementDetail',
  'adoptedEvaluationId',
  'adoptedEvaluator',
  'deletedAt',
]);

export type PfdLegacyFunctionBackupProducer = {
  product: string;
  version: string;
};

export type PfdLegacyFunctionBackupIntegrity = {
  algorithm: 'sha256';
  payloadSha256: string;
  payloadByteLength: number;
};

export type PfdLegacyFunctionBackupPackage = {
  format: typeof PFD_LEGACY_FUNCTION_BACKUP_FORMAT;
  schemaVersion: typeof PFD_LEGACY_FUNCTION_BACKUP_SCHEMA_VERSION;
  producer: PfdLegacyFunctionBackupProducer;
  createdAt: string;
  payload: {
    functions: PfdFunctionImportItem[];
  };
  integrity: PfdLegacyFunctionBackupIntegrity;
};

export type PfdLegacyFunctionBackupCorrection = {
  row: number;
  field: string;
  action: 'rename' | 'normalize' | 'reset' | 'drop';
  message: string;
};

export type PfdLegacyFunctionBackupPreview = {
  source: 'versioned-package' | 'legacy-array';
  schemaVersion: number | null;
  producer: PfdLegacyFunctionBackupProducer | null;
  createdAt: string | null;
  declaredIntegrity: PfdLegacyFunctionBackupIntegrity | null;
  normalizedIntegrity: PfdLegacyFunctionBackupIntegrity;
  total: number;
  ids: number[];
  items: PfdFunctionImportItem[];
  corrections: PfdLegacyFunctionBackupCorrection[];
};

function pfdStableJson(value: unknown): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('备份包不能包含非有限数值');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(item => item === undefined ? 'null' : pfdStableJson(item)).join(',')}]`;
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).filter(key => record[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${pfdStableJson(record[key])}`).join(',')}}`;
  }
  throw new Error('备份包只能包含 JSON 可表达的数据类型');
}

function pfdBuildIntegrity(payload: unknown): PfdLegacyFunctionBackupIntegrity {
  const bytes = Buffer.from(pfdStableJson(payload), 'utf8');
  return {
    algorithm: 'sha256',
    payloadSha256: createHash('sha256').update(bytes).digest('hex'),
    payloadByteLength: bytes.length,
  };
}

function pfdRequireRecord(value: unknown, message: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(message);
  return value as Record<string, unknown>;
}

function pfdIsCanonicalIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString() === value;
}

function pfdRequireText(value: unknown, field: string, row: number, corrections: PfdLegacyFunctionBackupCorrection[]): string {
  if (typeof value !== 'string') throw new Error(`第 ${row} 行字段 ${field} 必须是非空字符串`);
  const text = value.trim();
  if (!text) throw new Error(`第 ${row} 行字段 ${field} 不能为空`);
  if (text !== value) corrections.push({ row, field, action: 'normalize', message: `已去除 ${field} 首尾空白` });
  return text;
}

function pfdRequireInteger(value: unknown, field: string, row: number, corrections: PfdLegacyFunctionBackupCorrection[], fallback = 0): number {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(parsed)) throw new Error(`第 ${row} 行字段 ${field} 必须是整数`);
  if (typeof value !== 'number') corrections.push({ row, field, action: 'normalize', message: `已将 ${field} 转为整数` });
  return parsed;
}

function pfdRequireNumber(value: unknown, field: string, row: number, corrections: PfdLegacyFunctionBackupCorrection[], fallback = 0): number {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`第 ${row} 行字段 ${field} 必须是有限数字`);
  if (typeof value !== 'number') corrections.push({ row, field, action: 'normalize', message: `已将 ${field} 转为数字` });
  return parsed;
}

function pfdOptionalText(value: unknown, field: string, row: number, corrections: PfdLegacyFunctionBackupCorrection[]): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return pfdRequireText(value, field, row, corrections);
}

function pfdNormalizeFunctionRows(input: unknown): { rows: PfdFunctionImportItem[]; corrections: PfdLegacyFunctionBackupCorrection[] } {
  if (!Array.isArray(input)) throw new Error('备份包 payload.functions 必须是数组');
  const corrections: PfdLegacyFunctionBackupCorrection[] = [];
  const normalized = input.map((source, index) => {
    const row = index + 1;
    const raw = pfdRequireRecord(source, `第 ${row} 行必须是对象`);
    const unknown = Object.keys(raw).filter(field => !PFD_FUNCTION_FIELDS.has(field));
    if (unknown.length) throw new Error(`第 ${row} 行存在未支持字段：${unknown.sort().join(', ')}`);

    const functionValue = raw.function ?? raw.functionName;
    if (raw.function === undefined && raw.functionName !== undefined) corrections.push({ row, field: 'functionName', action: 'rename', message: '已映射 Legacy functionName 到 function' });
    const fatherFunctionValue = raw.fatherFunction ?? raw.fatherFunctionName;
    if (raw.fatherFunction === undefined && raw.fatherFunctionName !== undefined) corrections.push({ row, field: 'fatherFunctionName', action: 'rename', message: '已映射 Legacy fatherFunctionName 到 fatherFunction' });
    if (raw.adoptedEvaluator !== undefined) corrections.push({ row, field: 'adoptedEvaluator', action: 'drop', message: '评估人是旧前端缓存字段，v1 不迁移评估数据，已丢弃' });
    if (raw.deletedAt !== undefined && raw.deletedAt !== null) corrections.push({ row, field: 'deletedAt', action: 'drop', message: '软删除历史不属于 v1 可见功能数据集，已丢弃' });

    const id = pfdRequireInteger(raw.id, 'id', row, corrections);
    if (id <= 0) throw new Error(`第 ${row} 行字段 id 必须大于 0`);
    const targetYear = pfdRequireInteger(raw.targetYear, 'targetYear', row, corrections);
    if (targetYear < 1900 || targetYear > 2200) throw new Error(`第 ${row} 行字段 targetYear 必须在 1900–2200 之间`);
    const personMonths = pfdRequireNumber(raw.personMonths, 'personMonths', row, corrections);
    const outsourceCost = pfdRequireNumber(raw.outsourceCost, 'outsourceCost', row, corrections);
    if (personMonths < 0 || outsourceCost < 0) throw new Error(`第 ${row} 行的人月和外包费用不得为负数`);
    const adoptedEvaluationId = pfdRequireInteger(raw.adoptedEvaluationId, 'adoptedEvaluationId', row, corrections);
    if (adoptedEvaluationId !== 0) corrections.push({ row, field: 'adoptedEvaluationId', action: 'reset', message: 'v1 不迁移评估记录，已重置采纳评估引用为 0' });
    if (raw.attributes !== undefined && (raw.attributes === null || typeof raw.attributes !== 'object' || Array.isArray(raw.attributes))) {
      throw new Error(`第 ${row} 行字段 attributes 必须是对象`);
    }

    return {
      id,
      function: pfdRequireText(functionValue, 'function', row, corrections),
      competitor: pfdRequireText(raw.competitor, 'competitor', row, corrections),
      competitorMore: pfdOptionalText(raw.competitorMore, 'competitorMore', row, corrections),
      targetYear,
      phase: pfdOptionalText(raw.phase, 'phase', row, corrections),
      personMonths,
      outsourceCost,
      clientGroup: pfdRequireText(raw.clientGroup, 'clientGroup', row, corrections),
      tag: pfdRequireText(raw.tag, 'tag', row, corrections),
      developGroup: pfdRequireText(raw.developGroup, 'developGroup', row, corrections),
      fatherFunctionId: pfdRequireInteger(raw.fatherFunctionId, 'fatherFunctionId', row, corrections),
      fatherFunction: pfdOptionalText(fatherFunctionValue, 'fatherFunction', row, corrections),
      attributes: raw.attributes as Record<string, unknown> | undefined,
      remark: pfdOptionalText(raw.remark, 'remark', row, corrections),
      requirementDetail: pfdOptionalText(raw.requirementDetail, 'requirementDetail', row, corrections),
      adoptedEvaluationId: 0,
    } satisfies PfdFunctionImportItem;
  });
  const preview = pfdBuildFunctionImportPreview(normalized);
  const functionNames = new Set<string>();
  for (const item of preview.items) {
    const normalizedName = item.function.toLocaleLowerCase('zh-CN');
    if (functionNames.has(normalizedName)) throw new Error(`导入数据存在重复功能名称：${item.function}`);
    functionNames.add(normalizedName);
  }
  return { rows: preview.items, corrections };
}

function pfdReadVersionedPackage(input: unknown): {
  producer: PfdLegacyFunctionBackupProducer;
  createdAt: string;
  payload: { functions: unknown[] };
  integrity: PfdLegacyFunctionBackupIntegrity;
} {
  const pack = pfdRequireRecord(input, '版本化备份包必须是对象');
  const allowed = new Set(['format', 'schemaVersion', 'producer', 'createdAt', 'payload', 'integrity']);
  const unknown = Object.keys(pack).filter(field => !allowed.has(field));
  if (unknown.length) throw new Error(`备份包存在未支持字段：${unknown.sort().join(', ')}`);
  if (pack.format !== PFD_LEGACY_FUNCTION_BACKUP_FORMAT) throw new Error('备份包 format 不受支持');
  if (pack.schemaVersion !== PFD_LEGACY_FUNCTION_BACKUP_SCHEMA_VERSION) throw new Error(`备份包 schemaVersion 不受支持：${String(pack.schemaVersion)}`);
  const producer = pfdRequireRecord(pack.producer, '备份包 producer 必须是对象');
  if (typeof producer.product !== 'string' || !producer.product || typeof producer.version !== 'string' || !producer.version) throw new Error('备份包 producer 必须包含 product 和 version');
  if (!pfdIsCanonicalIsoTimestamp(pack.createdAt)) throw new Error('备份包 createdAt 必须是规范 ISO 时间');
  const payload = pfdRequireRecord(pack.payload, '备份包 payload 必须是对象');
  if (Object.keys(payload).length !== 1 || !Array.isArray(payload.functions)) throw new Error('v1 备份包只支持 functions 数据集；不支持 plan/config/evaluation/action/user/permission');
  const integrity = pfdRequireRecord(pack.integrity, '备份包 integrity 必须是对象');
  if (integrity.algorithm !== 'sha256' || typeof integrity.payloadSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(integrity.payloadSha256) || !Number.isSafeInteger(integrity.payloadByteLength)) {
    throw new Error('备份包 integrity 必须包含 sha256、payloadSha256 和 payloadByteLength');
  }
  const actualIntegrity = pfdBuildIntegrity(payload);
  if (integrity.payloadSha256 !== actualIntegrity.payloadSha256 || integrity.payloadByteLength !== actualIntegrity.payloadByteLength) throw new Error('备份包 payload SHA-256 或字节长度不匹配');
  return {
    producer: { product: producer.product, version: producer.version },
    createdAt: pack.createdAt,
    payload: { functions: payload.functions },
    integrity: actualIntegrity,
  };
}

/**
 * 解析旧站裸 functions 数组或 v1 版本化 functions 备份包。
 * 这只是领域预览：不会访问数据库，也不会接受其他产品/Host 数据集。
 */
export function pfdBuildLegacyFunctionBackupPreview(input: unknown): PfdLegacyFunctionBackupPreview {
  if (Array.isArray(input)) {
    const normalized = pfdNormalizeFunctionRows(input);
    const normalizedIntegrity = pfdBuildIntegrity({ functions: normalized.rows });
    return {
      source: 'legacy-array', schemaVersion: null, producer: null, createdAt: null, declaredIntegrity: null,
      normalizedIntegrity, total: normalized.rows.length, ids: normalized.rows.map(item => item.id).sort((left, right) => left - right), items: normalized.rows, corrections: normalized.corrections,
    };
  }
  const pack = pfdReadVersionedPackage(input);
  const normalized = pfdNormalizeFunctionRows(pack.payload.functions);
  return {
    source: 'versioned-package', schemaVersion: PFD_LEGACY_FUNCTION_BACKUP_SCHEMA_VERSION, producer: pack.producer, createdAt: pack.createdAt, declaredIntegrity: pack.integrity,
    normalizedIntegrity: pfdBuildIntegrity({ functions: normalized.rows }), total: normalized.rows.length, ids: normalized.rows.map(item => item.id).sort((left, right) => left - right), items: normalized.rows, corrections: normalized.corrections,
  };
}

/** 供受控运维导出器/将来 API 使用：生成 v1 functions-only 备份包。 */
export function pfdCreateLegacyFunctionBackupPackage(
  functions: unknown,
  producer: PfdLegacyFunctionBackupProducer,
  createdAt: string,
): PfdLegacyFunctionBackupPackage {
  if (typeof producer.product !== 'string' || !producer.product || typeof producer.version !== 'string' || !producer.version) throw new Error('producer 必须包含 product 和 version');
  if (!pfdIsCanonicalIsoTimestamp(createdAt)) throw new Error('createdAt 必须是规范 ISO 时间');
  const preview = pfdBuildLegacyFunctionBackupPreview(functions);
  const payload = { functions: preview.items };
  return {
    format: PFD_LEGACY_FUNCTION_BACKUP_FORMAT,
    schemaVersion: PFD_LEGACY_FUNCTION_BACKUP_SCHEMA_VERSION,
    producer: { product: producer.product, version: producer.version },
    createdAt,
    payload,
    integrity: pfdBuildIntegrity(payload),
  };
}

/** 用于测试和受控 CLI 的确定性 JSON 序列化。 */
export function pfdSerializeLegacyFunctionBackupPackage(pack: PfdLegacyFunctionBackupPackage): string {
  return pfdStableJson(pack);
}
