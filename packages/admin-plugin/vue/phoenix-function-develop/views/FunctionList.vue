<template>
  <PnwPageLayout title="功能列表">
    <template #actions>
      <div class="header-search-toolbar">
        <el-input v-model="searchKeyword" placeholder="搜索功能名称" style="width: 300px; margin-right: 10px;" clearable
          @input="loadData" />
        <el-select v-model="filters.clientGroup" placeholder="自定义分组" clearable style="width: 150px; margin-right: 10px;"
          @change="loadData">
          <el-option v-for="item in clientGroupOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-select v-model="filters.competitor" placeholder="对标软件" clearable style="width: 150px; margin-right: 10px;"
          @change="loadData">
          <el-option v-for="item in competitorOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </div>
      <RefreshButton @click="handleRefresh" :loading="loading" permission="function.view" />
      <el-button v-if="canFunctionDelete" type="danger" plain :disabled="!selectedIds.length || loading" @click="handleDelete(tableData.filter(row => selectedIds.includes(row.id || 0)))">归档所选 {{ selectedIds.length ? `(${selectedIds.length})` : '' }}</el-button>
      <el-button v-if="canFunctionCreate" type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>
        添加
      </el-button>
    </template>

    <main class="pfd-function-list-main">
      <div class="function-list">
          <div class="table-container">
            <el-table :data="tableData" style="width: 100%;" :height="tableHeight"
              @selection-change="handleSelectionChange" v-loading="loading">
              <el-table-column type="selection" width="55" />
              <template v-for="(col, colIndex) in visibleColumnConfigs" :key="col?.prop || colIndex">
                <el-table-column v-if="col && col.prop" :prop="col.prop" :width="col.width" :fixed="col.fixed"
                  :align="col.prop === 'outsourceCost' ? 'right' : undefined">
                  <template #header>
                    <SortableTableHeader :label="col.label || ''" :sortable="col.sortable !== false"
                      :sort-order="sortConfig.prop === col.prop ? sortConfig.order : null"
                      :draggable="col.prop !== 'function'" :dragging="isColumnDragging(colIndex)"
                      :drag-over="dragOverColumnIndex === colIndex" :fixed="col.prop === 'function'"
                      @sort="(order: 'ascending' | 'descending' | null) => handleColumnSort(col.prop, order)"
                      @dragstart="(event: DragEvent) => handleColumnDragStart(colIndex, event)"
                      @dragover="(event: DragEvent) => handleColumnDragOver(event, colIndex)"
                      @drop="(event: DragEvent) => handleColumnDrop(event, colIndex)" @dragend="handleColumnDragEnd"
                      @dragleave="handleColumnDragLeave" />
                  </template>
                  <template #default="{ row }" v-if="col.prop === 'function'">
                    <el-button link type="primary" @click="handleViewDetail(row)" style="padding: 0;">{{ row.function }}</el-button>
                  </template>
                  <template #default="{ row }" v-else-if="col.prop === 'personMonths'">{{ row.personMonths ?? '-' }}</template>
                  <template #default="{ row }" v-else-if="col.prop === 'outsourceCost'">
                    <span style="text-align: right; display: block;">{{ formatOutsourceCost(row.outsourceCost) }}</span>
                  </template>
                  <template #default="{ row }" v-else-if="col.prop === 'updatedAt'">{{ formatDateTime(row.updatedAt) }}</template>
                  <template #default="{ row }" v-else-if="col.prop === 'adoptedEvaluationId'">
                    {{ row.adoptedEvaluationId && row.adoptedEvaluationId > 0 ? row.adoptedEvaluationId : '-' }}
                  </template>
                  <template #default="{ row }" v-else-if="col.prop === 'attributes'">
                    <span v-if="row.attributes && Object.keys(row.attributes).length > 0" class="pfd-attribute-count">
                      {{ Object.keys(row.attributes).length }} 个属性
                    </span>
                    <span v-else class="pfd-attribute-empty">-</span>
                  </template>
                  <template #default="{ row }" v-else-if="isBusinessDictionaryColumn(col.prop)">
                    {{ formatBusinessDictionaryValue(col.prop, row[col.prop]) }}
                  </template>
                </el-table-column>
              </template>
              <el-table-column label="操作" width="80" fixed="right" align="center">
                <template #default="{ row }">
                  <el-button v-if="canFunctionView" link type="primary" @click="handleViewDetail(row)" :icon="Document" title="详情" />
                  <el-button v-if="canFunctionUpdate" link type="primary" @click="handleEdit(row)" :icon="Edit" title="编辑" />
                  <el-button v-if="canFunctionDelete" link type="danger" @click="handleDelete([row])" title="归档">归档</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
          <div class="pagination-container">
            <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize"
              :total="pagination.total" :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
              @size-change="loadData" @current-change="loadData" />
          </div>
      </div>
    </main>
  </PnwPageLayout>

  <PfdEditorDrawerHost v-model="drawerVisible" :size="drawerSize" :dirty="drawerDirty" :busy="drawerBusy"
    :mode="drawerIsNew ? 'create' : drawerEditMode ? 'edit' : 'view'" editor-id="function-detail"
    page-id="function-list" :resource-key="currentFunction?.id" :guard-close="handleDrawerCloseGuard">
    <FunctionDetailView :function="currentFunction" :edit-mode="drawerEditMode" :is-new="drawerIsNew" :busy="drawerBusy"
      :can-update="canFunctionUpdate" :dictionary-options="businessDictionaryOptions" @save="handleDetailSave" @close="handleDetailClose"
      @evaluation-adopted="handleEvaluationAdopted" @update:dirty="handleDetailDirtyChange" @update:edit-mode="drawerEditMode = $event" />
  </PfdEditorDrawerHost>
