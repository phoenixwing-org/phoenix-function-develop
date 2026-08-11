<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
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
      <el-button :loading="screenshotLoading" :disabled="loading || !rows.length || !columns.length" @click="handleScreenshot">截图</el-button>
      <PfdRefreshButton :loading="loading" @click="handleRefresh" />
    </template>

    <main ref="panoramaCaptureRef" class="pfd-panorama" v-loading="loading">
      <el-card class="pfd-panorama-card" :style="{ maxWidth: `${panoramaWidth}px` }">
        <el-empty v-if="rows.length === 0 || columns.length === 0" description="暂无可展示的功能数据" />
        <div v-else class="pfd-panorama-scroll">
          <table class="pfd-panorama-table">
            <colgroup><col class="pfd-panorama-first-column" /><col v-for="column in columns" :key="String(column)" /></colgroup>
            <thead>
              <tr class="pfd-panorama-roof"><th :colspan="columns.length + 1"><div class="pfd-panorama-roof-content"><strong>{{ panoramaTitle }}</strong><span>{{ panoramaSubtitle || `按 ${groupLabel(rowGroupBy)} 与 ${groupLabel(colGroupBy)} 展示` }}</span></div></th></tr>
              <tr><th class="pfd-panorama-axis">分类</th><th v-for="column in columns" :key="String(column)" class="pfd-panorama-axis">{{ formatAxis(column, colGroupBy) }}</th></tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="String(row)">
                <th class="pfd-panorama-row-label">{{ formatAxis(row, rowGroupBy) }}</th>
                <td v-for="column in columns" :key="`${row}-${column}`" :class="{ 'pfd-panorama-drop-target': canFunctionUpdate }" @dragover.prevent @drop="handleDrop($event, row, column)"><div class="pfd-panorama-cell">
                  <article v-for="item in cellData(row, column)" :key="item.id ?? item.function" class="pfd-panorama-tag" :class="{ 'is-draggable': canFunctionUpdate }" :draggable="canFunctionUpdate && !dropSaving" :style="{ backgroundColor: yearColor(item.targetYear) }" @dragstart="handleDragStart($event, item)">
                    <span v-if="getTagIcon(item.tag)" class="pfd-panorama-tag-icon">{{ getTagIcon(item.tag) }}</span><span>{{ item.function }}</span><span v-if="!showOnlyOutsource && hasOutsourceCost(item)" class="pfd-panorama-outsource-icon" title="有外包费用">¥</span><small v-if="showOnlyOutsource && hasOutsourceCost(item)" class="pfd-panorama-outsource-cost">¥{{ formatOutsourceCost(item.outsourceCost) }}万</small><small v-if="showPersonMonths && item.personMonths != null">({{ item.personMonths }}月)</small>
                  </article>
                  <span v-if="cellData(row, column).length === 0" class="pfd-panorama-empty">-</span>
                </div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <section v-if="showLegend" class="pfd-panorama-legend-details" aria-label="全景图图例说明">
          <div class="pfd-panorama-legend-section"><strong>年份颜色对应关系：</strong><div class="pfd-panorama-legend-items"><label v-for="config in yearColorConfig" :key="String(config.year)" class="pfd-panorama-legend-item"><el-checkbox v-model="visibleYears[String(config.year)]" /><el-tag :style="{ backgroundColor: config.color, color: yearColorTextColor(config.color), border: 'none' }">{{ config.label }}</el-tag></label></div></div>
          <div class="pfd-panorama-legend-section"><strong>标签图标说明：</strong><div class="pfd-panorama-legend-items"><span v-for="item in tagLegend" :key="item.tag" class="pfd-panorama-legend-item"><b>{{ item.icon }}</b>{{ item.tag }}</span></div></div>
          <div class="pfd-panorama-legend-section"><strong>其他标识说明：</strong><div class="pfd-panorama-legend-items"><span class="pfd-panorama-legend-item"><b class="pfd-panorama-outsource-icon">¥</b>有外包费用</span></div></div>
        </section>
        <footer class="pfd-panorama-legend"><span>共 {{ items.length }} 条记录</span><span>行数：{{ rows.length }}</span><span>列数：{{ columns.length }}</span><el-tag size="small" :type="configSource === 'plugin-config' ? 'success' : 'info'">{{ configSource === 'plugin-config' ? '已读取 Function 业务配置' : 'Legacy 配置 fallback' }}</el-tag><el-tag size="small" type="info">截图可本地下载；{{ canFunctionUpdate ? '可拖放卡片并保存分组' : '拖放需要 function:update 权限' }}；批量评估已接通</el-tag></footer>
      </el-card>
    </main>
  </PnwPageLayout>

  <el-dialog v-model="batchEvaluationDialogVisible" title="批量评估当前功能" width="min(920px, calc(100vw - 32px))" :close-on-click-modal="false">
    <el-alert type="info" :closable="false" title="评估使用当前已保存的人月和外包费用">
      <template #default>批量评估不会恢复旧版未保存修改队列。勾选“自动采纳”时，每条评估会通过独立事务写回对应功能并归档该评估。</template>
    </el-alert>
    <el-form label-position="top" class="pfd-panorama-batch-form">
      <el-form-item label="统一评估理由" required><el-input v-model="batchEvaluationReason" type="textarea" :rows="3" maxlength="20000" show-word-limit /></el-form-item>
      <el-form-item><el-checkbox v-model="batchEvaluationAutoAdopt" :disabled="!canEvaluationAdopt">创建后自动采纳</el-checkbox><span v-if="!canEvaluationAdopt" class="pfd-panorama-batch-muted">当前角色缺少 evaluation:adopt，仍可仅创建评估记录。</span></el-form-item>
    </el-form>
    <el-table :data="batchEvaluationCandidates" max-height="360" @selection-change="setBatchEvaluationSelection">
      <el-table-column type="selection" width="52" />
      <el-table-column prop="id" label="ID" width="76" />
      <el-table-column prop="function" label="功能名称" min-width="230" />
      <el-table-column prop="personMonths" label="当前人月" width="110" />
      <el-table-column prop="outsourceCost" label="当前外包费用" width="140" />
    </el-table>
    <p class="pfd-panorama-batch-muted">已选择 {{ selectedBatchEvaluationIds.length }} 条；失败项会保留错误明细，不会伪报全部成功。</p>
    <el-alert v-if="batchEvaluationFailures.length" type="warning" :closable="false" :title="`${batchEvaluationFailures.length} 条评估失败`" class="pfd-panorama-batch-errors"><ul><li v-for="failure in batchEvaluationFailures" :key="failure">{{ failure }}</li></ul></el-alert>
    <template #footer><el-button :disabled="batchEvaluationSaving" @click="batchEvaluationDialogVisible = false">取消</el-button><el-button type="primary" :loading="batchEvaluationSaving" :disabled="!canEvaluationCreate || !selectedBatchEvaluationIds.length" @click="submitBatchEvaluation">创建批量评估</el-button></template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import html2canvas from '../runtime/PfdHtml2CanvasRuntime.js';
