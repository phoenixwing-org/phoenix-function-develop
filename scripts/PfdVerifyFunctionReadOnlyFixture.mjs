import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const pfdApply = new URL('../fixtures/PfdFunctionReadOnlyFixture.sql', import.meta.url);
const pfdCleanup = new URL('../fixtures/PfdFunctionReadOnlyFixtureCleanup.sql', import.meta.url);
const [apply, cleanup] = await Promise.all([readFile(pfdApply, 'utf8'), readFile(pfdCleanup, 'utf8')]);
const pfdNames = ['PFD-READONLY-FIXTURE-20260803-A', 'PFD-READONLY-FIXTURE-20260803-B'];
const pfdForbidden = /\b(?:CREATE|ALTER|DROP|TRUNCATE)\b/i;
for (const [name, sql] of [['apply', apply], ['cleanup', cleanup]]) {
  assert.equal(pfdForbidden.test(sql), false, `${name} fixture must not contain DDL/destructive broad SQL`);
  assert.match(sql, /current_database\(\) NOT IN/, `${name} fixture must guard the database name`);
  assert.match(sql, /BEGIN;[\s\S]*COMMIT;/, `${name} fixture must use one transaction`);
  for (const pfdName of pfdNames) assert.match(sql, new RegExp(pfdName), `${name} fixture must pin ${pfdName}`);
}
assert.match(apply, /requires an empty phoenix_function table/, 'apply must assert an empty target table');
assert.match(apply, /PFD CAD Alpha/, 'apply must retain a fixed competitor');
assert.match(apply, /120000\.00/, 'apply must cover outsourced cost');
assert.match(apply, /18\.00/, 'apply must cover a second person-month value');
assert.match(apply, /Markdown/, 'apply must cover Markdown detail');
assert.match(cleanup, /expected 2 deletes/, 'cleanup must assert exact delete count');
assert.match(cleanup, /pfd_remaining_rows/, 'cleanup must prove the table returns to zero');
assert.doesNotMatch(cleanup, /setval|ALTER SEQUENCE/i, 'cleanup must preserve sequence advancement');
console.log('PFD minimal read-only fixture contract passed: two synthetic rows, guarded transaction and exact cleanup.');
