import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';

const runtimeRequire = createRequire(import.meta.url);
const runtime = runtimeRequire('../packages/admin-plugin/midway/phoenix-function-develop/runtime/PfdFunctionImportExcelRuntime.cjs');
const jsonData = await readFile(new URL('../example/functions_CAD_example.json', import.meta.url));
const xlsxData = await readFile(new URL('../example/functions_CAD_example.xlsx', import.meta.url));
const json = await runtime.pfdBuildFunctionFileImportPreview({ data: jsonData, filename: 'functions_CAD_example.json' });
const xlsx = await runtime.pfdBuildFunctionFileImportPreview({ data: xlsxData, filename: 'functions_CAD_example.xlsx' });

assert.equal(json.total, 30);
assert.equal(xlsx.total, 30);
assert.equal(json.items[0].function, '草图绘制基础功能');
assert.equal(json.items[0].personMonths, 8);
assert.equal(xlsx.items[0].personMonths, 9);
assert.deepEqual(json.items.map(row => row.id), Array.from({ length: 30 }, (_, index) => index + 1));
assert.deepEqual(xlsx.items.map(row => row.id), Array.from({ length: 30 }, (_, index) => index + 1));
console.log('Function 导入运行时制品通过：JSON/XLSX 各 30 条，独立 CJS bundle 可解析样例。');
