import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { pfdBuildFunctionImportPreview } from '../midway/phoenix-function-develop/domain/PfdFunctionImport.ts';

const example = JSON.parse(await readFile(new URL('../../../example/functions_CAD_example.json', import.meta.url), 'utf8'));

test('Pfd Function 导入：example JSON 保留 30 条源 ID 和核心字段', () => {
  const preview = pfdBuildFunctionImportPreview(example);
  assert.equal(preview.total, 30);
  assert.deepEqual(preview.ids, Array.from({ length: 30 }, (_, index) => index + 1));
  assert.deepEqual(preview.items[0], {
    id: 1,
    function: '草图绘制基础功能',
    competitor: 'CATIA',
    competitorMore: 'NX',
    targetYear: 2025,
    phase: '1期',
    personMonths: 8,
    outsourceCost: 0,
    clientGroup: '参数化建模',
    tag: '核心',
    developGroup: 'CAA',
    fatherFunctionId: 0,
    fatherFunction: undefined,
    attributes: undefined,
    remark: undefined,
    requirementDetail: undefined,
    adoptedEvaluationId: 0,
  });
});

test('Pfd Function 导入：重复 ID、缺失必填字段和非数组都会在写库前拒绝', () => {
  assert.throws(() => pfdBuildFunctionImportPreview({}), /数组/);
  assert.throws(() => pfdBuildFunctionImportPreview([
    example[0],
    { ...example[0], function: '重复 ID' },
  ]), /重复 ID/);
  assert.throws(() => pfdBuildFunctionImportPreview([
    { ...example[0], function: '' },
  ]), /function/);
});