</template>

<script setup lang="ts">
import { Document, Edit, Plus } from '@element-plus/icons-vue';
import { PnwPageLayout } from 'phoenix-wing';
import RefreshButton from '../components/PfdRefreshButton.vue';
import PfdEditorDrawerHost from '../components/PfdEditorDrawerHost.vue';
import FunctionDetailView from '../components/PfdFunctionDetailEditor.vue';
import PfdFunctionListPrimary from '../components/PfdFunctionListPrimary.vue';
import SortableTableHeader from '../components/PfdSortableTableHeader.vue';
import { usePfdPagePrimaryContribution } from '../shell/PfdPrimaryContributions';
import { useFunctionList } from './PfdFunctionListController';

const {
  primarySections, loading, searchKeyword, selectedIds, drawerVisible, drawerEditMode, drawerIsNew, drawerDirty,
  drawerBusy, currentFunction, drawerSize, filters, pagination, dragOverColumnIndex, canFunctionView,
  canFunctionCreate, canFunctionUpdate, canFunctionDelete, tableHeight, sortConfig, visibleColumnConfigs, tableData,
  clientGroupOptions, competitorOptions, yearOptions, tagOptions, phaseOptions, developGroupOptions,
  hasActiveFilters, functionStore, loadData, handleRefresh, handleAdd, handleEdit, handleViewDetail,
  handleSelectionChange, handleDelete, handleColumnSort, handleColumnDragStart, handleColumnDragOver, handleColumnDrop,
  handleColumnDragEnd, handleColumnDragLeave, isColumnDragging, handleFilterChange, handleOutsourceFilterChange,
  handleEvaluatedFilterChange, handleRequirementFilterChange, handleDrawerCloseGuard, handleDetailSave,
  handleDetailClose, handleEvaluationAdopted, handleDetailDirtyChange, formatOutsourceCost, formatDateTime, refresh,
  businessDictionaryOptions, isBusinessDictionaryColumn, formatBusinessDictionaryValue,
} = useFunctionList();

usePfdPagePrimaryContribution('/function-develop/catalog', {
  component: PfdFunctionListPrimary,
  props: {
    model: {
      primarySections, filters, searchKeyword, selectedIds, functionStore, tableData, yearOptions, tagOptions,
      phaseOptions, developGroupOptions, hasActiveFilters, handleFilterChange, handleOutsourceFilterChange,
      handleEvaluatedFilterChange, handleRequirementFilterChange,
    },
  },
});

defineExpose({ loadData, refresh });
</script>

<style scoped>
@import './FunctionList.css';
</style>
