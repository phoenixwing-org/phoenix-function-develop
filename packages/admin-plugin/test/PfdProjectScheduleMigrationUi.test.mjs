import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const { parse } = require('../../../../phoenix-admin-vue/node_modules/@vue/compiler-sfc');
const view = await readFile(new URL('../vue/phoenix-function-develop/views/PfdProjectScheduleMigration.vue', import.meta.url), 'utf8');
const primary = await readFile(new URL('../vue/phoenix-function-develop/components/PfdProjectSchedulePrimary.vue', import.meta.url), 'utf8');
const controller = await readFile(new URL('../vue/phoenix-function-develop/views/PfdProjectScheduleController.ts', import.meta.url), 'utf8');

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
  assert.match(view, /@change="handleViewTypeChange"/);
  assert.match(view, /function handleViewTypeChange\(\) \{ expandedYears\.value = new Set\(\); \}/);
  assert.match(view, /功能名称/);
  assert.match(view, /暂无排期数据/);
  assert.match(view, /pfdBuildPmsGanttDateAxis/);
  assert.match(view, /pfdDoesPmsGanttTaskOverlapDateCell/);
  assert.match(view, /usePfdPagePrimaryContribution\('\/function-develop\/project-schedule'/);
  assert.match(primary, /筛选条件/);
  assert.match(primary, /数据统计/);
  assert.match(primary, /图例说明/);
  assert.match(controller, /pfdFetchPlanSchedule/);
  assert.match(controller, /usePfdBusinessDictionary/);
  assert.match(controller, /businessDictionary\.items\('developGroup'/);
  assert.match(primary, /developGroupSource/);
  assert.match(controller, /pfdPmsStatus/);
  assert.match(primary, /刷新排期/);
});

test('Pfd PMS 迁移页：只复用已定义的 plan:read，本地 Excel 导出保持 Legacy 只读范围', () => {
  assert.doesNotMatch(`${view}\n${controller}`, /usePlanScheduleStore|useFunctionStore|axios|request\(/);
  assert.match(controller, /pfdFetchPlanSchedule/);
  assert.match(controller, /businessDictionary\.refresh\(\)/);
  assert.match(controller, /await import\('exceljs'\)/);
  assert.match(controller, /URL\.createObjectURL/);
  assert.match(view, /@click="exportGanttData"/);
  assert.match(view, /Excel 由浏览器本地下载/);
  assert.match(view, /Legacy PMS 本身为只读甘特，不包含任务编辑或保存动作/);
  assert.match(controller, /Legacy PMS 仅提供只读甘特与本地 Excel 导出/);
});
