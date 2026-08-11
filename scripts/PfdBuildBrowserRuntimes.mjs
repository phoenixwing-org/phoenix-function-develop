import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { build } from 'esbuild';

const pfdRuntimeRoot = resolve(
  'packages/admin-plugin/vue/phoenix-function-develop/runtime',
);
const pfdEntries = [
  ['html2canvas', 'PfdBrowserHtml2CanvasRuntimeSource.ts', 'PfdHtml2CanvasRuntime.js'],
  ['marked', 'PfdBrowserMarkedRuntimeSource.ts', 'PfdMarkedRuntime.js'],
  ['echarts', 'PfdBrowserEChartsRuntimeSource.ts', 'PfdEChartsRuntime.js'],
  ['exceljs', 'PfdBrowserExcelRuntimeSource.ts', 'PfdExcelRuntime.js'],
];

await mkdir(pfdRuntimeRoot, { recursive: true });
const pfdArtifacts = [];
for (const [id, sourceName, outputName] of pfdEntries) {
  const source = resolve('packages/admin-plugin/runtime-src', sourceName);
  const output = resolve(pfdRuntimeRoot, outputName);
  const result = await build({
    entryPoints: [source],
    outfile: output,
    bundle: true,
    platform: 'browser',
    format: 'esm',
    target: 'es2020',
    minify: true,
    legalComments: 'inline',
    metafile: true,
    logLevel: 'warning',
  });
  const normalized = (await readFile(output, 'utf8')).replace(/[\t ]+$/gm, '');
  await writeFile(output, normalized);
  const bytes = await readFile(output);
  const metadata = result.metafile.outputs[output];
  const externalImports = (metadata?.imports ?? [])
    .filter(item => item.external)
    .map(item => item.path)
    .sort();
  if (externalImports.length) {
    throw new Error(`${id} 浏览器制品不得在 Host 解析外部依赖：${externalImports.join(', ')}`);
  }
  pfdArtifacts.push({
    id,
    path: `runtime/${outputName}`,
    size: bytes.length,
    gzipSize: gzipSync(bytes, { level: 9 }).length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    inputCount: Object.keys(result.metafile.inputs).length,
    externalImports,
  });
}

const report = resolve(pfdRuntimeRoot, 'PfdBrowserRuntimes.meta.json');
await mkdir(dirname(report), { recursive: true });
await writeFile(
  report,
  `${JSON.stringify({ format: 'esm', runtime: 'browser', artifacts: pfdArtifacts }, null, 2)}\n`,
);
console.log(
  `Function browser runtimes: ${pfdArtifacts.length} artifacts, ${pfdArtifacts.reduce((sum, item) => sum + item.size, 0)} bytes`,
);
