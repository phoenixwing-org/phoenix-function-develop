import assert from 'node:assert/strict';
import { mkdtemp, cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const consumerRoot = await mkdtemp(resolve(tmpdir(), 'pfd-function-import-runtime-'));
const runtimeSource = resolve('packages/admin-plugin/midway/phoenix-function-develop/runtime/PfdFunctionImportExcelRuntime.cjs');
const runtimeTarget = resolve(consumerRoot, 'runtime', 'PfdFunctionImportExcelRuntime.cjs');
const jsonSource = resolve('example/functions_CAD_example.json');
const xlsxSource = resolve('example/functions_CAD_example.xlsx');
const jsonTarget = resolve(consumerRoot, 'functions_CAD_example.json');
const xlsxTarget = resolve(consumerRoot, 'functions_CAD_example.xlsx');

try {
  await mkdir(resolve(consumerRoot, 'runtime'), { recursive: true });
  await cp(runtimeSource, runtimeTarget);
  await cp(jsonSource, jsonTarget);
  await cp(xlsxSource, xlsxTarget);
  const consumer = resolve(consumerRoot, 'PfdVerifyConsumer.cjs');
  await writeFile(consumer, `
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const runtime = require('./runtime/PfdFunctionImportExcelRuntime.cjs');
(async () => {
  const json = await runtime.pfdBuildFunctionFileImportPreview({ data: readFileSync('./functions_CAD_example.json'), filename: 'functions_CAD_example.json' });
  const xlsx = await runtime.pfdBuildFunctionFileImportPreview({ data: readFileSync('./functions_CAD_example.xlsx'), filename: 'functions_CAD_example.xlsx' });
  assert.equal(json.total, 30);
  assert.equal(xlsx.total, 30);
  assert.equal(json.items[0].personMonths, 8);
  assert.equal(xlsx.items[0].personMonths, 9);
  process.stdout.write(JSON.stringify({ json: json.total, xlsx: xlsx.total }));
})().catch(error => { console.error(error); process.exitCode = 1; });
`);
  const result = spawnSync(process.execPath, [consumer], {
    cwd: consumerRoot,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.deepEqual(JSON.parse(result.stdout), { json: 30, xlsx: 30 });
  console.log(`Function Excel 运行时独立消费者通过：Node ${process.version}，仅复制 CJS 制品与两份样例。`);
} finally {
  await rm(consumerRoot, { recursive: true, force: true });
}
