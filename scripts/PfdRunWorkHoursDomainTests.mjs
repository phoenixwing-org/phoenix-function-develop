import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

const pfdDirectory = await mkdtemp(resolve(tmpdir(), 'pfd-work-hours-domain-test-'));
const pfdEntries = {
  'PfdWorkHoursAnalysis.test': resolve(
    'packages/admin-plugin/test/PfdWorkHoursAnalysis.test.ts',
  ),
  'PfdWorkHoursChartStatistics.test': resolve(
    'packages/admin-plugin/test/PfdWorkHoursChartStatistics.test.ts',
  ),
  'PfdWorkHoursImportParsing.test': resolve(
    'packages/admin-plugin/test/PfdWorkHoursImportParsing.test.ts',
  ),
  'PfdWorkHoursIdentity.test': resolve(
    'packages/admin-plugin/test/PfdWorkHoursIdentity.test.ts',
  ),
};

try {
  await build({
    entryPoints: pfdEntries,
    outdir: pfdDirectory,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    logLevel: 'warning',
  });

  const pfdResult = spawnSync(
    process.execPath,
    [
      '--test',
      resolve(pfdDirectory, 'PfdWorkHoursAnalysis.test.js'),
      resolve(pfdDirectory, 'PfdWorkHoursChartStatistics.test.js'),
      resolve(pfdDirectory, 'PfdWorkHoursImportParsing.test.js'),
      resolve(pfdDirectory, 'PfdWorkHoursIdentity.test.js'),
    ],
    { stdio: 'inherit' },
  );
  if (pfdResult.status !== 0) process.exitCode = pfdResult.status || 1;
} finally {
  await rm(pfdDirectory, { recursive: true, force: true });
}
