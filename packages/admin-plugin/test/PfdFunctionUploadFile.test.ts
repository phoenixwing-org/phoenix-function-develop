import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pfdReadSingleUploadedFunctionFile, pfdReadUploadedFunctionFile } from '../midway/phoenix-function-develop/domain/PfdFunctionUploadFile.ts';

const runtimeRequire = createRequire(import.meta.url);
const { pfdBuildFunctionFileImportPreview } = runtimeRequire('../midway/phoenix-function-develop/runtime/PfdFunctionImportExcelRuntime.cjs');

test('Pfd Function 上传适配：Buffer 与 Host 临时文件路径都归一为受限 Buffer', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pfd-upload-file-'));
  try {
    const file = join(root, 'fixture.json');
    await writeFile(file, '[{"id":1}]', 'utf8');
    assert.equal(pfdReadUploadedFunctionFile({ data: Buffer.from('[{"id":2}]'), filename: 'buffer.json' })?.data.toString('utf8'), '[{"id":2}]');
    assert.equal(pfdReadUploadedFunctionFile({ data: file, filename: 'fixture.json' })?.data.toString('utf8'), '[{"id":1}]');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Pfd Function 上传适配：拒绝符号链接、目录、超限和不可读取临时路径', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pfd-upload-file-'));
  try {
    const file = join(root, 'fixture.json');
    const link = join(root, 'fixture-link.json');
    const oversized = join(root, 'oversized.json');
    await writeFile(file, '[]', 'utf8');
    await symlink(file, link);
    await writeFile(oversized, Buffer.alloc(5 * 1024 * 1024 + 1));
    assert.throws(() => pfdReadUploadedFunctionFile({ data: link }), /临时文件无效/);
    assert.throws(() => pfdReadUploadedFunctionFile({ data: root }), /临时文件无效/);
    assert.throws(() => pfdReadUploadedFunctionFile({ data: oversized }), /不得超过 5 MB/);
    assert.throws(() => pfdReadUploadedFunctionFile({ data: join(root, 'missing.json') }), /不可读取/);
    assert.throws(() => pfdReadUploadedFunctionFile({ data: Buffer.alloc(0) }), /不能为空/);
    assert.throws(() => pfdReadSingleUploadedFunctionFile([{ data: Buffer.from('[]') }, { data: Buffer.from('[]') }]), /一次只能导入一个文件/);
    await assert.rejects(
      () => pfdBuildFunctionFileImportPreview({ data: Buffer.from('{not-json'), filename: 'broken.json' }),
      /JSON 文件格式错误/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
