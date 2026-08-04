import assert from 'node:assert/strict';
import test from 'node:test';
import { pfdCollectLegacyUiClosure } from '../../../scripts/PfdListLegacyUiClosure.mjs';

test('Pfd Legacy UI 闭包：8 个入口、78 个文件与能力簇计数可复现', () => {
  const closure = pfdCollectLegacyUiClosure();
  assert.equal(closure.legacyCommit, '446eba3791a5be4031a98f610be80514ec640c36');
  assert.equal(closure.entries.length, 8);
  assert.equal(closure.totalFiles, 78);
  assert.deepEqual(closure.categories, {
    api: 6,
    components: 3,
    composables: 3,
    config: 3,
    domain: 21,
    stores: 10,
    types: 1,
    utils: 6,
    views: 25,
  });
  assert.deepEqual(
    closure.files.find(file => file.source === 'views/FunctionDetailView.vue')?.entries,
    ['cards'],
  );
  assert.deepEqual(
    closure.files.find(file => file.source === 'views/PlanSchedule.vue')?.clusters,
    ['年度计划+PMS'],
  );
});
