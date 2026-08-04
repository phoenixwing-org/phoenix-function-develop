<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Legacy: frontend/src/views/ConfigManagement.vue. API/write capability 尚未接通。 -->
<template>
  <PnwPageLayout title="配置管理">
    <template #actions>
      <el-button disabled>刷新配置（迁移中）</el-button>
      <el-button type="primary" disabled>保存配置（迁移中）</el-button>
    </template>

    <main class="pfd-config-management">
      <el-alert
        title="配置管理页面已按 Legacy 外观迁入"
        type="info"
        :closable="false"
        description="公司信息、全景图、标签、分组、阶段、年份颜色和列显示配置已恢复为页面壳；读取、保存、导入和备份仍需独立 API/权限契约，因此全部禁用。"
      />

      <div class="pfd-config-grid">
        <section class="pfd-config-card">
          <h2>公司信息</h2>
          <el-form label-width="88px">
            <el-form-item label="公司名称"><el-input placeholder="配置读取迁移中" disabled /></el-form-item>
            <el-form-item label="编写人"><el-input placeholder="配置读取迁移中" disabled /></el-form-item>
            <el-form-item label="责任人"><el-input placeholder="配置读取迁移中" disabled /></el-form-item>
          </el-form>
        </section>

        <section class="pfd-config-card">
          <h2>全景图配置</h2>
          <el-form label-width="88px">
            <el-form-item label="标题"><el-input placeholder="配置读取迁移中" disabled /></el-form-item>
            <el-form-item label="副标题"><el-input placeholder="配置读取迁移中" disabled /></el-form-item>
            <el-form-item label="宽度(px)"><el-input-number :model-value="1400" disabled /></el-form-item>
            <el-form-item label="对比度阈值"><el-input-number :model-value="0.4" :precision="2" disabled /></el-form-item>
          </el-form>
        </section>

        <section v-for="group in listGroups" :key="group.title" class="pfd-config-card">
          <div class="pfd-card-header"><h2>{{ group.title }}</h2><el-button type="primary" size="small" disabled>添加</el-button></div>
          <el-table :data="group.items" border size="small">
            <el-table-column type="index" label="序号" width="64" />
            <el-table-column :label="group.column" min-width="150">
              <template #default="{ row }"><el-input :model-value="row.value" disabled /></template>
            </el-table-column>
            <el-table-column label="操作" width="78"><template #default><el-button link type="danger" disabled>删除</el-button></template></el-table-column>
          </el-table>
        </section>

        <section class="pfd-config-card">
          <div class="pfd-card-header"><h2>年份颜色</h2><el-button type="primary" size="small" disabled>添加</el-button></div>
          <el-table :data="yearColors" border size="small">
            <el-table-column prop="year" label="年份" width="110" />
            <el-table-column prop="label" label="标签" min-width="140" />
            <el-table-column label="颜色" width="96"><template #default="{ row }"><el-color-picker :model-value="row.color" disabled /></template></el-table-column>
            <el-table-column label="操作" width="78"><template #default><el-button link type="danger" disabled>删除</el-button></template></el-table-column>
          </el-table>
        </section>

        <section class="pfd-config-card pfd-config-card-full">
          <div class="pfd-card-header"><h2>列显示配置</h2><el-button type="primary" size="small" disabled>重置为默认</el-button></div>
          <el-alert type="info" :closable="false" description="功能名称列固定在第一列；列宽、显示和固定位置将在配置读写接口完成后开放。" />
          <el-table :data="columnPreview" border size="small" class="pfd-column-table">
            <el-table-column type="index" label="序号" width="64" />
            <el-table-column prop="label" label="列名" min-width="140" />
            <el-table-column prop="prop" label="字段名" min-width="150" />
            <el-table-column prop="width" label="宽度" width="96" />
            <el-table-column label="显示" width="76"><template #default="{ row }"><el-checkbox :model-value="row.visible" disabled /></template></el-table-column>
            <el-table-column label="固定" width="90"><template #default="{ row }">{{ row.fixed || '-' }}</template></el-table-column>
          </el-table>
        </section>
      </div>
    </main>
  </PnwPageLayout>
</template>

<script setup lang="ts">
import { PnwPageLayout } from 'phoenix-wing';
import PfdMigrationStatusPrimary from '../components/PfdMigrationStatusPrimary.vue';
import { usePfdPagePrimaryContribution } from '../shell/PfdPrimaryContributions';

const listGroups = [
  { title: '标签图标', column: '标签 / 图标', items: [{ value: '配置读取迁移中' }] },
  { title: '标签', column: '标签名', items: [{ value: '配置读取迁移中' }] },
  { title: '对标软件', column: '软件名称', items: [{ value: '配置读取迁移中' }] },
  { title: '自定义分组', column: '分组名称', items: [{ value: '配置读取迁移中' }] },
  { title: '开发分组', column: '分组名称', items: [{ value: '配置读取迁移中' }] },
  { title: '阶段', column: '阶段名称', items: [{ value: '配置读取迁移中' }] },
];

const yearColors = [
  { year: '2024年及以前', label: '历史项目', color: '#909399' },
  { year: '2025年', label: '当前计划', color: '#409EFF' },
  { year: '2026年', label: '后续计划', color: '#67C23A' },
  { year: '2030年及以后', label: '远期计划', color: '#303133' },
];

const columnPreview = [
  { label: '功能名称', prop: 'function', width: 220, visible: true, fixed: '左侧' },
  { label: '目标年份', prop: 'targetYear', width: 100, visible: true, fixed: '' },
  { label: '开发分组', prop: 'developGroup', width: 150, visible: true, fixed: '' },
  { label: '人月', prop: 'personMonths', width: 90, visible: true, fixed: '' },
];

usePfdPagePrimaryContribution('/function-develop/config', {
  component: PfdMigrationStatusPrimary,
  props: { title: '配置管理 Primary', sections: [
    { id: 'actions', title: '操作', lines: ['拉取配置、保存配置、备份与导入 JSON 均等待配置 API 与权限契约接通。', '当前页面仅恢复配置分组、列显示和颜色表的布局。'] },
    { id: 'state', title: '配置状态', lines: ['用户、权限和 Host 设置由 Cool/Pah 复用，不作为 Function 配置导入。', '业务配置读写完成前，所有写入控件保持禁用。'] },
  ] },
});
</script>

<style scoped>
.pfd-config-management { min-height: 100%; padding: 10px; color: var(--el-text-color-regular); }
.pfd-config-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
.pfd-config-card { min-width: 0; padding: 14px; border: 1px solid var(--el-border-color); background: var(--el-bg-color); }
.pfd-config-card-full { grid-column: 1 / -1; }
.pfd-config-card h2 { margin: 0; font-size: 16px; color: var(--el-text-color-primary); }
.pfd-card-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.pfd-column-table { width: 100%; margin-top: 12px; }
@media (max-width: 768px) { .pfd-config-grid { grid-template-columns: 1fr; } .pfd-config-card-full { grid-column: auto; } }
</style>
