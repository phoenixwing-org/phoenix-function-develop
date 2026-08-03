import { build } from 'esbuild';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { builtinModules } from 'node:module';
import { gzipSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';

const source = resolve('packages/admin-plugin/runtime-src/PfdFunctionImportExcelRuntimeSource.ts');
const artifact = resolve('packages/admin-plugin/midway/phoenix-function-develop/runtime/PfdFunctionImportExcelRuntime.cjs');
const report = resolve('packages/admin-plugin/midway/phoenix-function-develop/runtime/PfdFunctionImportExcelRuntime.meta.json');

await mkdir(dirname(artifact), { recursive: true });
const result = await build({
  entryPoints: [source],
  outfile: artifact,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  legalComments: 'inline',
  metafile: true,
  logLevel: 'warning',
});
const normalizedSource = (await readFile(artifact, 'utf8')).replace(/[\t ]+$/gm, '');
await writeFile(artifact, normalizedSource);
const bytes = await readFile(artifact);
const output = result.metafile.outputs[artifact];
const externalImports = (output?.imports || []).filter(item => item.external).map(item => item.path).sort();
const builtinImportNames = new Set([...builtinModules, ...builtinModules.map(item => `node:${item}`)]);
if (externalImports.some(item => !builtinImportNames.has(item))) {
  throw new Error(`运行时制品不得在 Host 中解析外部依赖：${externalImports.join(', ')}`);
}
if (/require\((['"])exceljs\1\)/.test(bytes.toString('utf8'))) {
  throw new Error('运行时制品不得在运行时 require exceljs；ExcelJS 必须被打入 CJS bundle');
}
const summary = {
  format: 'commonjs',
  runtime: 'node',
  path: 'runtime/PfdFunctionImportExcelRuntime.cjs',
  size: bytes.length,
  gzipSize: gzipSync(bytes, { level: 9 }).length,
  sha256: createHash('sha256').update(bytes).digest('hex'),
  inputCount: Object.keys(result.metafile.inputs).length,
  externalImports,
};
await writeFile(report, `${JSON.stringify(summary, null, 2)}\n`);
const artifactStat = await stat(artifact);
console.log(`Function Excel runtime bundle: ${artifactStat.size} bytes, ${summary.inputCount} inputs, sha256:${summary.sha256}`);
