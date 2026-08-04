import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const pfdScript = new URL('../../../scripts/PfdResetFunctionData.mjs', import.meta.url);

function pfdRun(...args) {
  return spawnSync(process.execPath, [pfdScript.pathname, ...args], { encoding: 'utf8' });
}

test('Pfd reset：默认预检不连接数据库也不写入', () => {
  const result = pfdRun('--database', 'phoenix_admin_example_dev_20260804');
  assert.equal(result.status, 0);
  assert.match(result.stdout, /未传 --execute/);
});

test('Pfd reset：拒绝生产库和缺失确认口令', () => {
  const production = pfdRun('--database', 'phoenix_admin');
  assert.equal(production.status, 1);
  assert.match(production.stderr, /拒绝在未受控数据库/);

  const noConfirmation = pfdRun('--database', 'phoenix_admin_example_dev_20260804', '--execute');
  assert.equal(noConfirmation.status, 1);
  assert.match(noConfirmation.stderr, /必须精确传入/);
});