import { PnwPageLayout } from 'phoenix-wing';
import PfdPanoramaPrimary from '../components/PfdPanoramaPrimary.vue';
import PfdRefreshButton from '../components/PfdRefreshButton.vue';
import { usePfdPagePrimaryContribution } from '../shell/PfdPrimaryContributions';
import { usePfdPanorama } from './PfdPanoramaController';

const pfdPanoramaPrimarySections = reactive({ grouping: true, display: true, stats: true, changes: true });
const { loading, items, rowGroupBy, colGroupBy, panoramaWidth, panoramaTitle, panoramaSubtitle, configSource, groupOptions, rows, columns, cellData, formatAxis, groupLabel, handleGroupChange, handleRefresh, yearColor, yearColorTextColor, yearColorConfig, visibleYears, showLegend, showPersonMonths, showOnlyOutsource, showAllPersonMonths, isPersonMonthsGrouped, tagLegend, getTagIcon, hasOutsourceCost, formatOutsourceCost, canFunctionUpdate, dropSaving, handleDragStart, handleDrop, canEvaluationCreate, canEvaluationAdopt, batchEvaluationCandidates, batchEvaluationDialogVisible, batchEvaluationSaving, batchEvaluationReason, batchEvaluationAutoAdopt, selectedBatchEvaluationIds, batchEvaluationFailures, openBatchEvaluation, setBatchEvaluationSelection, submitBatchEvaluation } = usePfdPanorama();
const panoramaCaptureRef = ref<HTMLElement>();
const screenshotLoading = ref(false);

async function handleScreenshot() {
  const card = panoramaCaptureRef.value?.querySelector<HTMLElement>('.pfd-panorama-card');
  if (!card) {
    ElMessage.error('无法定位全景图，请刷新页面后重试');
    return;
  }
  screenshotLoading.value = true;
  try {
    const table = card.querySelector<HTMLElement>('.pfd-panorama-table');
    const width = Math.max(card.scrollWidth, card.offsetWidth, table?.scrollWidth || 0);
    const height = Math.max(card.scrollHeight, card.offsetHeight, table?.scrollHeight || 0);
    const computedBackground = getComputedStyle(card).backgroundColor;
    const canvas = await html2canvas(card, {
      backgroundColor: computedBackground === 'rgba(0, 0, 0, 0)' ? undefined : computedBackground,
      scale: 2,
      useCORS: true,
      logging: false,
      width,
      height,
      windowWidth: width,
      windowHeight: height,
      scrollX: 0,
      scrollY: 0,
      onclone: documentClone => {
        const clone = documentClone.querySelector<HTMLElement>('.pfd-panorama-card');
        const scroll = clone?.querySelector<HTMLElement>('.pfd-panorama-scroll');
        if (clone) { clone.style.overflow = 'visible'; clone.style.maxWidth = 'none'; }
        if (scroll) { scroll.style.overflow = 'visible'; scroll.style.maxHeight = 'none'; }
      },
    });
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('截图编码失败');
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    anchor.href = url;
    anchor.download = `全景图_${timestamp}.png`;
    anchor.click();
    URL.revokeObjectURL(url);
    ElMessage.success('全景图截图已下载到浏览器默认下载目录');
  } catch (error) {
    ElMessage.error(error instanceof Error ? `截图失败：${error.message}` : '截图失败，请重试');
  } finally {
    screenshotLoading.value = false;
  }
}

