import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '../../..');

function pfdRun(script, args, options = {}) {
  return execFileSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NODE_ENV: 'test', ...options.env },
  });
}

test('不可变业务模块可重复构建、校验，且发布窗口默认不覆盖', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'pfd-business-module-test-'));
  try {
    const first = join(directory, 'first.pah.cool');
    const second = join(directory, 'second.pah.cool');
    pfdRun('scripts/PfdBuildBusinessModule.mjs', ['--allow-dirty', '--output', first]);
    pfdRun('scripts/PfdBuildBusinessModule.mjs', ['--allow-dirty', '--output', second]);
    pfdRun('scripts/PfdVerifyBusinessModule.mjs', ['--module', first]);
    assert.deepEqual(await readFile(first), await readFile(second), '归一时间戳与排序后，两个模块包必须逐字一致');

    const occupied = join(directory, 'occupied.pah.cool');
    assert.throws(() => pfdRun('scripts/PfdBuildBusinessModule.mjs', ['--allow-dirty', '--output', occupied, '--test-before-publish', 'occupied']), /拒绝覆盖已存在的模块包/);
    assert.equal(await readFile(occupied, 'utf8'), 'preexisting-content\n', '发布窗口内出现的既有文件必须保留');

    const unavailable = join(directory, 'registry-0.6.1.json');
    await writeFile(unavailable, JSON.stringify({ source: 'npm-registry', checkedAt: '2026-08-04T00:00:00.000Z', packages: {
      'phoenix-wing': { distTag: 'latest', version: '0.6.1', integrity: 'sha512-test' },
      '@phoenix-wing/db-node': { distTag: 'latest', version: '0.6.1', integrity: 'sha512-test' },
    } }));
    assert.throws(() => pfdRun('scripts/PfdVerifyProductionReleaseAvailability.mjs', ['--registry-evidence', unavailable]), /正式 registry 尚无 phoenix-wing@0.6.2/);

    const available = join(directory, 'registry-0.6.2.json');
    await writeFile(available, JSON.stringify({ source: 'npm-registry', checkedAt: '2026-08-04T00:00:00.000Z', packages: {
      'phoenix-wing': { distTag: 'latest', version: '0.6.2', integrity: 'sha512-test' },
      '@phoenix-wing/db-node': { distTag: 'latest', version: '0.6.2', integrity: 'sha512-test' },
    } }));
    assert.match(pfdRun('scripts/PfdVerifyProductionReleaseAvailability.mjs', ['--registry-evidence', available]), /正式 registry 依赖可用/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
