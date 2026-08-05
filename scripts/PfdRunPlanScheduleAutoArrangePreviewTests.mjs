import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

const directory = await mkdtemp(resolve(tmpdir(), 'pfd-plan-arrange-preview-test-'));
const output = resolve(directory, 'PfdPlanScheduleAutoArrangePreview.test.mjs');
try {
  await build({
    entryPoints: [resolve('packages/admin-plugin/test/PfdPlanScheduleAutoArrangePreview.test.ts')],
    outfile: output,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    logLevel: 'warning',
  });
  const result = spawnSync(process.execPath, ['--test', output], { stdio: 'inherit' });
  if (result.status !== 0) process.exitCode = result.status || 1;
} finally {
  await rm(directory, { recursive: true, force: true });
}
