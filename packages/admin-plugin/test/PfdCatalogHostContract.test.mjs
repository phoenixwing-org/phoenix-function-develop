import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));
const api = await readFile(new URL('../vue/phoenix-function-develop/api/PfdFunctionCatalogApi.ts', import.meta.url), 'utf8');
const planApi = await readFile(new URL('../vue/phoenix-function-develop/api/PfdPlanScheduleApi.ts', import.meta.url), 'utf8');
const configApi = await readFile(new URL('../vue/phoenix-function-develop/api/PfdFunctionConfigApi.ts', import.meta.url), 'utf8');
const evaluationApi = await readFile(new URL('../vue/phoenix-function-develop/api/PfdFunctionEvaluationApi.ts', import.meta.url), 'utf8');
const controller = await readFile(new URL('../midway/phoenix-function-develop/controller/admin/PfdFunctionCatalogController.ts', import.meta.url), 'utf8');
const catalogService = await readFile(new URL('../midway/phoenix-function-develop/service/PfdFunctionCatalogService.ts', import.meta.url), 'utf8');
const planController = await readFile(new URL('../midway/phoenix-function-develop/controller/admin/PfdPlanScheduleController.ts', import.meta.url), 'utf8');
const configController = await readFile(new URL('../midway/phoenix-function-develop/controller/admin/PfdFunctionConfigController.ts', import.meta.url), 'utf8');
const evaluationController = await readFile(new URL('../midway/phoenix-function-develop/controller/admin/PfdFunctionEvaluationController.ts', import.meta.url), 'utf8');
const evaluationService = await readFile(new URL('../midway/phoenix-function-develop/service/PfdFunctionEvaluationService.ts', import.meta.url), 'utf8');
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
      'phoenix-function-develop:function:delete',
      'phoenix-function-develop:function:import',
      'phoenix-function-develop:function:backup:preview',
      'phoenix-function-develop:function:backup:export',
      'phoenix-function-develop:function:backup:restore',
    ],
  );
  assert.match(api, /function\/create/);
  assert.match(api, /function\/update/);
  assert.match(api, /function\/delete/);
  assert.match(controller, /@Post\('\/function\/create'/);
  assert.match(controller, /@Post\('\/function\/update'/);
  assert.match(controller, /@Post\('\/function\/delete'/);
  assert.match(controller, /async updateFunction\(/);
  assert.match(controller, /async deleteFunctions\(/);
  assert.match(listController, /const canFunctionCreate = computed\(\(\) => hasPermission\('function\.create'\)\)/);
  assert.match(listController, /function handleAdd\(\) \{\s+if \(!canFunctionCreate\.value\) return;/);
  assert.match(listController, /const canFunctionDelete = computed\(\(\) => hasPermission\('function\.delete'\)\)/);
  assert.match(listController, /await pfdDeleteFunctions\(ids\)/);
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
  assert.match(importController, /@Get\('\/function\/backup\/export'/);
  assert.match(importController, /@Post\('\/function\/backup\/restore'/);
  assert.match(importController, /previewLegacyFunctionBackup\(data\)/);
  assert.match(importController, /exportLegacyFunctionBackup\(\)/);
  assert.match(importController, /restoreLegacyFunctionBackup\(data\)/);
  assert.match(catalogService, new RegExp(`PFD_FUNCTION_PLUGIN_VERSION = '${manifest.version}'`));
});

test('Pfd catalog：基础资料、计划与评估的数据归属、Pah v2 DDL 与随包制品声明一致', () => {
  assert.deepEqual(manifest.dataOwnership.tables, ['phoenix_function', 'phoenix_config', 'phoenix_plan', 'phoenix_function_evaluation']);
  assert.equal(manifest.formatVersion, 2);
  assert.equal(manifest.migrations.length, 3);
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
  assert.deepEqual(manifest.migrations[2].artifact, {
    format: 'sql',
    path: 'migrations/0003-pfd-function-evaluation.sql',
  });
  assert.match(manifest.migrations[2].checksum, /^sha256:[a-f0-9]{64}$/);
});

test('Pfd evaluation：稳定 Host actor、capability、API facade 与 Controller action 一一对应', () => {
  for (const [action, risk] of [['read', 'read'], ['create', 'write'], ['update', 'write'], ['delete', 'write'], ['adopt', 'write']]) {
    assert.ok(manifest.capabilities.some(item => item.id === `phoenix-function-develop:evaluation:${action}` && item.risk === risk));
    assert.match(evaluationApi, new RegExp(`evaluation\\/${action}`));
    assert.match(evaluationController, new RegExp(`@(?:Get|Post)\\('\\/evaluation\\/${action}'`));
  }
  assert.match(evaluationController, /Number\(this\.ctx\.admin\.userId\)/);
  assert.doesNotMatch(evaluationController, /@Body\('evaluator(UserId)?'\)/);
  assert.match(evaluationService, /evaluatorUserId/);
  assert.doesNotMatch(evaluationService, /evaluatorRealName|username/);
  assert.match(evaluationService, /manager\.transaction/);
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
  for (const action of ['save', 'create', 'update', 'delete', 'import']) {
    assert.ok(manifest.capabilities.some(item => item.id === `phoenix-function-develop:plan:${action}` && item.risk === 'write'));
    assert.match(planApi, new RegExp(`plan\\/${action}`));
    assert.match(planController, new RegExp(`@Post\\('\\/plan\\/${action}'`));
  }
});

test('Pfd config：读写配置 capability、API facade 和 Node controller 使用同一资源路径', () => {
  assert.ok(manifest.capabilities.some(item => item.id === 'phoenix-function-develop:config:read' && item.risk === 'read'));
  assert.ok(manifest.capabilities.some(item => item.id === 'phoenix-function-develop:config:update' && item.risk === 'write'));
  assert.match(configApi, /admin\/phoenix-function-develop\/config\/read/);
  assert.match(configApi, /admin\/phoenix-function-develop\/config\/update/);
  assert.match(configController, /@Get\('\/config\/read'/);
  assert.match(configController, /@Post\('\/config\/update'/);
  assert.match(configController, /pfdFunctionConfigService\.readConfig\(\)/);
  assert.match(configController, /pfdFunctionConfigService\.updateConfig\(data\)/);
});

test('Pfd catalog：Pah descriptor 和 SQL 原始字节校验和可由 Host 自动装配', async () => {
  const descriptor = JSON.parse(await readFile(new URL('../midway/phoenix-function-develop/pah-plugin.artifacts.json', import.meta.url), 'utf8'));
  const catalogSql = await readFile(new URL('../midway/phoenix-function-develop/migrations/0001-pfd-catalog-bootstrap.sql', import.meta.url));
  const planSql = await readFile(new URL('../midway/phoenix-function-develop/migrations/0002-pfd-plan-readonly.sql', import.meta.url));
  const evaluationSql = await readFile(new URL('../midway/phoenix-function-develop/migrations/0003-pfd-function-evaluation.sql', import.meta.url));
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
  assert.equal(manifest.migrations[2].checksum, `sha256:${createHash('sha256').update(evaluationSql).digest('hex')}`);
});
