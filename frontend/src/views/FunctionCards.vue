<template>
  <PhoenixPage title="功能卡片" :attributes-expanded="attributesExpanded" :attributes-width="320" config-key="function-list"
    @update:attributes-expanded="attributesExpanded = $event">
    <template #titleCenter>
      <div class="header-search-toolbar">
        <el-input v-model="searchKeyword" placeholder="搜索功能名称" style="width: 300px; margin-right: 10px;" clearable
          @input="loadDataMethod" />
        <el-select v-model="filters.clientGroup" placeholder="自定义分组" clearable style="width: 150px; margin-right: 10px;"
          @change="loadDataMethod">
          <el-option v-for="item in clientGroupOptions" :key="item" :label="item" :value="item" />
        </el-select>
        <el-select v-model="filters.competitor" placeholder="对标软件" clearable style="width: 150px; margin-right: 10px;"
          @change="loadDataMethod">
          <el-option v-for="item in competitorOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </div>
    </template>

    <template #titleActions>
      <RefreshButton @click="handleRefresh" :loading="loading" permission="function.view" />
      <el-button v-if="hasPermission('excel.export')" type="default" size="small" @click="handleExportMD" title="导出为Markdown文档">
        <el-icon>
          <Download />
        </el-icon>
        导出MD
      </el-button>
      <el-button v-if="hasPermission('function.create')" type="primary" @click="handleAdd">
        <el-icon>
          <Plus />
        </el-icon>
        添加
      </el-button>
    </template>

    <template #main>
      <div class="function-cards-container" v-loading="loading">
        <!-- 分页栏 -->
        <div class="pagination-container">
          <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize"
            :total="pagination.total" :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadDataMethod" @current-change="loadDataMethod" />
        </div>
        <!-- 卡片列表（可滚动） -->
        <div class="cards-scroll-container">
          <div v-for="row in tableData" :key="row.id" class="function-card-item">
            <el-card class="info-card" shadow="hover" @dblclick="canFunctionView && handleViewDetail(row)">
              <template #header>
                <div class="card-header-top">
                  <div class="card-header-left">
                    <span class="card-id">ID: {{ row?.id }}</span>
                    <el-button v-if="canFunctionView" link type="primary" @click="handleViewDetail(row)" class="card-function-name">
                      {{ row?.function }}
                    </el-button>
                    <span v-else class="card-function-name">{{ row?.function }}</span>
                    <span v-if="getTagIcon(row.tag)" class="tag-icon">{{ getTagIcon(row.tag) }}</span>
                    <el-tag v-if="row.tag" size="small" type="info" style="margin-left: 8px;">{{ row.tag }}</el-tag>
                  </div>
                  <div class="card-meta">
                    <el-tag size="small" type="primary">{{ row?.targetYear }}年</el-tag>
                    <el-tag v-if="row?.developGroup" size="small" type="success" style="margin-left: 6px;">{{
                      row.developGroup }}</el-tag>
                    <el-tag v-if="row?.personMonths" size="small" type="warning" style="margin-left: 6px;">{{
                      row.personMonths }}月</el-tag>
                    <el-tag v-if="row.outsourceCost && row.outsourceCost > 0" size="small" type="danger"
                      style="margin-left: 6px;">{{ formatOutsourceCost(row.outsourceCost) }}</el-tag>
                    <el-tag v-if="row.adoptedEvaluator" size="small" type="info" style="margin-left: 6px;">评估人: {{
                      row.adoptedEvaluator }}</el-tag>
                    <el-tag v-else-if="row.adoptedEvaluationId && row.adoptedEvaluationId > 0" size="small"
                      style="margin-left: 6px;">评估ID: {{ row.adoptedEvaluationId }}</el-tag>
                  </div>
                </div>
              </template>

              <div class="card-body">
                <!-- 基本信息标签 -->
                <div class="card-section" v-if="row?.competitor || row?.clientGroup || row?.phase">
                  <div class="info-tags">
                    <el-tag v-if="row.competitor" size="small" type="info" class="info-tag">对标：{{ row.competitor
                      }}</el-tag>
                    <el-tag v-if="row.clientGroup" size="small" type="success" class="info-tag">分组：{{ row.clientGroup
                      }}</el-tag>
                    <el-tag v-if="row.phase" size="small" type="warning" class="info-tag">阶段：{{ row.phase }}</el-tag>
                  </div>
                </div>

                <!-- 备注 -->
                <div class="card-section" v-if="row?.remark">
                  <div class="section-title">备注</div>
                  <div class="section-content remark-content">{{ row.remark }}</div>
                </div>

                <!-- 需求详情 -->
                <div class="card-section" v-if="row?.requirementDetail && row?.id">
                  <div class="section-title">
                    需求详情
                    <span class="section-hint">（Markdown 格式）</span>
                    <div class="card-header-actions" style="margin-left: auto;">
                      <el-radio-group :model-value="requirementDetailViewModes[row.id] || 'preview'"
                        @update:model-value="row.id && (requirementDetailViewModes[row.id] = $event)" size="small">
                        <el-radio-button label="source">源码</el-radio-button>
                        <el-radio-button label="preview">预览</el-radio-button>
                      </el-radio-group>
                    </div>
                  </div>
                  <div class="requirement-detail-content">
                    <!-- 源码模式 -->
                    <el-input v-if="row.id && (requirementDetailViewModes[row.id] || 'preview') === 'source'"
                      :model-value="row.requirementDetail" type="textarea" :autosize="{ minRows: 10, maxRows: 30 }"
                      readonly class="requirement-detail-readonly" />
                    <!-- 预览模式 -->
                    <div v-else class="requirement-detail-preview" v-html="markdownToHtml(row.requirementDetail)">
                    </div>
                  </div>
                </div>
              </div>
            </el-card>
          </div>
          <div v-if="tableData.length === 0" class="empty-cards">
            <el-empty description="暂无数据" />
          </div>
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

            <!-- 评估人筛选 -->
            <div class="filter-control-group filter-control-group-inline">
              <div class="filter-control-label">评估人：</div>
              <el-select v-model="filters.evaluators" multiple placeholder="选择评估人" clearable
                @change="handleFilterChange" class="filter-select">
                <el-option v-for="evaluator in evaluatorOptions" :key="evaluator" :label="evaluator"
                  :value="evaluator" />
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
              <div class="filter-item" v-if="filters.evaluators.length > 0">
                <span class="filter-label">评估人：</span>
                <el-tag v-for="evaluator in filters.evaluators" :key="evaluator" size="small" closable
                  @close="filters.evaluators = filters.evaluators.filter((e: string) => e !== evaluator)"
                  style="margin-right: 5px;">
                  {{ evaluator }}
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

        <!-- 排序设置 -->
        <div class="attributes-section collapsible-section">
          <div class="section-header" @click="toggleSection('sort')">
            <h3>排序设置</h3>
            <el-icon class="collapse-icon" :class="{ 'expanded': isSectionExpanded('sort', true) }">
              <ArrowDown />
            </el-icon>
          </div>
          <div class="section-content" v-show="isSectionExpanded('sort', true)">
            <div class="filter-control-group">
              <div class="filter-control-label">排序字段：</div>
              <el-select v-model="sortField" placeholder="选择排序字段" clearable @change="handleSortFieldChange"
                class="filter-select" style="width: 100%;">
                <el-option label="功能名称" value="function" />
                <el-option label="ID" value="id" />
                <el-option label="目标年份" value="targetYear" />
                <el-option label="人月数" value="personMonths" />
                <el-option label="外包费用" value="outsourceCost" />
                <el-option label="自定义分组" value="clientGroup" />
                <el-option label="对标软件" value="competitor" />
                <el-option label="类型" value="tag" />
                <el-option label="开发分组" value="developGroup" />
                <el-option label="阶段" value="phase" />
                <el-option label="更新时间" value="updatedAt" />
                <el-option label="评估ID" value="adoptedEvaluationId" />
              </el-select>
            </div>
            <div class="filter-control-group" style="margin-top: 12px;">
              <div class="filter-control-label">排序方式：</div>
              <el-radio-group v-model="sortOrder" @change="handleSortOrderChange" style="width: 100%;">
                <el-radio-button value="ascending">升序</el-radio-button>
                <el-radio-button value="descending">降序</el-radio-button>
                <el-radio-button :value="null">无排序</el-radio-button>
              </el-radio-group>
            </div>
            <div v-if="sortConfig.prop && sortConfig.order" class="sort-info"
              style="margin-top: 12px; padding: 8px; background-color: #f5f7fa; border-radius: 4px;">
              <span style="font-size: 12px; color: #606266;">
                当前排序：{{ getSortFieldLabel(sortConfig.prop) }}
                {{ sortConfig.order === 'ascending' ? '升序' : '降序' }}
              </span>
            </div>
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
  <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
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
import { Download, Plus, ArrowDown } from '@element-plus/icons-vue';
import PhoenixPage from '../components/PhoenixPage.vue';
import RefreshButton from '../components/RefreshButton.vue';
import FunctionDetailView from './FunctionDetailView.vue';
import { useFunctionCards } from './FunctionCards';

