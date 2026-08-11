import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const manifest = JSON.parse(readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const descriptor = JSON.parse(readFileSync(path.join(root, 'midway/phoenix-function-develop/pah-plugin.artifacts.json'), 'utf8'));

const expectedRoutes = [
  ['catalog', '功能列表', 'FunctionList.vue'],
  ['cards', '功能卡片', 'PfdFunctionCardsMigration.vue'],
  ['panorama', '全景图', 'PfdPanoramaMigration.vue'],
  ['analysis', '人员需求分析', 'PfdFunctionAnalysisMigration.vue'],
  ['annual-plan', '年度计划', 'PfdAnnualPlanMigration.vue'],
  ['project-schedule', '项目排期管理', 'PfdProjectScheduleMigration.vue'],
  ['work-hours', '工时分析', 'PfdWorkHoursMigration.vue'],
  ['data', '数据管理', 'PfdDataManagementMigration.vue'],
  ['config', '配置管理', 'PfdConfigManagementMigration.vue'],
];

test('Pfd 导航原型：九个可见业务入口都有真实 route、viewPath 和现有图标', () => {
  assert.equal(manifest.routes.length, expectedRoutes.length);
  for (const [id, title, fileName] of expectedRoutes) {
    const route = manifest.routes.find(item => item.id === `phoenix-function-develop-${id}`);
    assert.ok(route, `缺少 ${id} route`);
    assert.equal(route.title, title);
    const expectedCapability = ['annual-plan', 'project-schedule'].includes(id)
      ? 'phoenix-function-develop:plan:read'
      : 'phoenix-function-develop:function:read';
    assert.equal(route.capability, expectedCapability);
    assert.ok(route.icon.startsWith('pnw:'), `${id} 必须使用 Wing 图标`);
    assert.ok(route.viewPath.endsWith(fileName), `${id} viewPath 不匹配`);
    assert.ok(existsSync(path.join(root, 'vue/phoenix-function-develop/views', fileName)), `${id} view 文件不存在`);
  }
});

test('Pfd 导航原型：Ribbon 顺序来自 manifest，并和制品版本一致', () => {
  assert.deepEqual(manifest.navigation.modules.map(item => item.label), ['功能与评估', '计划与分析', '管理']);
  assert.deepEqual(manifest.navigation.modules.flatMap(item => item.routeIds), manifest.routes.map(item => item.id));
  assert.equal(manifest.version, descriptor.version);
  assert.match(manifest.version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/);
});
