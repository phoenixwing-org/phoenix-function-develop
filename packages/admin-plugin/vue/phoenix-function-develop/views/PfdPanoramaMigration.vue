<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <PnwPageLayout title="全景图">
    <template #actions>
      <el-select v-model="rowGroupBy" class="pfd-panorama-select" @change="handleGroupChange">
        <el-option v-for="option in groupOptions" :key="option.value" :label="`行-${option.label}`" :value="option.value" :disabled="option.value === colGroupBy" />
      </el-select>
      <el-select v-model="colGroupBy" class="pfd-panorama-select" @change="handleGroupChange">
        <el-option v-for="option in groupOptions" :key="option.value" :label="`列-${option.label}`" :value="option.value" :disabled="option.value === rowGroupBy" />
      </el-select>
      <span class="pfd-panorama-width-label">全景图宽度(px)</span>
      <el-input-number v-model="panoramaWidth" :min="800" :max="5000" :step="100" class="pfd-panorama-width" />
      <el-tooltip content="截图和拖放编辑将在写入能力迁移后开放"><el-button disabled>截图（迁移中）</el-button></el-tooltip>
      <PfdRefreshButton :loading="loading" @click="handleRefresh" />
    </template>

    <main class="pfd-panorama" v-loading="loading">
      <el-card class="pfd-panorama-card" :style="{ maxWidth: `${panoramaWidth}px` }">
        <el-empty v-if="rows.length === 0 || columns.length === 0" description="暂无可展示的功能数据" />
        <div v-else class="pfd-panorama-scroll">
          <table class="pfd-panorama-table">
            <colgroup><col class="pfd-panorama-first-column" /><col v-for="column in columns" :key="String(column)" /></colgroup>
            <thead>
              <tr class="pfd-panorama-roof"><th :colspan="columns.length + 1"><div class="pfd-panorama-roof-content"><strong>功能全景图</strong><span>按 {{ groupLabel(rowGroupBy) }} 与 {{ groupLabel(colGroupBy) }} 展示</span></div></th></tr>
              <tr><th class="pfd-panorama-axis">分类</th><th v-for="column in columns" :key="String(column)" class="pfd-panorama-axis">{{ formatAxis(column, colGroupBy) }}</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="String(row)">
                <th class="pfd-panorama-row-label">{{ formatAxis(row, rowGroupBy) }}</th>
                <td v-for="column in columns" :key="`${row}-${column}`"><div class="pfd-panorama-cell">
                  <article v-for="item in cellData(row, column)" :key="item.id ?? item.function" class="pfd-panorama-tag" :style="{ backgroundColor: yearColor(item.targetYear) }">
                    <span v-if="item.tag" class="pfd-panorama-tag-icon">{{ item.tag }}</span><span>{{ item.function }}</span><small v-if="item.personMonths">({{ item.personMonths }}月)</small>
                  </article>
                  <span v-if="cellData(row, column).length === 0" class="pfd-panorama-empty">-</span>
                </div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="pfd-panorama-legend"><span>共 {{ items.length }} 条记录</span><span>行数：{{ rows.length }}</span><span>列数：{{ columns.length }}</span><el-tag size="small" type="info">拖放、截图与批量评估迁移中</el-tag></footer>
      </el-card>
    </main>
  </PnwPageLayout>
</template>

<script setup lang="ts">
import { PnwPageLayout } from 'phoenix-wing';
import PfdRefreshButton from '../components/PfdRefreshButton.vue';
import { usePfdPanorama } from './PfdPanoramaController';

const { loading, items, rowGroupBy, colGroupBy, panoramaWidth, groupOptions, rows, columns, cellData, formatAxis, groupLabel, handleGroupChange, handleRefresh, yearColor } = usePfdPanorama();
</script>

<style scoped>
.pfd-panorama { height: 100%; overflow: auto; }
.pfd-panorama-select { width: 160px; }.pfd-panorama-width { width: 150px; }.pfd-panorama-width-label { color: var(--el-text-color-secondary); font-size: 13px; white-space: nowrap; }
.pfd-panorama-card { margin: 0 auto; min-height: 100%; }.pfd-panorama-scroll { overflow: auto; }.pfd-panorama-table { width: 100%; min-width: 800px; border-collapse: separate; border-spacing: 14px; table-layout: fixed; }.pfd-panorama-first-column { width: 48px; }
.pfd-panorama-roof th { border: 0; padding: 0; }.pfd-panorama-roof-content { min-height: 110px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 8px; padding: 14px; color: var(--el-color-white); background: linear-gradient(135deg, var(--el-color-primary-dark-2), var(--el-color-primary)); clip-path: polygon(50% 0%, 0% 100%, 100% 100%); }.pfd-panorama-roof-content strong { font-size: 26px; }.pfd-panorama-roof-content span { padding-bottom: 8px; }
.pfd-panorama-axis { padding: 12px 8px; color: var(--el-color-white); background: var(--el-color-primary); border: 1px solid var(--el-color-primary-dark-2); text-align: center; }.pfd-panorama-row-label { padding: 12px 6px; color: var(--el-text-color-primary); background: var(--el-fill-color-light); writing-mode: vertical-rl; text-align: center; }.pfd-panorama-table td { min-width: 140px; padding: 8px; vertical-align: top; border: 1px solid var(--el-border-color); background: var(--el-bg-color); }
.pfd-panorama-cell { display: grid; gap: 6px; min-height: 110px; }.pfd-panorama-tag { display: flex; gap: 6px; align-items: flex-start; padding: 8px; color: var(--el-color-white); border-radius: 4px; line-height: 1.4; }.pfd-panorama-tag-icon { font-size: 12px; font-weight: 700; }.pfd-panorama-tag small { margin-left: auto; white-space: nowrap; }.pfd-panorama-empty { align-self: center; color: var(--el-text-color-placeholder); font-style: italic; }
.pfd-panorama-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 12px; padding: 10px; color: var(--el-text-color-secondary); background: var(--el-fill-color-light); }
@media (max-width: 720px) { .pfd-panorama-select,.pfd-panorama-width { width: 100%; }.pfd-panorama { overflow-x: hidden; }.pfd-panorama-card { min-width: 0; }.pfd-panorama-roof-content strong { font-size: 20px; } }
</style>
