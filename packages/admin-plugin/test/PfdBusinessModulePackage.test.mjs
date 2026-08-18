import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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
    const first = join(directory, 'first.phoenix.cool');
    const second = join(directory, 'second.phoenix.cool');
    pfdRun('scripts/PfdBuildBusinessModule.mjs', ['--allow-dirty', '--output', first]);
    pfdRun('scripts/PfdBuildBusinessModule.mjs', ['--allow-dirty', '--output', second]);
    const pluginIdentity = JSON.parse(execFileSync('unzip', ['-p', first, 'plugin.json'], { encoding: 'utf8' }));
    if (pluginIdentity.source.dirty) {
      assert.throws(() => pfdRun('scripts/PfdVerifyBusinessModule.mjs', ['--module', first]), /来自 dirty 工作树/);
    } else {
      pfdRun('scripts/PfdVerifyBusinessModule.mjs', ['--module', first]);
    }
    pfdRun('scripts/PfdVerifyBusinessModule.mjs', ['--module', first, '--allow-dirty']);
    const entries = execFileSync('unzip', ['-Z1', first], { encoding: 'utf8' }).trim().split('\n');
    for (const required of [
      'manifest.json',
      'plugin.json',
      'integrity.json',
      'metadata/source-package.json',
      'payload/node/phoenix-function-develop/config.ts',
      'payload/vue/phoenix-function-develop/config.ts',
    ]) {
      assert.ok(entries.includes(required), `当前 Phoenix Admin 安装契约要求 ${required}`);
    }
    const missingManifest = join(directory, 'missing-manifest.phoenix.cool');
    await copyFile(first, missingManifest);
    execFileSync('zip', ['-q', '-d', missingManifest, 'manifest.json']);
    assert.throws(
      () => pfdRun('scripts/PfdVerifyBusinessModule.mjs', ['--module', missingManifest, '--allow-dirty']),
      /模块包缺少 manifest\.json/,
    );
    assert.deepEqual(await readFile(first), await readFile(second), '归一时间戳与排序后，两个模块包必须逐字一致');

    const occupied = join(directory, 'occupied.phoenix.cool');
    assert.throws(() => pfdRun('scripts/PfdBuildBusinessModule.mjs', ['--allow-dirty', '--output', occupied, '--test-before-publish', 'occupied']), /拒绝覆盖已存在的模块包/);
    assert.equal(await readFile(occupied, 'utf8'), 'preexisting-content\n', '发布窗口内出现的既有文件必须保留');

    const unavailable = join(directory, 'registry-0.7.0-below.json');
    await writeFile(unavailable, JSON.stringify({ source: 'npm-registry', checkedAt: '2026-08-04T00:00:00.000Z', packages: {
      'phoenix-wing': { distTag: 'latest', version: '0.6.9', integrity: 'sha512-test' },
      '@phoenix-wing/db-node': { distTag: 'latest', version: '0.6.3', integrity: 'sha512-test' },
    } }));
    assert.throws(() => pfdRun('scripts/PfdVerifyProductionReleaseAvailability.mjs', ['--registry-evidence', unavailable]), /正式 registry 尚无 phoenix-wing@0.7.0/);

    const available = join(directory, 'registry-0.7.0.json');
    await writeFile(available, JSON.stringify({ source: 'npm-registry', checkedAt: '2026-08-04T00:00:00.000Z', packages: {
      'phoenix-wing': { distTag: 'latest', version: '0.7.0', integrity: 'sha512-test' },
      '@phoenix-wing/db-node': { distTag: 'latest', version: '0.6.3', integrity: 'sha512-test' },
    } }));
    assert.match(pfdRun('scripts/PfdVerifyProductionReleaseAvailability.mjs', ['--registry-evidence', available]), /正式 registry 依赖可用/);

    const legacySuffix = join(directory, 'legacy.pah.cool');
    await writeFile(legacySuffix, await readFile(first));
    assert.throws(() => pfdRun('scripts/PfdVerifyBusinessModule.mjs', ['--module', legacySuffix, '--allow-dirty']), /只接受 \.phoenix\.cool/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('Function 受控发布入口固定 runtime、完整验证、Registry 证据与 .phoenix.cool 构建顺序', async () => {
  const source = await readFile(resolve(root, 'scripts/PfdReleaseBusinessModule.mjs'), 'utf8');
  const buildSource = await readFile(resolve(root, 'scripts/PfdBuildBusinessModule.mjs'), 'utf8');
  const verifySource = await readFile(resolve(root, 'scripts/PfdVerifyBusinessModule.mjs'), 'utf8');
  const runtimeIndex = source.indexOf("pfdRunNode('scripts/PfdBuildFunctionImportRuntime.mjs')");
  const verifyIndex = source.indexOf("pfdRunPnpm('admin-plugin:verify')");
  const registryIndex = source.indexOf("pfdRunNode('scripts/PfdVerifyProductionReleaseAvailability.mjs'");
  const packageIndex = source.indexOf("pfdRunNode('scripts/PfdBuildBusinessModule.mjs'");
  assert.ok(runtimeIndex >= 0 && verifyIndex > runtimeIndex && registryIndex > verifyIndex && packageIndex > registryIndex);
  assert.match(source, /dist['"], ['"]admin-plugin/);
  assert.match(buildSource, /dist['"], ['"]admin-plugin/);
  assert.match(verifySource, /dist['"], ['"]admin-plugin/);
});
