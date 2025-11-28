<template>
  <PhoenixPage title="功能列表" :attributes-expanded="attributesExpanded" :attributes-width="320" config-key="function-list"
    @update:attributes-expanded="attributesExpanded = $event">
    <template #titleCenter>
      <div class="header-search-toolbar">
        <el-input v-model="searchKeyword" placeholder="搜索功能名称" style="width: 300px; margin-right: 10px;" clearable
          @input="loadData" />
        <el-select v-model="filters.clientGroup" placeholder="自定义分组" clearable style="width: 150px; margin-right: 10px;"
          @change="loadData">
          <el-option v-for="item in clientGroupOptions" :key="item" :label="item" :value="item" />
        </el-select>
        <el-select v-model="filters.competitor" placeholder="对标软件" clearable style="width: 150px; margin-right: 10px;"
          @change="loadData">
          <el-option v-for="item in competitorOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </div>
    </template>

    <template #titleActions>
      <RefreshButton @click="handleRefresh" :loading="loading" permission="function.view" />
      <!-- 添加功能按钮（需要 function.create 权限） -->
      <el-button v-if="hasPermission('function.create')" type="primary" @click="handleAdd">
        <el-icon>
          <Plus />
        </el-icon>
        添加
      </el-button>
    </template>

    <template #main>
      <div class="function-list">

        <!-- 表格容器 -->
        <div class="table-container">
          <el-table :data="tableData" style="width: 100%;" :height="tableHeight"
            @selection-change="handleSelectionChange" v-loading="loading">
            <el-table-column type="selection" width="55" />
            <template v-for="(col, colIndex) in visibleColumnConfigs" :key="col?.prop || colIndex">
              <el-table-column v-if="col && col.prop" :prop="col?.prop" :width="col?.width" :fixed="col?.fixed"
                :align="col?.prop === 'outsourceCost' ? 'right' : undefined">
                <template #header v-if="col && col.prop">
                  <SortableTableHeader :label="col?.label || ''" :sortable="col?.sortable !== false"
                    :sort-order="(col?.prop && sortConfig.prop === col.prop) ? sortConfig.order : null"
                    :draggable="col?.prop !== 'function'" :dragging="isColumnDragging(colIndex)"
                    :drag-over="dragOverColumnIndex === colIndex" :fixed="col?.prop === 'function'"
                    @sort="(order: 'ascending' | 'descending' | null) => col?.prop && handleColumnSort(col.prop, order)"
                    @dragstart="(e: DragEvent) => col?.prop && handleColumnDragStart(colIndex, e)"
                    @dragover="(e: DragEvent) => col?.prop && handleColumnDragOver(e, colIndex)"
                    @drop="(e: DragEvent) => col?.prop && handleColumnDrop(e, colIndex)" @dragend="handleColumnDragEnd"
                    @dragleave="handleColumnDragLeave" />
                </template>
                <template #default="{ row }" v-if="col && col.prop === 'function'">
                  <el-button link type="primary" @click="handleViewDetail(row)" style="padding: 0;">
                    {{ row.function }}
                  </el-button>
                </template>
                <template #default="{ row }" v-else-if="col && col.prop === 'personMonths'">
                  {{ row.personMonths ?? '-' }}
                </template>
                <template #default="{ row }" v-else-if="col && col.prop === 'outsourceCost'">
                  <span style="text-align: right; display: block;">{{ formatOutsourceCost(row.outsourceCost) }}</span>
                </template>
                <template #default="{ row }" v-else-if="col && col.prop === 'updatedAt'">
                  {{ formatDateTime(row.updatedAt) }}
                </template>
                <template #default="{ row }" v-else-if="col && col.prop === 'adoptedEvaluationId'">
                  {{ row.adoptedEvaluationId && row.adoptedEvaluationId > 0 ? row.adoptedEvaluationId : '-' }}
                </template>
                <template #default="{ row }" v-else-if="col && col.prop === 'attributes'">
                  <span v-if="row.attributes && Object.keys(row.attributes).length > 0"
                    style="font-size: 12px; color: #606266;">
                    {{ Object.keys(row.attributes).length }} 个属性
                  </span>
                  <span v-else style="color: #c0c4cc;">-</span>
                </template>
              </el-table-column>
            </template>
            <el-table-column label="操作" width="80" fixed="right" align="center">
              <template #default="{ row }">
                <!-- 查看详情（需要 function.view 权限；viewer 也有该权限） -->
                <el-button v-if="canFunctionView" link type="primary" @click="handleViewDetail(row)"
                  :icon="Document" title="详情" />
                <!-- 编辑按钮（需要 function.update 权限） -->
                <el-button v-if="canFunctionUpdate" link type="primary" @click="handleEdit(row)"
                  :icon="Edit" title="编辑" />
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 分页栏 -->
        <div class="pagination-container">
          <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize"
            :total="pagination.total" :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadData" @current-change="loadData" />
        </div>
      </div>
    </template>

    <template #attributes="{ toggleSection, isSectionExpanded }">
      <div class="attributes-panel">

        <!-- 筛选条件 -->
        <div class="attributes-section collapsible-section">
          <div class="section-header" @click="toggleSection('filters')">
            <h3>筛选条件</h3>
            <el-icon class="collapse-icon" :class="{ 'expanded': isSectionExpanded('filters', true) }">
              <ArrowDown />
            </el-icon>
          </div>
          <div class="section-content" v-show="isSectionExpanded('filters', true)">

            <!-- 有外包筛选 -->
            <div class="filter-control-group filter-control-group-inline">
              <div class="filter-control-label">外包：</div>
              <el-checkbox-group v-model="filters.hasOutsource" @change="handleOutsourceFilterChange">
                <el-checkbox :value="true">有费用</el-checkbox>
                <el-checkbox :value="false">无费用</el-checkbox>
              </el-checkbox-group>
            </div>

            <!-- 评估筛选 -->
            <div class="filter-control-group filter-control-group-inline">
              <div class="filter-control-label">评估：</div>
              <el-checkbox-group v-model="filters.hasEvaluated" @change="handleEvaluatedFilterChange">
                <el-checkbox :value="true">已评估</el-checkbox>
                <el-checkbox :value="false">未评估</el-checkbox>
              </el-checkbox-group>
            </div>

            <!-- 需求筛选 -->
            <div class="filter-control-group filter-control-group-inline">
              <div class="filter-control-label">需求：</div>
              <el-checkbox-group v-model="filters.hasRequirement" @change="handleRequirementFilterChange">
                <el-checkbox :value="true">有需求</el-checkbox>
                <el-checkbox :value="false">无需求</el-checkbox>
              </el-checkbox-group>
            </div>

            <!-- 年份筛选 -->
            <div class="filter-control-group filter-control-group-inline">
              <div class="filter-control-label">年份：</div>
              <el-select v-model="filters.targetYears" multiple placeholder="选择年份" clearable
                @change="handleFilterChange" class="filter-select">
                <el-option v-for="year in yearOptions" :key="year" :label="year" :value="year" />
              </el-select>
            </div>

            <!-- 类型筛选 -->
            <div class="filter-control-group filter-control-group-inline">
              <div class="filter-control-label">类型：</div>
              <el-select v-model="filters.tags" multiple placeholder="选择类型" clearable @change="handleFilterChange"
                class="filter-select">
                <el-option v-for="tag in tagOptions" :key="tag" :label="tag" :value="tag" />
              </el-select>
            </div>

            <!-- 阶段筛选 -->
            <div class="filter-control-group filter-control-group-inline">
              <div class="filter-control-label">阶段：</div>
              <el-select v-model="filters.phases" multiple placeholder="选择阶段" clearable @change="handleFilterChange"
                class="filter-select">
                <el-option v-for="phase in phaseOptions" :key="phase" :label="phase" :value="phase" />
              </el-select>
            </div>

            <!-- 开发分组筛选 -->
            <div class="filter-control-group filter-control-group-inline">
              <div class="filter-control-label">开发分组：</div>
              <el-select v-model="filters.developGroups" multiple placeholder="选择开发分组" clearable
                @change="handleFilterChange" class="filter-select">
                <el-option v-for="group in developGroupOptions" :key="group" :label="group" :value="group" />
              </el-select>
            </div>

            <!-- 当前激活的筛选条件显示 -->
            <el-divider style="margin: 15px 0;" />
            <div class="filter-info">
              <div class="filter-item" v-if="searchKeyword">
                <span class="filter-label">搜索关键词：</span>
                <el-tag size="small" closable @close="searchKeyword = ''">{{ searchKeyword }}</el-tag>
              </div>
              <div class="filter-item" v-if="filters.clientGroup">
                <span class="filter-label">自定义分组：</span>
                <el-tag size="small" closable @close="filters.clientGroup = ''">{{ filters.clientGroup }}</el-tag>
              </div>
              <div class="filter-item" v-if="filters.competitor">
                <span class="filter-label">对标软件：</span>
                <el-tag size="small" closable @close="filters.competitor = ''">{{ filters.competitor }}</el-tag>
              </div>
              <div class="filter-item" v-if="filters.hasOutsource.length > 0">
                <span class="filter-label">外包：</span>
                <el-tag v-for="(val, idx) in filters.hasOutsource" :key="idx" size="small" closable
                  @close="filters.hasOutsource = filters.hasOutsource.filter((v: boolean) => v !== val)"
                  style="margin-right: 5px;">
                  {{ val ? '有费用' : '无费用' }}
                </el-tag>
              </div>
              <div class="filter-item" v-if="filters.hasEvaluated.length > 0">
                <span class="filter-label">评估：</span>
                <el-tag v-for="(val, idx) in filters.hasEvaluated" :key="idx" size="small" closable
                  @close="filters.hasEvaluated = filters.hasEvaluated.filter((v: boolean) => v !== val)"
                  style="margin-right: 5px;">
                  {{ val ? '已评估' : '未评估' }}
                </el-tag>
              </div>
              <div class="filter-item" v-if="filters.hasRequirement.length > 0">
                <span class="filter-label">需求：</span>
                <el-tag v-for="(val, idx) in filters.hasRequirement" :key="idx" size="small" closable
                  @close="filters.hasRequirement = filters.hasRequirement.filter((v: boolean) => v !== val)"
                  style="margin-right: 5px;">
                  {{ val ? '有需求' : '无需求' }}
                </el-tag>
              </div>
              <div class="filter-item" v-if="filters.targetYears.length > 0">
                <span class="filter-label">年份：</span>
                <el-tag v-for="year in filters.targetYears" :key="year" size="small" closable
                  @close="filters.targetYears = filters.targetYears.filter((y: number) => y !== year)"
                  style="margin-right: 5px;">
                  {{ year }}
                </el-tag>
              </div>
              <div class="filter-item" v-if="filters.tags.length > 0">
                <span class="filter-label">类型：</span>
                <el-tag v-for="tag in filters.tags" :key="tag" size="small" closable
                  @close="filters.tags = filters.tags.filter((t: string) => t !== tag)" style="margin-right: 5px;">
                  {{ tag }}
                </el-tag>
              </div>
              <div class="filter-item" v-if="filters.phases.length > 0">
                <span class="filter-label">阶段：</span>
                <el-tag v-for="phase in filters.phases" :key="phase" size="small" closable
                  @close="filters.phases = filters.phases.filter((p: string) => p !== phase)"
                  style="margin-right: 5px;">
                  {{ phase }}
                </el-tag>
              </div>
              <div class="filter-item" v-if="filters.developGroups.length > 0">
                <span class="filter-label">开发分组：</span>
                <el-tag v-for="group in filters.developGroups" :key="group" size="small" closable
                  @close="filters.developGroups = filters.developGroups.filter((g: string) => g !== group)"
                  style="margin-right: 5px;">
                  {{ group }}
                </el-tag>
              </div>
              <div v-if="!hasActiveFilters" class="no-filter">
                <span style="color: #909399; font-size: 12px;">暂无筛选条件</span>
              </div>
            </div>
          </div>
        </div>

        <el-divider />

        <!-- 数据统计 -->
        <div class="attributes-section collapsible-section">
          <div class="section-header" @click="toggleSection('stats')">
            <h3>数据统计</h3>
            <el-icon class="collapse-icon" :class="{ 'expanded': isSectionExpanded('stats', true) }">
              <ArrowDown />
            </el-icon>
          </div>
          <div class="section-content" v-show="isSectionExpanded('stats', true)">
            <div class="stat-item">
              <span class="stat-label">总记录数：</span>
              <span class="stat-value">{{ functionStore.functionList.length }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">当前显示：</span>
              <span class="stat-value">{{ tableData.length }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">已选中：</span>
              <span class="stat-value">{{ selectedIds.length }}</span>
            </div>
          </div>
        </div>

        <el-divider />

        <!-- 列显示配置提示 -->
        <div class="attributes-section">
          <div class="section-header">
            <h3>列显示配置</h3>
          </div>
          <div class="section-content">
            <el-alert type="info" :closable="false" show-icon>
              <template #default>
                <div style="line-height: 1.6;">
                  <p>列显示和排序配置可在"配置管理"页面进行设置。</p>
                  <p style="margin-top: 8px; font-size: 12px; color: #909399;">
                    • 可在列标题拖拽调整列顺序<br />
                    • 点击列标题可进行排序
                  </p>
                </div>
              </template>
            </el-alert>
          </div>
        </div>
      </div>
    </template>
  </PhoenixPage>

  <!-- 功能详情抽屉 -->
  <el-drawer v-model="drawerVisible" :size="drawerSize" :with-header="false" :close-on-click-modal="true"
    :close-on-press-escape="true" direction="rtl" :before-close="handleDrawerBeforeClose">
    <FunctionDetailView :function="currentFunction" :edit-mode="drawerEditMode" :is-new="drawerIsNew"
      @save="handleDetailSave" @cancel="handleDetailCancel" @close="handleDetailClose"
      @update:edit-mode="drawerEditMode = $event" />
  </el-drawer>

  <!-- 添加/编辑对话框（保留兼容性） -->
  <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px" @opened="handleDialogOpened">
    <el-form :model="formData" label-width="100px">
      <el-form-item label="功能名称">
        <el-input v-model="formData.function" />
      </el-form-item>
      <el-form-item label="对标软件">
        <el-select v-model="formData.competitor" filterable allow-create placeholder="请选择或输入">
          <el-option v-for="item in configOptions.competitors" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="多个竞争方">
        <el-input v-model="formData.competitorMore" placeholder="多个竞争方，用逗号分隔" />
      </el-form-item>
      <el-form-item label="目标年份">
        <el-input-number v-model="formData.targetYear" :min="2000" :max="2100" />
      </el-form-item>
      <el-form-item label="人月数">
        <el-input-number v-model="formData.personMonths" :min="0" :precision="1" placeholder="人月数"
          style="width: 100%;" />
      </el-form-item>
      <el-form-item label="外包费用（万元）">
        <el-input-number v-model="formDataOutsourceCostWan" :min="0" :precision="1" placeholder="外包费用（万元）"
          style="width: 100%;" />
      </el-form-item>
      <el-form-item label="自定义分组">
        <el-select v-model="formData.clientGroup" filterable allow-create placeholder="请选择或输入">
          <el-option v-for="item in configOptions.clientGroups" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="标签">
        <el-select v-model="formData.tag" filterable allow-create clearable placeholder="请选择或输入">
          <el-option v-for="item in configOptions.tags" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="开发分组">
        <el-select v-model="formData.developGroup" filterable allow-create placeholder="请选择或输入">
          <el-option v-for="item in configOptions.developGroups" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="阶段">
        <el-select v-model="formData.phase" filterable allow-create placeholder="请选择或输入">
          <el-option v-for="item in configOptions.phases" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="父功能ID">
        <el-input-number v-model="formData.fatherFunctionId" :min="0" placeholder="父功能ID" />
      </el-form-item>
      <el-form-item label="父功能名称">
        <el-input v-model="formData.fatherFunction" placeholder="父功能名称" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { Document, Edit, Plus, ArrowDown } from '@element-plus/icons-vue';
import PhoenixPage from '../components/PhoenixPage.vue';
import RefreshButton from '../components/RefreshButton.vue';
import FunctionDetailView from './FunctionDetailView.vue';
import SortableTableHeader from '../components/SortableTableHeader.vue';
import { useFunctionList } from './FunctionList';

// 使用提取的业务逻辑
const {
  attributesExpanded,
  loading,
  searchKeyword,
  selectedIds,
  dialogVisible,
  dialogTitle,
  drawerVisible,
  drawerEditMode,
  drawerIsNew,
  currentFunction,
  drawerSize,
  filters,
  pagination,
  formData,
  dragOverColumnIndex,
  canFunctionView,
  canFunctionUpdate,
  tableHeight,
  sortConfig,
  visibleColumnConfigs,
  tableData,
  configOptions,
  formDataOutsourceCostWan,
  clientGroupOptions,
  competitorOptions,
  yearOptions,
  tagOptions,
  phaseOptions,
  developGroupOptions,
  hasActiveFilters,
  functionStore,
  loadData,
  handleRefresh,
  handleAdd,
  handleEdit,
  handleViewDetail,
  handleSelectionChange,
  handleColumnSort,
  handleColumnDragStart,
  handleColumnDragOver,
  handleColumnDrop,
  handleColumnDragEnd,
  handleColumnDragLeave,
  isColumnDragging,
  handleFilterChange,
  handleOutsourceFilterChange,
  handleEvaluatedFilterChange,
  handleRequirementFilterChange,
  handleDrawerBeforeClose,
  handleDetailSave,
  handleDetailCancel,
  handleDetailClose,
  handleDialogOpened,
  handleSubmit,
  formatOutsourceCost,
  formatDateTime,
  hasPermission,
  refresh,
} = useFunctionList();

// 暴露方法供父组件调用
defineExpose({
  loadData,
  refresh,
});
</script>
<style scoped>
@import './FunctionList.css';
</style>
