import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const catalog = await readFile(new URL('../vue/phoenix-function-develop/PfdPageCatalog.ts', import.meta.url), 'utf8');
const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));

const pageIds = ['catalog', 'cards', 'panorama', 'analysis', 'annual-plan', 'project-schedule', 'work-hours', 'data', 'config'];
const legacyViews = [
  'FunctionList.vue', 'FunctionCards.vue', 'PanoramaView.vue', 'FunctionAnalysis.vue', 'PlanSchedule.vue',
  'PMSView.vue', 'WorkHoursAnalysis.vue', 'DataManagement.vue', 'ConfigManagement.vue',
];

test('Pfd 页面目录：9 个业务入口中工时保留现状，8 页纳入迁移分母，用户与权限明确复用 Host', () => {
  for (const id of pageIds) assert.match(catalog, new RegExp(`id: '${id}'`));
  for (const view of legacyViews) assert.match(catalog, new RegExp(`legacyView: 'frontend/src/views/${view}'`));
  assert.match(catalog, /UserList\.vue'.*Cool Admin users \/ departments/);
  assert.match(catalog, /PermissionManagementView\.vue'.*Pah capabilities \/ roles/);
  assert.match(catalog, /id: 'work-hours'[\s\S]*?state: 'retained'/);
});

test('Pfd 页面目录：8 个迁移页已物化，完整迁移分子由 completion 单独计数', () => {
  const activeRoute = manifest.routes.map(route => route.path);
  assert.deepEqual(activeRoute, [
    '/function-develop/catalog',
    '/function-develop/cards', '/function-develop/panorama', '/function-develop/analysis',
    '/function-develop/annual-plan', '/function-develop/project-schedule', '/function-develop/work-hours',
    '/function-develop/data', '/function-develop/config',
  ]);
  assert.equal((catalog.match(/state: 'active',\s+completion:/g) || []).length, 8);
  assert.equal((catalog.match(/completion: 'complete'/g) || []).length, 1);
  assert.equal((catalog.match(/completion: 'partial'/g) || []).length, 7);
  assert.match(catalog, /id: 'work-hours'[\s\S]*?state: 'retained', completion: 'excluded'/);
  assert.match(catalog, /id: 'export', label: '本地导出 Markdown', capability: pfdCapability\('function', 'read'\), controllerPath: pfdControllerPath\('\/function\/read'\), state: 'active'/);
});

test('Pfd 页面目录：每个页面都固定路由、Wing 图标和 capability 到 Node URL 的迁移契约', () => {
  for (const id of pageIds) {
    assert.match(catalog, new RegExp(`id: '${id}'[\\s\\S]*?route: '/function-develop/`));
  }
  for (const icon of ['document', 'dashboard', 'report', 'list', 'history', 'folder', 'settings']) {
    assert.match(catalog, new RegExp(`icon: 'pnw:${icon}'`));
  }
  assert.match(catalog, /capability: pfdCapability\('plan', 'save'\), controllerPath: pfdControllerPath\('\/plan\/save'\)/);
  assert.match(catalog, /capability: pfdCapability\('config', 'update'\), controllerPath: pfdControllerPath\('\/config\/update'\)/);
  assert.match(catalog, /capability: pfdCapability\('evaluation', 'create'\), controllerPath: pfdControllerPath\('\/evaluation\/create'\)/);
});
