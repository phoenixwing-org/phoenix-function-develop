<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Legacy: frontend/src/views/ConfigManagement.vue. 仅 Function 自有四个配置键可读写，字典仍复用 Host。 -->
<template>
  <PnwPageLayout title="配置管理">
    <main v-loading="loading" class="pfd-config-management">
      <el-alert
        title="配置管理页面已按 Legacy 外观迁入"
        type="info"
        :closable="false"
        description="公司信息、全景图、年份颜色和列显示可以按权限编辑和本地备份；标签、分组和阶段由 Host 业务字典统一维护，本页只读展示，不写入 Function 配置 JSON。"
      />

      <div class="pfd-config-grid">
        <section class="pfd-config-card">
          <h2>公司信息</h2>
          <el-form label-width="88px">
            <el-form-item label="公司名称"><el-input v-model="company.name" :disabled="!editing" /></el-form-item>
            <el-form-item label="编写人"><el-input v-model="company.author" placeholder="未配置" :disabled="!editing" /></el-form-item>
            <el-form-item label="责任人"><el-input v-model="company.owner" placeholder="未配置" :disabled="!editing" /></el-form-item>
          </el-form>
          <p class="pfd-config-source">{{ configSourceSummary }}</p>
        </section>

        <section class="pfd-config-card">
          <h2>全景图配置</h2>
          <el-form label-width="88px">
            <el-form-item label="标题"><el-input v-model="panorama.title" :disabled="!editing" /></el-form-item>
            <el-form-item label="副标题"><el-input v-model="panorama.subtitle" :disabled="!editing" /></el-form-item>
            <el-form-item label="宽度(px)"><el-input-number v-model="panorama.width" :min="800" :max="5000" :disabled="!editing" /></el-form-item>
            <el-form-item label="对比度阈值"><el-input-number v-model="panorama.contrastThreshold" :min="0" :max="1" :step="0.05" :precision="2" :disabled="!editing" /></el-form-item>
          </el-form>
          <p class="pfd-config-source">{{ configSourceSummary }} `config:update` 权限就绪后可保存。</p>
        </section>

        <section v-for="group in listGroups" :key="group.title" class="pfd-config-card">
          <div class="pfd-card-header">
            <h2>{{ group.title }}</h2>
            <el-tag :type="group.source.startsWith('Host 业务字典') ? 'success' : 'warning'" effect="plain">
              {{ group.source.startsWith('Host 业务字典') ? '系统字典（只读）' : '系统字典（待 Host 物化）' }}
            </el-tag>
          </div>
          <el-table :data="group.items" border size="small" empty-text="暂无可由当前功能资料推导的值">
            <el-table-column type="index" label="序号" width="64" />
            <el-table-column :label="group.column" min-width="150">
              <template #default="{ row }"><el-input :model-value="row.value" disabled /></template>
            </el-table-column>
            <el-table-column label="管理" width="160"><template #default><span class="pfd-config-dictionary-owner">{{ group.source.startsWith('Host 业务字典') ? '系统字典维护' : '等待 Host 物化' }}</span></template></el-table-column>
          </el-table>
          <p class="pfd-config-source">{{ group.source }} · 字典键：{{ group.typeKey }}</p>
        </section>

        <section class="pfd-config-card">
          <div class="pfd-card-header"><h2>年份颜色</h2><el-button type="primary" size="small" :disabled="!editing" @click="addYearColor">添加</el-button></div>
          <el-table :data="yearColors" border size="small">
            <el-table-column label="年份" width="130"><template #default="{ row }"><el-select v-model="row.year" :disabled="!editing"><el-option label="2024年及以前" value="2024年及以前" /><el-option v-for="year in [2025, 2026, 2027, 2028, 2029]" :key="year" :label="`${year}年`" :value="`${year}年`" /><el-option label="2030年及以后" value="2030年及以后" /></el-select></template></el-table-column>
            <el-table-column label="标签" min-width="140"><template #default="{ row }"><el-input v-model="row.label" :disabled="!editing" /></template></el-table-column>
            <el-table-column label="颜色" width="96"><template #default="{ row }"><el-color-picker v-model="row.color" :disabled="!editing" /></template></el-table-column>
            <el-table-column label="操作" width="76"><template #default="{ $index }"><el-button link type="danger" :disabled="!editing" @click="removeYearColor($index)">删除</el-button></template></el-table-column>
          </el-table>
          <p class="pfd-config-source">由 Function 自有配置提供；编辑后通过 `config:update` 保存。</p>
        </section>

        <section class="pfd-config-card pfd-config-card-full">
          <div class="pfd-card-header"><h2>列显示配置</h2><el-button type="primary" size="small" :disabled="!editing" @click="resetColumns">重置为默认</el-button></div>
          <el-alert type="info" :closable="false" description="功能名称列固定在第一列；列宽、显示和固定位置属于 Function 自有配置。" />
          <el-table :data="columns" border size="small" class="pfd-column-table">
            <el-table-column type="index" label="序号" width="64" />
            <el-table-column prop="label" label="列名" min-width="140" />
            <el-table-column prop="prop" label="字段名" min-width="150" />
            <el-table-column label="宽度" width="120"><template #default="{ row }"><el-input-number v-model="row.width" :min="50" :max="500" :disabled="!editing" /></template></el-table-column>
            <el-table-column label="显示" width="76"><template #default="{ row }"><el-checkbox v-model="row.visible" :disabled="!editing || row.prop === 'function'" /></template></el-table-column>
            <el-table-column label="固定" width="120"><template #default="{ row }"><el-select v-model="row.fixed" :disabled="!editing || row.prop === 'function'"><el-option label="不固定" value="" /><el-option label="左侧" value="左侧" /><el-option label="右侧" value="右侧" /></el-select></template></el-table-column>
            <el-table-column label="操作" width="76"><template #default="{ $index, row }"><el-button link type="danger" :disabled="!editing || row.prop === 'function'" @click="removeColumn($index)">删除</el-button></template></el-table-column>
          </el-table>
          <p class="pfd-config-source">列显示由 Function 自有配置提供；读取失败时使用 Legacy fallback。</p>
        </section>
      </div>
      <input ref="importInput" class="pfd-config-import-input" type="file" accept=".json,application/json" @change="importConfigFile" />
    </main>
  </PnwPageLayout>
