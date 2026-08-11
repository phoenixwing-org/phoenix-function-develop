<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <PnwPageLayout title="功能卡片">
    <template #actions>
      <PfdRefreshButton :loading="loading" @click="handleRefresh" />
      <el-button v-if="canFunctionView" @click="handleExportCardsMarkdown">导出 MD</el-button>
      <el-button v-if="canFunctionCreate" type="primary" @click="handleAdd">添加</el-button>
    </template>

    <main class="function-cards-container" v-loading="loading">
      <div class="pagination-container">
        <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize" :total="pagination.total" :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper" @size-change="handleFilterChange" @current-change="handleFilterChange" />
      </div>
      <div class="cards-scroll-container">
        <article v-for="row in tableData" :key="row.id" class="function-card-item">
          <el-card class="info-card" shadow="hover" @dblclick="canFunctionView && handleViewDetail(row)">
            <template #header>
              <div class="card-header-top">
                <div class="card-header-left">
                  <span class="card-id">ID: {{ row.id }}</span>
                  <el-button v-if="canFunctionView" link type="primary" class="card-function-name" @click="handleViewDetail(row)">{{ row.function }}</el-button>
                  <span v-else class="card-function-name">{{ row.function }}</span>
                  <span v-if="getTagIcon(row.tag)" class="tag-icon" aria-hidden="true">{{ getTagIcon(row.tag) }}</span>
                  <el-tag v-if="row.tag" size="small" type="info">{{ formatBusinessDictionaryValue('tag', row.tag) }}</el-tag>
                </div>
                <div class="card-meta">
                  <el-tag size="small" type="primary">{{ row.targetYear }}年</el-tag>
                  <el-tag v-if="row.developGroup" size="small" type="success">{{ formatBusinessDictionaryValue('developGroup', row.developGroup) }}</el-tag>
                  <el-tag v-if="row.personMonths" size="small" type="warning">{{ row.personMonths }}月</el-tag>
                  <el-tag v-if="row.outsourceCost && row.outsourceCost > 0" size="small" type="danger">{{ formatOutsourceCost(row.outsourceCost) }}</el-tag>
                  <el-tag v-if="row.adoptedEvaluator" size="small" type="info">评估人: {{ row.adoptedEvaluator }}</el-tag>
                  <el-tag v-else-if="row.adoptedEvaluationId && row.adoptedEvaluationId > 0" size="small">评估ID: {{ row.adoptedEvaluationId }}</el-tag>
                </div>
              </div>
            </template>
            <div class="card-body">
              <div v-if="row.competitor || row.clientGroup || row.phase" class="card-section"><div class="info-tags"><el-tag v-if="row.competitor" size="small" type="info">对标：{{ formatBusinessDictionaryValue('competitor', row.competitor) }}</el-tag><el-tag v-if="row.clientGroup" size="small" type="success">分组：{{ formatBusinessDictionaryValue('clientGroup', row.clientGroup) }}</el-tag><el-tag v-if="row.phase" size="small" type="warning">阶段：{{ formatBusinessDictionaryValue('phase', row.phase) }}</el-tag></div></div>
              <div v-if="row.remark" class="card-section"><div class="section-title">备注</div><div class="section-content remark-content">{{ row.remark }}</div></div>
              <div v-if="row.requirementDetail && row.id" class="card-section">
                <div class="section-title">需求详情<span class="section-hint">（Markdown 格式）</span><el-radio-group v-model="requirementDetailViewModes[row.id]" size="small" class="pfd-source-toggle"><el-radio-button value="source">源码</el-radio-button><el-radio-button value="preview">预览</el-radio-button></el-radio-group></div>
                <el-input v-if="requirementDetailViewModes[row.id] === 'source'" :model-value="row.requirementDetail" type="textarea" :autosize="{ minRows: 10, maxRows: 30 }" readonly />
                <div v-else class="requirement-detail-preview" v-html="pfdMarkdownToHtml(row.requirementDetail)" />
              </div>
            </div>
          </el-card>
        </article>
        <el-empty v-if="tableData.length === 0" description="暂无数据" class="empty-cards" />
      </div>
    </main>
  </PnwPageLayout>

  <PfdEditorDrawerHost v-model="drawerVisible" :size="drawerSize" :dirty="drawerDirty" :busy="drawerBusy" :mode="drawerIsNew ? 'create' : drawerEditMode ? 'edit' : 'view'" editor-id="function-detail" page-id="function-cards" :resource-key="currentFunction?.id" :guard-close="handleDrawerCloseGuard">
    <PfdFunctionDetailEditor :function="currentFunction" :edit-mode="drawerEditMode" :is-new="drawerIsNew" :busy="drawerBusy" :can-update="canFunctionUpdate" :dictionary-options="businessDictionaryOptions" @save="handleDetailSave" @close="handleDetailClose" @update:dirty="handleDetailDirtyChange" @update:edit-mode="drawerEditMode = $event" />
  </PfdEditorDrawerHost>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { marked } from '../runtime/PfdMarkedRuntime.js';
