import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));
const api = await readFile(new URL('../vue/phoenix-function-develop/api/PfdFunctionCatalogApi.ts', import.meta.url), 'utf8');
const planApi = await readFile(new URL('../vue/phoenix-function-develop/api/PfdPlanScheduleApi.ts', import.meta.url), 'utf8');
const controller = await readFile(new URL('../midway/phoenix-function-develop/controller/admin/PfdFunctionCatalogController.ts', import.meta.url), 'utf8');
const planController = await readFile(new URL('../midway/phoenix-function-develop/controller/admin/PfdPlanScheduleController.ts', import.meta.url), 'utf8');
const importController = await readFile(new URL('../midway/phoenix-function-develop/controller/admin/PfdFunctionCatalogController.ts', import.meta.url), 'utf8');
const editorDrawerHost = await readFile(new URL('../vue/phoenix-function-develop/components/PfdEditorDrawerHost.vue', import.meta.url), 'utf8');
const listController = await readFile(new URL('../vue/phoenix-function-develop/views/PfdFunctionListController.ts', import.meta.url), 'utf8');

test('Pfd catalog：Host capability、API facade 和 Node controller 使用同一读取资源路径', () => {
  assert.equal(manifest.routes[0].capability, 'phoenix-function-develop:function:read');
  assert.match(api, /PFD_MODULE_API_PREFIX = 'admin\/phoenix-function-develop'/);
  assert.match(api, /\$\{PFD_MODULE_API_PREFIX\}\/function\/read/);
  assert.match(controller, /@Get\('\/function\/read'/);
});

test('Pfd catalog：基础资料创建和更新保持 capability 到控制器路径的一一映射', () => {
  assert.deepEqual(
    manifest.capabilities.filter(item => item.id.includes(':function:')).map(item => item.id),
    [
      'phoenix-function-develop:function:read',
      'phoenix-function-develop:function:create',
      'phoenix-function-develop:function:update',
      'phoenix-function-develop:function:import',
      'phoenix-function-develop:function:backup:preview',
      'phoenix-function-develop:function:backup:restore',
    ],
  );
  assert.match(api, /function\/create/);
  assert.match(api, /function\/update/);
  assert.match(controller, /@Post\('\/function\/create'/);
  assert.match(controller, /@Post\('\/function\/update'/);
  assert.match(controller, /async updateFunction\(/);
  assert.match(listController, /const canFunctionCreate = computed\(\(\) => hasPermission\('function\.create'\)\)/);
  assert.match(listController, /function handleAdd\(\) \{\s+if \(!canFunctionCreate\.value\) return;/);
  assert.match(listController, /async function handleDetailClose\(\) \{\s+if \(!await handleDrawerCloseGuard\(\)\) return;\s+drawerVisible\.value = false;/);
});

test('Pfd import：导入 capability 与 Node action 绑定，并强制 preview 后提交', () => {
  assert.match(importController, /@Post\('\/function\/import'/);
  assert.match(importController, /mode === 'preview'/);
  assert.match(importController, /mode !== 'commit'/);
  assert.match(importController, /pfdFunctionCatalogService\.importFunctions\(data, file\)/);
});

test('Pfd editor drawer：只把 Wing 遗留 token 映射到 Host 语义 token，不维护第二套主题', () => {
  assert.match(editorDrawerHost, /class="pfd-editor-drawer-host"/);
  assert.match(editorDrawerHost, /--page-bg: var\(--el-bg-color\)/);
  assert.match(editorDrawerHost, /--panel-head-bg: var\(--el-fill-color-light\)/);
  assert.match(editorDrawerHost, /--border: var\(--el-border-color\)/);
  assert.match(editorDrawerHost, /--text: var\(--el-text-color-primary\)/);
  assert.doesNotMatch(editorDrawerHost, /#(?:[0-9a-f]{3}|[0-9a-f]{6})\b/i);
});

test('Pfd legacy backup：版本化备份预览与空库恢复使用独立 capability 和控制器路径', () => {
  assert.match(importController, /@Post\('\/function\/backup\/preview'/);
  assert.match(importController, /@Post\('\/function\/backup\/restore'/);
  assert.match(importController, /previewLegacyFunctionBackup\(data\)/);
  assert.match(importController, /restoreLegacyFunctionBackup\(data\)/);
});

test('Pfd catalog：基础资料与计划只读的数据归属、Pah v2 DDL 与随包制品声明一致', () => {
  assert.deepEqual(manifest.dataOwnership.tables, ['phoenix_function', 'phoenix_config', 'phoenix_plan']);
  assert.equal(manifest.formatVersion, 2);
  assert.equal(manifest.migrations.length, 2);
  assert.deepEqual(manifest.migrations[0].artifact, {
    format: 'sql',
    path: 'migrations/0001-pfd-catalog-bootstrap.sql',
  });
  assert.match(manifest.migrations[0].checksum, /^sha256:[a-f0-9]{64}$/);
  assert.deepEqual(manifest.migrations[1].artifact, {
    format: 'sql',
    path: 'migrations/0002-pfd-plan-readonly.sql',
  });
  assert.match(manifest.migrations[1].checksum, /^sha256:[a-f0-9]{64}$/);
});

test('Pfd plan：计划读取 capability、API facade 和 Node controller 使用同一资源路径', () => {
  const annualPlan = manifest.routes.find(route => route.id === 'phoenix-function-develop-annual-plan');
  const projectSchedule = manifest.routes.find(route => route.id === 'phoenix-function-develop-project-schedule');
  assert.equal(annualPlan?.capability, 'phoenix-function-develop:plan:read');
  assert.equal(projectSchedule?.capability, 'phoenix-function-develop:plan:read');
  assert.match(planApi, /PFD_MODULE_API_PREFIX = 'admin\/phoenix-function-develop'/);
  assert.match(planApi, /\$\{PFD_MODULE_API_PREFIX\}\/plan\/read/);
  assert.match(planController, /@Get\('\/plan\/read'/);
  assert.match(planController, /pfdPlanScheduleService\.readSchedule\(\)/);
});

test('Pfd catalog：Pah descriptor 和 SQL 原始字节校验和可由 Host 自动装配', async () => {
  const descriptor = JSON.parse(await readFile(new URL('../midway/phoenix-function-develop/pah-plugin.artifacts.json', import.meta.url), 'utf8'));
  const catalogSql = await readFile(new URL('../midway/phoenix-function-develop/migrations/0001-pfd-catalog-bootstrap.sql', import.meta.url));
  const planSql = await readFile(new URL('../midway/phoenix-function-develop/migrations/0002-pfd-plan-readonly.sql', import.meta.url));
  const excelRuntime = await readFile(new URL('../midway/phoenix-function-develop/runtime/PfdFunctionImportExcelRuntime.cjs', import.meta.url));
  assert.deepEqual({
    formatVersion: descriptor.formatVersion,
    moduleId: descriptor.moduleId,
    version: descriptor.version,
  }, {
    formatVersion: 1,
    moduleId: manifest.moduleId,
    version: manifest.version,
  });
  assert.deepEqual(descriptor.runtimeArtifacts, [{
    id: 'pfd-excel-import-runtime',
    runtime: 'node',
    format: 'commonjs',
    path: 'runtime/PfdFunctionImportExcelRuntime.cjs',
    size: excelRuntime.length,
    sha256: createHash('sha256').update(excelRuntime).digest('hex'),
  }]);
  assert.equal(manifest.migrations[0].checksum, `sha256:${createHash('sha256').update(catalogSql).digest('hex')}`);
  assert.equal(manifest.migrations[1].checksum, `sha256:${createHash('sha256').update(planSql).digest('hex')}`);
});
