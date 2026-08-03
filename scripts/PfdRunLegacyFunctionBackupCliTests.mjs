import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';

const directory = await mkdtemp(resolve(tmpdir(), 'pfd-legacy-function-backup-cli-test-'));
const cli = resolve('scripts/PfdConvertLegacyFunctionsToV1.mjs');
const createdAt = '2026-08-03T12:00:00.000Z';

function pfdRecord(overrides = {}) {
  return {
    id: 1,
    functionName: ' 草图绘制基础功能 ',
    competitor: 'CATIA',
    targetYear: '2026',
    personMonths: '8',
    outsourceCost: '0',
    clientGroup: '基础建模',
    tag: '核心',
    developGroup: 'PFD',
    fatherFunctionId: '0',
    adoptedEvaluationId: 9,
    adoptedEvaluator: 'legacy-user',
    deletedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function pfdRun(input, output, environment = {}) {
  return spawnSync(process.execPath, [cli, '--input', input, '--output', output, '--producer-version', '0.2.1', '--created-at', createdAt], {
    encoding: 'utf8',
    env: { ...process.env, ...environment },
  });
}

try {
  const input = resolve(directory, 'legacy.json');
  const output = resolve(directory, 'backup.json');
  await writeFile(input, JSON.stringify([pfdRecord(), pfdRecord({ id: 2, functionName: '参数化建模', targetYear: 2027 })]), 'utf8');

  const success = pfdRun(input, output);
  assert.equal(success.status, 0, success.stderr);
  const summary = JSON.parse(success.stdout);
  assert.equal(summary.rows, 2);
  assert.equal(summary.corrections, 16);
  assert.match(summary.payloadSha256, /^[a-f0-9]{64}$/);
  assert.ok(summary.payloadByteLength > 0);
  assert.doesNotMatch(success.stdout, new RegExp(directory.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  const pack = JSON.parse(await readFile(output, 'utf8'));
  assert.equal(pack.format, 'phoenix-function-develop/function-backup');
  assert.equal(pack.schemaVersion, 1);
  assert.equal(pack.producer.product, 'phoenix-function-develop-legacy');
  assert.equal(pack.producer.version, '0.2.1');
  assert.equal(pack.createdAt, createdAt);
  assert.equal(pack.payload.functions[0].function, '草图绘制基础功能');
  assert.equal(pack.payload.functions[0].adoptedEvaluationId, 0);
  assert.equal(pack.payload.functions[0].adoptedEvaluator, undefined);
  assert.equal(pack.payload.functions[0].deletedAt, undefined);

  const badInput = resolve(directory, 'bad.json');
  const badOutput = resolve(directory, 'bad-output.json');
  await writeFile(badInput, '{not-json', 'utf8');
  const badInputResult = pfdRun(badInput, badOutput);
  assert.notEqual(badInputResult.status, 0);
  await assert.rejects(readFile(badOutput));

  const existingOutput = resolve(directory, 'existing.json');
  await writeFile(existingOutput, 'do-not-overwrite', 'utf8');
  const existingResult = pfdRun(input, existingOutput);
  assert.notEqual(existingResult.status, 0);
  assert.match(existingResult.stderr, /默认不覆盖/);
  assert.equal(await readFile(existingOutput, 'utf8'), 'do-not-overwrite');

  const samePathResult = pfdRun(input, input);
  assert.notEqual(samePathResult.status, 0);
  assert.match(samePathResult.stderr, /不能是同一路径/);
  assert.equal(JSON.parse(await readFile(input, 'utf8')).length, 2);

  const racedOutput = resolve(directory, 'raced-output.json');
  const racedResult = pfdRun(input, racedOutput, {
    NODE_ENV: 'test',
    PFD_LEGACY_FUNCTION_BACKUP_TEST_PUBLISH_RACE: 'occupy-output',
  });
  assert.notEqual(racedResult.status, 0);
  assert.match(racedResult.stderr, /默认不覆盖/);
  assert.equal(await readFile(racedOutput, 'utf8'), 'pfd-test-existing-output');

  const temporaryFiles = (await readdir(directory)).filter(name => name.endsWith('.tmp'));
  assert.deepEqual(temporaryFiles, []);
  console.log('PFD 旧站 functions JSON → v1 source-only CLI 测试通过：成功、坏输入、已有输出、同路径与发布窗口竞争均受控。');
} finally {
  await rm(directory, { recursive: true, force: true });
}
