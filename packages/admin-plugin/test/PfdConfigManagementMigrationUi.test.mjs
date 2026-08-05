import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const view = new URL('../vue/phoenix-function-develop/views/PfdConfigManagementMigration.vue', import.meta.url);
const controller = new URL('../vue/phoenix-function-develop/views/PfdConfigManagementController.ts', import.meta.url);
const primary = new URL('../vue/phoenix-function-develop/components/PfdConfigManagementPrimary.vue', import.meta.url);
const dictionaryAdapter = new URL('../vue/phoenix-function-develop/adapters/PfdBusinessDictionary.ts', import.meta.url);

test('Pfd 配置管理：Legacy 的主要配置分组已经替代通用迁移占位页', async () => {
  const [viewSource, controllerSource, primarySource, dictionarySource] = await Promise.all([
    readFile(view, 'utf8'),
    readFile(controller, 'utf8'),
    readFile(primary, 'utf8'),
    readFile(dictionaryAdapter, 'utf8'),
  ]);
  const source = `${viewSource}\n${controllerSource}\n${primarySource}\n${dictionarySource}`;
  for (const label of ['公司信息', '全景图配置', '标签图标', '标签', '对标软件', '自定义分组', '开发分组', '阶段', '年份颜色', '列显示配置']) {
    assert.match(source, new RegExp(label));
  }
  assert.doesNotMatch(source, /PfdMigrationPlaceholder/);
  assert.match(source, /PfdConfigManagementPrimary/);
  assert.match(source, /usePfdConfigManagement/);
  assert.match(source, /pfdFetchFunctionConfig/);
  assert.match(source, /pfdUpdateFunctionConfig/);
  assert.match(source, /config:read/);
  assert.match(source, /config:update/);
  assert.match(source, /编辑配置/);
  assert.match(source, /保存配置/);
  assert.match(source, /备份配置/);
  assert.match(source, /导入 JSON/);
  assert.match(source, /pfdBuildFunctionConfigBackup/);
  assert.match(source, /pfdPreviewFunctionConfigTransfer/);
  assert.match(source, /config:update.*权限就绪后可保存/);
  assert.doesNotMatch(source, /保存将在 `config:update` 纵切后开放/);
  assert.match(source, /当前功能资料推导/);
  assert.match(source, /Legacy fallback/);
  assert.match(source, /PnwPageLayout/);
  assert.match(source, /useDict/);
  assert.match(source, /系统字典（只读）/);
  assert.match(source, /系统字典（待 Host 物化）/);
  assert.match(source, /openSystemDictionary/);
  assert.match(source, /router\.push\('\/dict\/list'\)/);
  assert.match(source, /打开系统字典维护/);
  assert.match(source, /phoenix-function-develop\.develop-group/);
  assert.doesNotMatch(source, /添加（迁移中）/);
  assert.doesNotMatch(source, /删除（迁移中）/);
  const dictionaryImplementation = dictionarySource
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(dictionaryImplementation, /localStorage|defineStore/);
});