// 使用提取的业务逻辑
const {
  attributesExpanded,
  requirementDetailViewModes,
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
  sortField,
  sortOrder,
  filters,
  pagination,
  formData,
  canFunctionView,
  sortConfig,
  configOptions,
  formDataOutsourceCostWan,
  tableData,
  clientGroupOptions,
  competitorOptions,
  yearOptions,
  tagOptions,
  phaseOptions,
  developGroupOptions,
  evaluatorOptions,
  hasActiveFilters,
  functionStore,
  getTagIcon,
  getSortFieldLabel,
  handleSortFieldChange,
  handleSortOrderChange,
  loadData: loadDataMethod,
  handleRefresh,
  handleExportMD,
  handleViewDetail,
  handleDrawerBeforeClose,
  handleDetailSave,
  handleDetailCancel,
  handleDetailClose,
  handleAdd,
  handleSubmit,
  handleFilterChange,
  handleOutsourceFilterChange,
  handleEvaluatedFilterChange,
  handleRequirementFilterChange,
  formatOutsourceCost,
  markdownToHtml,
  hasPermission,
  refresh: refreshMethod,
} = useFunctionCards();

// 暴露方法供父组件调用
defineExpose({
  loadData: loadDataMethod,
  refresh: refreshMethod,
});
</script>
<style scoped>
@import './FunctionCards.css';
</style>
