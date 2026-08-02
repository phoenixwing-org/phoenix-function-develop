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

test('Pfd 页面目录：9 个业务页分母固定，用户与权限明确复用 Host', () => {
  for (const id of pageIds) assert.match(catalog, new RegExp(`id: '${id}'`));
  for (const view of legacyViews) assert.match(catalog, new RegExp(`legacyView: 'frontend/src/views/${view}'`));
  assert.match(catalog, /UserList\.vue'.*Cool Admin users \/ departments/);
  assert.match(catalog, /PermissionManagementView\.vue'.*Pah capabilities \/ roles/);
});

test('Pfd 页面目录：计划页只冻结契约，未物化页面不能抢占 Pah manifest 菜单或 capability', () => {
  const activeRoute = manifest.routes.map(route => route.path);
  assert.deepEqual(activeRoute, ['/function-develop/catalog']);
  for (const plannedRoute of [
    '/function-develop/cards', '/function-develop/panorama', '/function-develop/analysis',
    '/function-develop/annual-plan', '/function-develop/project-schedule', '/function-develop/work-hours',
    '/function-develop/data', '/function-develop/config',
  ]) assert.ok(!activeRoute.includes(plannedRoute), `${plannedRoute} 不应在 1:1 页面迁入前暴露`);
  assert.match(catalog, /state: 'planned'/);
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