import { PnwPageLayout } from 'phoenix-wing';
import PfdEditorDrawerHost from '../components/PfdEditorDrawerHost.vue';
import PfdFunctionCardsPrimary from '../components/PfdFunctionCardsPrimary.vue';
import PfdFunctionDetailEditor from '../components/PfdFunctionDetailEditor.vue';
import PfdRefreshButton from '../components/PfdRefreshButton.vue';
import { usePfdPagePrimaryContribution } from '../shell/PfdPrimaryContributions';
import { useFunctionList } from './PfdFunctionListController';

const requirementDetailViewModes = ref<Record<number, 'source' | 'preview'>>({});
const pfdMarkdownToHtml = (value: string) => String(marked.parse(value));
const pfdCardsPrimarySections = reactive({ filters: true, stats: true, view: true, sort: true });
const {
  loading, searchKeyword, drawerVisible, drawerEditMode, drawerIsNew, drawerDirty, drawerBusy, currentFunction, drawerSize,
  filters, pagination, sortConfig, canFunctionView, canFunctionCreate, canFunctionUpdate, tableData, clientGroupOptions, competitorOptions, yearOptions, tagOptions, phaseOptions, developGroupOptions, evaluatorOptions, hasActiveFilters,
  handleRefresh, handleExportCardsMarkdown, handleAdd, handleViewDetail, handleFilterChange, handleOutsourceFilterChange, handleEvaluatedFilterChange, handleRequirementFilterChange, handleSortFieldChange, handleSortOrderChange, handleDrawerCloseGuard, handleDetailSave, handleDetailClose,
  handleDetailDirtyChange, formatOutsourceCost, getTagIcon, businessDictionaryOptions, formatBusinessDictionaryValue,
} = useFunctionList();

usePfdPagePrimaryContribution('/function-develop/cards', {
  component: PfdFunctionCardsPrimary,
  props: { model: { sections: pfdCardsPrimarySections, searchKeyword, filters, pagination, sortConfig, tableData, clientGroupOptions, competitorOptions, yearOptions, tagOptions, phaseOptions, developGroupOptions, evaluatorOptions, hasActiveFilters, handleFilterChange, handleOutsourceFilterChange, handleEvaluatedFilterChange, handleRequirementFilterChange, handleSortFieldChange, handleSortOrderChange } },
});
</script>

<style scoped>
.function-cards-container { display: flex; flex-direction: column; height: 100%; overflow: hidden; }
.card-header-left,.card-meta,.info-tags { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.pagination-container { flex-shrink: 0; padding: 12px 0; display: flex; justify-content: flex-end; }
.cards-scroll-container { flex: 1; min-height: 0; overflow: auto; padding: 8px 0; }
.function-card-item { margin-bottom: 16px; }.function-card-item:last-child { margin-bottom: 0; }
.info-card { width: 100%; transition: transform .3s, box-shadow .3s; }.info-card:hover { transform: translateY(-2px); }
.card-header-top { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; }
.card-header-left { flex: 1; min-width: 0; }.card-id,.section-hint { font-size: 12px; color: var(--el-text-color-secondary); }.card-function-name { font-size: 16px; font-weight: 500; padding: 0; }
.tag-icon { font-size: 18px; line-height: 1; }
.card-section { margin-bottom: 16px; }.card-section:last-child { margin-bottom: 0; }
.section-title { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 500; margin-bottom: 8px; }.pfd-source-toggle { margin-left: auto; }
.section-content { font-size: 13px; line-height: 1.6; color: var(--el-text-color-regular); }.remark-content { max-height: 100px; overflow: auto; padding: 8px; background: var(--el-fill-color-light); border-radius: 4px; }
.requirement-detail-preview { padding: 16px; line-height: 1.6; color: var(--el-text-color-primary); background: var(--el-fill-color-lighter); }.requirement-detail-preview :deep(pre) { overflow: auto; padding: 16px; background: var(--el-fill-color-light); }.requirement-detail-preview :deep(table) { width: 100%; border-collapse: collapse; }.requirement-detail-preview :deep(th),.requirement-detail-preview :deep(td) { padding: 6px 13px; border: 1px solid var(--el-border-color); }
.empty-cards { min-height: 200px; }
@media (max-width: 720px) { .card-header-top { align-items: stretch; }.card-meta { width: 100%; } }
</style>