usePfdPagePrimaryContribution('/function-develop/panorama', {
  component: PfdPanoramaPrimary,
  props: { model: { sections: pfdPanoramaPrimarySections, rowGroupBy, colGroupBy, panoramaWidth, groupOptions, items, rows, columns, showLegend, showPersonMonths, showOnlyOutsource, showAllPersonMonths, isPersonMonthsGrouped, handleGroupChange, canEvaluationCreate, openBatchEvaluation } },
});
</script>

<style scoped>
.pfd-panorama { height: 100%; overflow: auto; }
.pfd-panorama-select { width: 160px; }.pfd-panorama-width { width: 150px; }.pfd-panorama-width-label { color: var(--el-text-color-secondary); font-size: 13px; white-space: nowrap; }
.pfd-panorama-card { margin: 0 auto; min-height: 100%; }.pfd-panorama-scroll { overflow: auto; }.pfd-panorama-table { width: 100%; min-width: 800px; border-collapse: separate; border-spacing: 14px; table-layout: fixed; }.pfd-panorama-first-column { width: 48px; }
.pfd-panorama-roof th { border: 0; padding: 0; }.pfd-panorama-roof-content { min-height: 110px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 8px; padding: 14px; color: var(--el-color-white); background: linear-gradient(135deg, var(--el-color-primary-dark-2), var(--el-color-primary)); clip-path: polygon(50% 0%, 0% 100%, 100% 100%); }.pfd-panorama-roof-content strong { font-size: 26px; }.pfd-panorama-roof-content span { padding-bottom: 8px; }
.pfd-panorama-axis { padding: 12px 8px; color: var(--el-color-white); background: var(--el-color-primary); border: 1px solid var(--el-color-primary-dark-2); text-align: center; }.pfd-panorama-row-label { padding: 12px 6px; color: var(--el-text-color-primary); background: var(--el-fill-color-light); writing-mode: vertical-rl; text-align: center; }.pfd-panorama-table td { min-width: 140px; padding: 8px; vertical-align: top; border: 1px solid var(--el-border-color); background: var(--el-bg-color); }
.pfd-panorama-cell { display: grid; gap: 6px; min-height: 110px; }.pfd-panorama-drop-target { transition: background-color .15s ease; }.pfd-panorama-drop-target:hover { background: var(--el-fill-color-light); }.pfd-panorama-tag { display: flex; gap: 6px; align-items: flex-start; padding: 8px; color: var(--el-color-white); border-radius: 4px; line-height: 1.4; }.pfd-panorama-tag.is-draggable { cursor: grab; }.pfd-panorama-tag.is-draggable:active { cursor: grabbing; }.pfd-panorama-tag-icon { font-size: 12px; font-weight: 700; }.pfd-panorama-tag small { margin-left: auto; white-space: nowrap; }.pfd-panorama-outsource-icon { display: inline-grid; place-items: center; min-width: 16px; border-radius: 2px; background: var(--el-color-primary); color: var(--el-color-white); font-style: normal; font-weight: 700; }.pfd-panorama-outsource-cost { margin-left: auto; }.pfd-panorama-empty { align-self: center; color: var(--el-text-color-placeholder); font-style: italic; }
.pfd-panorama-legend-details { display: grid; gap: 14px; margin-top: 12px; padding: 14px; background: var(--el-fill-color-light); }.pfd-panorama-legend-section { display: grid; grid-template-columns: minmax(132px, auto) 1fr; gap: 12px; align-items: start; color: var(--el-text-color-regular); }.pfd-panorama-legend-items { display: flex; flex-wrap: wrap; gap: 10px 16px; }.pfd-panorama-legend-item { display: inline-flex; align-items: center; gap: 7px; color: var(--el-text-color-regular); }.pfd-panorama-legend-item b { font-size: 18px; }
.pfd-panorama-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 12px; padding: 10px; color: var(--el-text-color-secondary); background: var(--el-fill-color-light); }
.pfd-panorama-batch-form { margin-top: 14px; }.pfd-panorama-batch-muted { margin: 10px 0; color: var(--el-text-color-secondary); font-size: 13px; }.pfd-panorama-batch-errors { margin-top: 12px; }.pfd-panorama-batch-errors ul { margin: 0; padding-left: 20px; }
@media (max-width: 720px) { .pfd-panorama-select,.pfd-panorama-width { width: 100%; }.pfd-panorama { overflow-x: hidden; }.pfd-panorama-card { min-width: 0; }.pfd-panorama-roof-content strong { font-size: 20px; }.pfd-panorama-legend-section { grid-template-columns: 1fr; gap: 8px; } }
</style>
