import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const source = await readFile(
  new URL('../vue/phoenix-function-develop/views/PfdWorkHoursMigration.vue', import.meta.url),
  'utf8',
);

test('Pfd 工时迁移页：保留 Legacy 的三段工具栏、导入、列表和图表页面结构', () => {
  assert.match(source, /<PnwPageLayout title="工时分析">/);
  assert.match(source, /数据导入/);
  assert.match(source, /数据列表/);
  assert.match(source, /图表分析/);
  assert.match(source, /导入工时数据/);
  assert.match(source, /工时记录列表/);
  assert.match(source, /工时趋势分析/);
  assert.match(source, /单人详细分析/);
  assert.match(source, /折线图/);
  assert.match(source, /柱状图/);
  assert.match(source, /散点图/);
  assert.match(source, /饼图/);
  assert.match(source, /雷达图/);
});

test('Pfd 工时迁移页：复用纯领域算法，不把 Legacy 浏览器存储、文件读取或未定义 API 伪装为能力', () => {
  assert.match(source, /pfdAggregateWorkHoursByMonth/);
  assert.match(source, /pfdBuildWorkHoursMonthlyChartStatistics/);
  assert.match(source, /pfdBuildWorkHoursDetailRadarStatistics/);
  assert.doesNotMatch(source, /useWorkHoursStore/);
  assert.doesNotMatch(source, /ExcelJS/);
  assert.doesNotMatch(source, /axios|request\(/);
  assert.match(source, /选择 Excel 文件（迁移中）/);
  assert.match(source, /不读取 localStorage/);
});
