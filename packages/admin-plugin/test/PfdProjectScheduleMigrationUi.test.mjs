import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const { parse } = require('../../../../phoenix-admin-vue/node_modules/@vue/compiler-sfc');
const view = await readFile(new URL('../vue/phoenix-function-develop/views/PfdProjectScheduleMigration.vue', import.meta.url), 'utf8');
const primary = await readFile(new URL('../vue/phoenix-function-develop/components/PfdProjectSchedulePrimary.vue', import.meta.url), 'utf8');

test('Pfd PMS 迁移页：完整 SFC 解析保留 template 与 scoped style', () => {
  for (const [filename, source] of [['PfdProjectScheduleMigration.vue', view], ['PfdProjectSchedulePrimary.vue', primary]]) {
    const parsed = parse(source, { filename });
    assert.deepEqual(parsed.errors, [], `${filename} 不能有 SFC 解析错误`);
    assert.ok(parsed.descriptor.template, `${filename} 缺少 template`);
    assert.ok(parsed.descriptor.styles.some(style => style.scoped), `${filename} 缺少 scoped style`);
  }
});

test('Pfd PMS 迁移页：恢复 Legacy 的筛选工具栏、甘特头、年月视图和空态', () => {
  const surface = `${view}\n${primary}`;
  assert.match(view, /<PnwPageLayout title="PMS - 项目排期管理">/);
  assert.match(surface, /搜索功能名称/);
  assert.match(surface, /开发分组/);
  assert.match(primary, /开始日期/);
  assert.match(primary, /周末/);
  assert.match(view, /月视图/);
  assert.match(view, /年视图/);
  assert.match(view, /功能名称/);
  assert.match(view, /暂无排期数据，项目排期读取接口迁移中/);
  assert.match(view, /pfdBuildPmsGanttDateAxis/);
  assert.match(view, /pfdDoesPmsGanttTaskOverlapDateCell/);
  assert.match(view, /usePfdPagePrimaryContribution\('\/function-develop\/project-schedule'/);
  assert.match(primary, /筛选条件/);
  assert.match(primary, /数据统计/);
  assert.match(primary, /图例说明/);
});

test('Pfd PMS 迁移页：不把 Legacy Store、Excel 导出或未定义接口伪装为能力', () => {
  assert.doesNotMatch(view, /usePlanScheduleStore|useFunctionStore|ExcelJS|axios|request\(/);
  assert.match(view, /甘特导出迁移中/);
  assert.match(view, /读取、保存与导出均未接通/);
});
