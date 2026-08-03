import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const directory = await mkdtemp(resolve(tmpdir(), 'pfd-legacy-function-backup-test-'));
const output = resolve(directory, 'PfdLegacyFunctionBackup.test.mjs');

try {
  await build({
    entryPoints: [resolve('packages/admin-plugin/test/PfdLegacyFunctionBackup.test.ts')],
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