</template>

<script setup lang="ts">
import { PnwPageLayout } from 'phoenix-wing';
import PfdConfigManagementPrimary from '../components/PfdConfigManagementPrimary.vue';
import { usePfdPagePrimaryContribution } from '../shell/PfdPrimaryContributions';
import { usePfdConfigManagement } from './PfdConfigManagementController';

const {
  loading, loadError, company, panorama, listGroups, columns, yearColors, sourceSummary, configSourceSummary, dictionarySummary,
  editing, saving, hasChanges, canConfigUpdate, startEdit, cancelEdit, saveConfig, backupConfig, chooseConfigImport, importConfigFile, importInput, addYearColor, removeYearColor, resetColumns, removeColumn, openSystemDictionary, refreshPreview,
} = usePfdConfigManagement();

usePfdPagePrimaryContribution('/function-develop/config', {
  component: PfdConfigManagementPrimary,
  props: { model: { loading, loadError, sourceSummary, dictionarySummary, editing, saving, hasChanges, canConfigUpdate, startEdit, cancelEdit, saveConfig, backupConfig, chooseConfigImport, openSystemDictionary, refreshPreview } },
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
.pfd-config-source { margin: 10px 0 0; color: var(--el-text-color-secondary); font-size: 12px; line-height: 1.55; }
.pfd-config-dictionary-owner { color: var(--el-text-color-secondary); font-size: 12px; }
.pfd-config-import-input { display: none; }
@media (max-width: 768px) { .pfd-config-grid { grid-template-columns: 1fr; } .pfd-config-card-full { grid-column: auto; } }
</style>
