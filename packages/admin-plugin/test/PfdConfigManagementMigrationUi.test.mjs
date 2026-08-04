import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const view = new URL('../vue/phoenix-function-develop/views/PfdConfigManagementMigration.vue', import.meta.url);

test('Pfd 配置管理：Legacy 的主要配置分组已经替代通用迁移占位页', async () => {
  const source = await readFile(view, 'utf8');
  for (const label of ['公司信息', '全景图配置', '标签图标', '标签', '对标软件', '自定义分组', '开发分组', '阶段', '年份颜色', '列显示配置']) {
    assert.match(source, new RegExp(label));
  }
  assert.doesNotMatch(source, /PfdMigrationPlaceholder/);
  assert.match(source, /保存配置（迁移中）/);
  assert.match(source, /PnwPageLayout/);
});
