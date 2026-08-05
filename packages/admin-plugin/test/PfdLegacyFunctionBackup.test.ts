import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {
  pfdBuildLegacyFunctionBackupPreview,
  pfdCreateLegacyFunctionBackupPackage,
  pfdSerializeLegacyFunctionBackupPackage,
} from '../midway/phoenix-function-develop/domain/PfdLegacyFunctionBackup.ts';
import { pfdBuildFunctionBackupExport } from '../midway/phoenix-function-develop/domain/PfdFunctionBackupExport.ts';

const pfdRecord = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  function: '草图绘制基础功能',
  competitor: 'CATIA',
  targetYear: 2026,
  personMonths: 8,
  outsourceCost: 0,
  clientGroup: '基础建模',
  tag: '核心',
  developGroup: 'PFD',
  fatherFunctionId: 0,
  adoptedEvaluationId: 0,
  ...overrides,
});

test('Pfd 版本化备份：确定性序列化、UTF-8 字节长度和 SHA-256 不受对象键顺序影响', () => {
  const first = pfdCreateLegacyFunctionBackupPackage([pfdRecord()], { product: 'legacy', version: '0.2.1' }, '2026-08-03T00:00:00.000Z');
  const second = pfdCreateLegacyFunctionBackupPackage([{ developGroup: 'PFD', tag: '核心', clientGroup: '基础建模', outsourceCost: 0, personMonths: 8, targetYear: 2026, competitor: 'CATIA', function: '草图绘制基础功能', id: 1, fatherFunctionId: 0, adoptedEvaluationId: 0 }], { version: '0.2.1', product: 'legacy' }, '2026-08-03T00:00:00.000Z');
  const payloadText = pfdSerializeLegacyFunctionBackupPackage(first).match(/"payload":(\{.*\}),"producer"/)![1];
  assert.equal(first.integrity.payloadSha256, second.integrity.payloadSha256);
  assert.equal(first.integrity.payloadByteLength, Buffer.byteLength(payloadText, 'utf8'));
  assert.equal(first.integrity.payloadSha256, createHash('sha256').update(Buffer.from(payloadText, 'utf8')).digest('hex'));
  assert.equal(pfdSerializeLegacyFunctionBackupPackage(first), pfdSerializeLegacyFunctionBackupPackage(second));
});

test('Pfd 版本化备份：仅 functions 数据集、固定版本和匹配 checksum 才能通过', () => {
  const pack = pfdCreateLegacyFunctionBackupPackage([pfdRecord()], { product: 'phoenix-function-develop-legacy', version: '0.2.1' }, '2026-08-03T00:00:00.000Z');
  const preview = pfdBuildLegacyFunctionBackupPreview(pack);
  assert.equal(preview.source, 'versioned-package');
  assert.equal(preview.total, 1);
  assert.equal(preview.declaredIntegrity?.payloadSha256, pack.integrity.payloadSha256);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview({ ...pack, integrity: { ...pack.integrity, payloadSha256: '0'.repeat(64) } }), /SHA-256/);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview({ ...pack, format: 'other' }), /format/);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview({ ...pack, schemaVersion: 2 }), /schemaVersion/);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview({ ...pack, producer: { product: '', version: '0.2.1' } }), /producer/);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview({ ...pack, createdAt: '2026-08-03' }), /ISO/);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview({ ...pack, payload: { functions: [], plans: [] } }), /只支持 functions/);
});

test('Pfd 版本化备份下载：服务端下载内容复用 canonical 包，且不包含非 functions 数据集', () => {
  const exported = pfdBuildFunctionBackupExport([pfdRecord()], '0.2.1-admin.11', '2026-08-05T00:00:00.000Z');
  const pack = JSON.parse(exported.content);
  const preview = pfdBuildLegacyFunctionBackupPreview(pack);
  assert.equal(exported.fileName, 'functions-only-backup-20260805T000000Z.json');
  assert.equal(exported.total, 1);
  assert.equal(exported.format, 'phoenix-function-develop/function-backup');
  assert.equal(exported.schemaVersion, 1);
  assert.equal(pack.producer.product, 'phoenix-function-develop');
  assert.equal(pack.producer.version, '0.2.1-admin.11');
  assert.deepEqual(Object.keys(pack.payload), ['functions']);
  assert.equal(preview.normalizedIntegrity.payloadSha256, exported.integrity.payloadSha256);
});

test('Pfd Legacy 裸数组：别名、缓存字段、评估引用和软删除都有确定性修正明细', () => {
  const input = [pfdRecord({ function: undefined, functionName: '  Legacy 名称  ', fatherFunction: undefined, fatherFunctionName: ' 父功能 ', adoptedEvaluator: '旧评估人', adoptedEvaluationId: 9, deletedAt: '2025-01-01T00:00:00.000Z' })];
  const snapshot = structuredClone(input);
  const preview = pfdBuildLegacyFunctionBackupPreview(input);
  assert.equal(preview.source, 'legacy-array');
  assert.equal(preview.items[0].function, 'Legacy 名称');
  assert.equal(preview.items[0].fatherFunction, '父功能');
  assert.equal(preview.items[0].adoptedEvaluationId, 0);
  assert.deepEqual(input, snapshot);
  assert.deepEqual(preview.corrections.map(item => `${item.field}:${item.action}`), [
    'functionName:rename', 'fatherFunctionName:rename', 'adoptedEvaluator:drop', 'deletedAt:drop', 'adoptedEvaluationId:reset', 'function:normalize', 'fatherFunction:normalize',
  ]);
});

test('Pfd Legacy 备份：拒绝未知字段、重复 ID/名称、必填/类型/年份与负值', () => {
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview([pfdRecord({ mystery: true })]), /未支持字段/);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview([pfdRecord(), pfdRecord()]), /重复 ID/);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview([pfdRecord(), pfdRecord({ id: 2, function: '草图绘制基础功能' })]), /重复功能名称/);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview([pfdRecord({ function: 7 })]), /非空字符串/);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview([pfdRecord({ targetYear: 1800 })]), /1900/);
  assert.throws(() => pfdBuildLegacyFunctionBackupPreview([pfdRecord({ personMonths: -1 })]), /不得为负数/);
});
