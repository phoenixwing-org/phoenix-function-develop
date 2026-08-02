import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));
const api = await readFile(new URL('../vue/phoenix-function-develop/api/PfdFunctionCatalogApi.ts', import.meta.url), 'utf8');
const controller = await readFile(new URL('../midway/phoenix-function-develop/controller/admin/PfdFunctionCatalogController.ts', import.meta.url), 'utf8');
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

test('Pfd catalog：第一批数据归属、Pah v2 DDL 与随包制品声明一致', () => {
  assert.deepEqual(manifest.dataOwnership.tables, ['phoenix_function', 'phoenix_config']);
  assert.equal(manifest.formatVersion, 2);
  assert.equal(manifest.migrations.length, 1);
  assert.deepEqual(manifest.migrations[0].artifact, {
    format: 'sql',
    path: 'migrations/0001-pfd-catalog-bootstrap.sql',
  });
  assert.match(manifest.migrations[0].checksum, /^sha256:[a-f0-9]{64}$/);
});

test('Pfd catalog：Pah descriptor 和 SQL 原始字节校验和可由 Host 自动装配', async () => {
  const descriptor = JSON.parse(await readFile(new URL('../midway/phoenix-function-develop/pah-plugin.artifacts.json', import.meta.url), 'utf8'));
  const sql = await readFile(new URL('../midway/phoenix-function-develop/migrations/0001-pfd-catalog-bootstrap.sql', import.meta.url));
  const checksum = `sha256:${createHash('sha256').update(sql).digest('hex')}`;
  assert.deepEqual(descriptor, {
    formatVersion: 1,
    moduleId: manifest.moduleId,
    version: manifest.version,
  });
  assert.equal(manifest.migrations[0].checksum, checksum);
});
