<template>
  <PhoenixPage title="功能卡片" :attributes-expanded="attributesExpanded" :attributes-width="320" config-key="function-list"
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
      <el-button v-if="hasPermission('function.view')" type="default" size="small" @click="handleRefresh" title="刷新">
        <el-icon>
          <Refresh />
        </el-icon>
        刷新
      </el-button>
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
            @size-change="loadData" @current-change="loadData" />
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
import { ref, onMounted, computed, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import { message } from '../utils/message';
import { adjustHeadingLevels, markdownToHtml } from '../utils/markdown';
import { Plus, Refresh, ArrowDown, Download } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useAuthStore } from '../stores/authStore';
import { useOutputStore } from '../stores/outputStore';
import PhoenixPage from '../components/PhoenixPage.vue';
import FunctionDetailView from './FunctionDetailView.vue';
import { dataApi } from '../api/data';
import type { FunctionItem } from '../api/data';
import { hasPermission } from '../utils/permission';

const attributesExpanded = ref(true);

// 每个卡片的需求详情查看模式（源码/预览）
const requirementDetailViewModes = ref<Record<number, 'source' | 'preview'>>({});

const functionStore = useFunctionStore();
const configStore = useConfigStore();
const tabStore = useTabStore();
const authStore = useAuthStore();
const loading = ref(false);

// 权限检查 computed（避免在循环中重复调用函数）
const canFunctionView = computed(() => hasPermission('function.view'));
const searchKeyword = ref('');
const selectedIds = ref<number[]>([]);
const dialogVisible = ref(false);
const dialogTitle = ref('添加功能');

// 抽屉相关状态
const drawerVisible = ref(false);
const drawerEditMode = ref(false);
const drawerIsNew = ref(false);
const currentFunction = ref<FunctionItem | null>(null);
const drawerSize = computed(() => {
  return window.innerWidth * 0.85 + 'px';
});


// 排序状态（从 tabStore 恢复）
const sortConfig = computed(() => tabStore.functionListSort);

// 排序字段和排序方式（用于UI控制）
const sortField = ref<string | null>(null);
const sortOrder = ref<'ascending' | 'descending' | null>(null);

// 初始化排序UI状态
watch(() => sortConfig.value, (newVal) => {
  if (newVal && newVal.prop && newVal.order) {
    sortField.value = newVal.prop;
    sortOrder.value = newVal.order;
  } else {
    sortField.value = null;
    sortOrder.value = null;
  }
}, { immediate: true });

// 获取排序字段标签
const getSortFieldLabel = (prop: string): string => {
  const labels: Record<string, string> = {
    function: '功能名称',
    id: 'ID',
    targetYear: '目标年份',
    personMonths: '人月数',
    outsourceCost: '外包费用',
    clientGroup: '自定义分组',
    competitor: '对标软件',
    tag: '类型',
    developGroup: '开发分组',
    phase: '阶段',
    updatedAt: '更新时间',
    adoptedEvaluationId: '评估ID',
  };
  return labels[prop] || prop;
};

// 排序字段变化处理
const handleSortFieldChange = (value: string | null) => {
  if (value) {
    // 如果之前没有排序方式，默认使用升序
    if (!sortOrder.value) {
      sortOrder.value = 'ascending';
    }
    (tabStore as any).setFunctionListSort(value, sortOrder.value);
  } else {
    // 清除排序
    (tabStore as any).setFunctionListSort(null, null);
    sortOrder.value = null;
  }
  pagination.value.page = 1;
};

// 排序方式变化处理
const handleSortOrderChange = (value: 'ascending' | 'descending' | null) => {
  if (sortField.value && value) {
    (tabStore as any).setFunctionListSort(sortField.value, value);
  } else if (value === null) {
    // 清除排序
    (tabStore as any).setFunctionListSort(null, null);
    sortField.value = null;
  }
  pagination.value.page = 1;
};


// 从Pinia store获取配置选项（确保响应式）
const configOptions = computed(() => ({
  clientGroups: configStore.config.clientGroups || [],
  competitors: configStore.config.competitors || [],
  tags: configStore.config.tags || [],
  developGroups: configStore.config.developGroups || [],
  phases: configStore.config.phases || [],
}));

// 将 tagIcons 转换为 Map，方便快速查找
const tagIconMap = computed(() => {
  const map = new Map<string, string>();
  if (configStore.config.tagIcons) {
    configStore.config.tagIcons.forEach(item => {
      if (item.tag && item.icon) {
        map.set(item.tag, item.icon);
      }
    });
  }
  return map;
});

// 获取标签图标
const getTagIcon = (tag: string | string[] | undefined): string | undefined => {
  if (!tag) return undefined;

  // 处理多标签情况（数组或逗号分隔的字符串）
  let tags: string[] = [];
  if (Array.isArray(tag)) {
    tags = tag;
  } else if (typeof tag === 'string') {
    tags = tag.split(',').map(t => t.trim()).filter(t => t);
  }

  // 从 Map 中查找第一个匹配的标签图标
  for (const t of tags) {
    const icon = tagIconMap.value.get(t);
    if (icon) {
      return icon;
    }
  }

  return undefined;
};

const filters = ref({
  clientGroup: '',
  competitor: '',
  hasOutsource: [] as boolean[], // 有外包筛选：[true] 有外包, [false] 无外包, [] 全部
  hasEvaluated: [] as boolean[], // 评估筛选：[true] 已评估, [false] 未评估, [] 全部
  hasRequirement: [] as boolean[], // 需求筛选：[true] 有需求, [false] 无需求, [] 全部
  targetYears: [] as number[], // 年份筛选
  tags: [] as string[], // 类型筛选
  phases: [] as string[], // 阶段筛选
  developGroups: [] as string[], // 开发分组筛选
  evaluators: [] as string[], // 评估人筛选（多选，属性面板）
});

const pagination = ref({
  page: 1,
  pageSize: 20,
  total: 0,
});

const formData = ref<Partial<FunctionItem>>({
  function: '',
  competitor: '',
  competitorMore: '',
  targetYear: new Date().getFullYear(),
  clientGroup: '',
  tag: '',
  developGroup: '',
  phase: '',
  fatherFunctionId: undefined,
  fatherFunction: '',
  personMonths: undefined,
  outsourceCost: 0,
});

// 格式化外包费用显示（元转万元，保留1位小数）
const formatOutsourceCost = (cost: number | null | undefined): string => {
  if (cost === null || cost === undefined || cost === 0) {
    return '-';
  }
  const wan = cost / 10000;
  return `${wan.toFixed(1)}万元`;
};

// 外包费用万元输入的计算属性（用于编辑对话框）
const formDataOutsourceCostWan = computed({
  get: () => {
    const cost = formData.value.outsourceCost ?? 0;
    return cost / 10000;
  },
  set: (value: number) => {
    formData.value.outsourceCost = value * 10000;
  }
});

const tableData = computed(() => {
  // 使用未删除的数据列表（默认显示）
  let data = functionStore.activeFunctionList;

  // 搜索
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    data = data.filter((item: FunctionItem) => item.function?.toLowerCase().includes(keyword));
  }

  // 筛选
  if (filters.value.clientGroup) {
    data = data.filter((item: FunctionItem) => item.clientGroup === filters.value.clientGroup);
  }
  if (filters.value.competitor) {
    data = data.filter((item: FunctionItem) => item.competitor === filters.value.competitor);
  }

  // 有外包筛选
  if (filters.value.hasOutsource.length > 0) {
    data = data.filter((item: FunctionItem) => {
      const hasOutsource = (item.outsourceCost ?? 0) > 0;
      return filters.value.hasOutsource.includes(hasOutsource);
    });
  }

  // 评估筛选
  if (filters.value.hasEvaluated.length > 0) {
    data = data.filter((item: FunctionItem) => {
      const hasEvaluated = (item.adoptedEvaluationId ?? 0) > 0;
      return filters.value.hasEvaluated.includes(hasEvaluated);
    });
  }

  // 需求筛选
  if (filters.value.hasRequirement.length > 0) {
    data = data.filter((item: FunctionItem) => {
      // 判断是否有需求：requirementDetail 存在且 trim 后不为空
      // 统一处理 null、undefined、空字符串：都视为无需求
      const requirementDetail = item.requirementDetail;
      let hasRequirement = false;
      if (requirementDetail != null && typeof requirementDetail === 'string') {
        hasRequirement = requirementDetail.trim() !== '';
      }
      return filters.value.hasRequirement.includes(hasRequirement);
    });
  }

  // 年份筛选
  if (filters.value.targetYears.length > 0) {
    data = data.filter((item: FunctionItem) => filters.value.targetYears.includes(item.targetYear));
  }

  // 类型筛选
  if (filters.value.tags.length > 0) {
    data = data.filter((item: FunctionItem) => item.tag && filters.value.tags.includes(item.tag));
  }

  // 阶段筛选
  if (filters.value.phases.length > 0) {
    data = data.filter((item: FunctionItem) => item.phase && filters.value.phases.includes(item.phase));
  }

  // 开发分组筛选
  if (filters.value.developGroups.length > 0) {
    data = data.filter((item: FunctionItem) => item.developGroup && filters.value.developGroups.includes(item.developGroup));
  }

  // 评估人筛选（属性面板多选）
  if (filters.value.evaluators.length > 0) {
    data = data.filter((item: FunctionItem) => item.adoptedEvaluator && filters.value.evaluators.includes(item.adoptedEvaluator));
  }

  // 排序
  if (sortConfig.value.prop && sortConfig.value.order) {
    const prop = sortConfig.value.prop;
    const order = sortConfig.value.order;

    data = [...data].sort((a, b) => {
      let aVal: any = (a as any)[prop];
      let bVal: any = (b as any)[prop];

      // 处理 null/undefined
      if (aVal == null) aVal = '';
      if (bVal == null) bVal = '';

      // 处理数字类型
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return order === 'ascending' ? aVal - bVal : bVal - aVal;
      }

      // 处理字符串类型
      const aStr = String(aVal);
      const bStr = String(bVal);

      if (order === 'ascending') {
        return aStr.localeCompare(bStr, 'zh-CN', { numeric: true });
      } else {
        return bStr.localeCompare(aStr, 'zh-CN', { numeric: true });
      }
    });
  }

  // 分页
  pagination.value.total = data.length;
  const start = (pagination.value.page - 1) * pagination.value.pageSize;
  const end = start + pagination.value.pageSize;
  return data.slice(start, end);
});

// 获取所有筛选后的数据（不受分页限制，用于导出）
const allFilteredData = computed(() => {
  // 使用未删除的数据列表（默认显示）
  let data = functionStore.activeFunctionList;

  // 搜索
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    data = data.filter((item: FunctionItem) => item.function?.toLowerCase().includes(keyword));
  }

  // 筛选
  if (filters.value.clientGroup) {
    data = data.filter((item: FunctionItem) => item.clientGroup === filters.value.clientGroup);
  }
  if (filters.value.competitor) {
    data = data.filter((item: FunctionItem) => item.competitor === filters.value.competitor);
  }

  // 有外包筛选
  if (filters.value.hasOutsource.length > 0) {
    data = data.filter((item: FunctionItem) => {
      const hasOutsource = (item.outsourceCost ?? 0) > 0;
      return filters.value.hasOutsource.includes(hasOutsource);
    });
  }

  // 评估筛选
  if (filters.value.hasEvaluated.length > 0) {
    data = data.filter((item: FunctionItem) => {
      const hasEvaluated = (item.adoptedEvaluationId ?? 0) > 0;
      return filters.value.hasEvaluated.includes(hasEvaluated);
    });
  }

  // 需求筛选
  if (filters.value.hasRequirement.length > 0) {
    data = data.filter((item: FunctionItem) => {
      const requirementDetail = item.requirementDetail;
      let hasRequirement = false;
      if (requirementDetail != null && typeof requirementDetail === 'string') {
        hasRequirement = requirementDetail.trim() !== '';
      }
      return filters.value.hasRequirement.includes(hasRequirement);
    });
  }

  // 年份筛选
  if (filters.value.targetYears.length > 0) {
    data = data.filter((item: FunctionItem) => filters.value.targetYears.includes(item.targetYear));
  }

  // 类型筛选
  if (filters.value.tags.length > 0) {
    data = data.filter((item: FunctionItem) => item.tag && filters.value.tags.includes(item.tag));
  }

  // 阶段筛选
  if (filters.value.phases.length > 0) {
    data = data.filter((item: FunctionItem) => item.phase && filters.value.phases.includes(item.phase));
  }

  // 开发分组筛选
  if (filters.value.developGroups.length > 0) {
    data = data.filter((item: FunctionItem) => item.developGroup && filters.value.developGroups.includes(item.developGroup));
  }

  // 评估人筛选（属性面板多选）
  if (filters.value.evaluators.length > 0) {
    data = data.filter((item: FunctionItem) => item.adoptedEvaluator && filters.value.evaluators.includes(item.adoptedEvaluator));
  }

  // 排序
  if (sortConfig.value.prop && sortConfig.value.order) {
    const prop = sortConfig.value.prop;
    const order = sortConfig.value.order;

    data = [...data].sort((a, b) => {
      let aVal: any = (a as any)[prop];
      let bVal: any = (b as any)[prop];

      // 处理 null/undefined
      if (aVal == null) aVal = '';
      if (bVal == null) bVal = '';

      // 处理数字类型
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return order === 'ascending' ? aVal - bVal : bVal - aVal;
      }

      // 处理字符串类型
      const aStr = String(aVal);
      const bStr = String(bVal);

      if (order === 'ascending') {
        return aStr.localeCompare(bStr, 'zh-CN', { numeric: true });
      } else {
        return bStr.localeCompare(aStr, 'zh-CN', { numeric: true });
      }
    });
  }

  return data;
});


const clientGroupOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.clientGroup).filter((x): x is string => Boolean(x)))];
});

const competitorOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.competitor).filter((x): x is string => Boolean(x)))];
});

// 筛选选项
const yearOptions = computed(() => {
  return [...new Set<number>(functionStore.activeFunctionList.map((item: FunctionItem) => item.targetYear).filter((x): x is number => Boolean(x)))].sort((a: number, b: number) => a - b);
});

const tagOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.tag).filter((x): x is string => Boolean(x)))];
});

const phaseOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.phase).filter((x): x is string => Boolean(x)))];
});

const developGroupOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.developGroup).filter((x): x is string => Boolean(x)))];
});

// 评估人选项（自动从数据中提取）
const evaluatorOptions = computed(() => {
  return [...new Set<string>(functionStore.activeFunctionList.map((item: FunctionItem) => item.adoptedEvaluator).filter((x): x is string => Boolean(x)))].sort();
});

// 判断是否有激活的筛选条件
const hasActiveFilters = computed(() => {
  return !!(
    searchKeyword.value ||
    filters.value.clientGroup ||
    filters.value.competitor ||
    filters.value.hasOutsource.length > 0 ||
    filters.value.hasEvaluated.length > 0 ||
    filters.value.hasRequirement.length > 0 ||
    filters.value.targetYears.length > 0 ||
    filters.value.tags.length > 0 ||
    filters.value.phases.length > 0 ||
    filters.value.developGroups.length > 0 ||
    filters.value.evaluators.length > 0
  );
});

// 筛选条件变化时重置分页
const handleFilterChange = () => {
  pagination.value.page = 1;
};

// 外包筛选变化处理（互斥）
const handleOutsourceFilterChange = (values: boolean[]) => {
  // 如果选中了一个选项，清空另一个选项
  if (values.length > 1) {
    // 保留最后选中的选项
    const lastValue = values[values.length - 1];
    if (lastValue !== undefined) {
      filters.value.hasOutsource = [lastValue];
    }
  }
  handleFilterChange();
};

// 评估筛选变化处理（互斥）
const handleEvaluatedFilterChange = (values: boolean[]) => {
  // 如果选中了一个选项，清空另一个选项
  if (values.length > 1) {
    // 保留最后选中的选项
    const lastValue = values[values.length - 1];
    if (lastValue !== undefined) {
      filters.value.hasEvaluated = [lastValue];
    }
  }
  handleFilterChange();
};

// 需求筛选变化处理（互斥）
const handleRequirementFilterChange = (values: boolean[]) => {
  // 如果选中了一个选项，清空另一个选项
  if (values.length > 1) {
    // 保留最后选中的选项
    const lastValue = values[values.length - 1];
    if (lastValue !== undefined) {
      filters.value.hasRequirement = [lastValue];
    }
  }
  handleFilterChange();
};

// 加载数据（从后端）
const loadData = async () => {
  loading.value = true;
  try {
    await (functionStore as any).loadFromBackend();
  } catch (error) {
    console.error('加载数据失败', error);
  } finally {
    loading.value = false;
  }
};

// 刷新视图（重新渲染）
const refresh = async () => {
  // 重新从后端加载数据
  await loadData();
};

// 处理刷新按钮点击
const handleRefresh = () => {
  refresh();
  message.success('已刷新');
};

// 导出为Markdown文档
const handleExportMD = () => {
  const data = allFilteredData.value;

  if (data.length === 0) {
    message.warning('没有可导出的数据');
    return;
  }

  // 生成Markdown内容
  let mdContent = '# 需求文档\n\n';

  data.forEach((item, index) => {
    // 二级标题：序号. 功能名称（序号使用功能ID）
    const functionName = item.function || `功能${item.id}`;
    mdContent += `## ${item.id}. ${functionName}\n\n`;

    // 基本信息 - 使用4列表格格式（标题 | 值 | 标题 | 值）
    mdContent += '### 基本信息\n\n';

    // 收集所有基本信息字段，按4列组织（标题 | 值 | 标题 | 值）
    const infoData: Array<Array<string>> = [];

    // 第一行：ID | 值 | 目标年份 | 值
    const row1: string[] = [];
    row1.push('ID');
    row1.push(item.id ? String(item.id) : '-');
    row1.push('目标年份');
    row1.push(item.targetYear ? `${item.targetYear}年` : '-');
    infoData.push(row1);

    // 第二行：开发分组 | 值 | 类型 | 值
    const row2: string[] = [];
    row2.push('开发分组');
    row2.push(item.developGroup || '-');
    row2.push('类型');
    row2.push(item.tag || '-');
    infoData.push(row2);

    // 第三行：对标软件 | 值 | 自定义分组 | 值
    const row3: string[] = [];
    row3.push('对标软件');
    row3.push(item.competitor || '-');
    row3.push('自定义分组');
    row3.push(item.clientGroup || '-');
    infoData.push(row3);

    // 第四行：阶段 | 值 | 评估人 | 值
    const row4: string[] = [];
    row4.push('阶段');
    row4.push(item.phase || '-');
    row4.push('评估人');
    if (item.adoptedEvaluator) {
      row4.push(item.adoptedEvaluator);
    } else if (item.adoptedEvaluationId && item.adoptedEvaluationId > 0) {
      row4.push(`评估ID: ${item.adoptedEvaluationId}`);
    } else {
      row4.push('-');
    }
    infoData.push(row4);

    // 第五行：人月数 | 值 | 外包费用 | 值
    const row5: string[] = [];
    row5.push('人月数');
    row5.push(item.personMonths ? `${item.personMonths}人月` : '-');
    row5.push('外包费用');
    if (item.outsourceCost && item.outsourceCost > 0) {
      const wan = (item.outsourceCost / 10000).toFixed(1);
      row5.push(`${wan}万元`);
    } else {
      row5.push('-');
    }
    infoData.push(row5);

    // 生成4列表格
    mdContent += '| 字段 | 值 | 字段 | 值 |\n';
    mdContent += '|------|-----|------|-----|\n';
    infoData.forEach(row => {
      // 确保每行都有4列
      while (row.length < 4) {
        row.push('-');
      }
      mdContent += `| ${row.join(' | ')} |\n`;
    });
    mdContent += '\n';

    // 备注（如果有）
    if (item.remark && item.remark.trim()) {
      mdContent += '### 备注\n\n';
      mdContent += `${item.remark}\n\n`;
    }

    // 需求详情（如果有）
    if (item.requirementDetail && item.requirementDetail.trim()) {
      mdContent += '### 需求详情\n\n';
      // 调整需求详情中的标题级别
      const adjustedDetail = adjustHeadingLevels(item.requirementDetail);
      mdContent += `${adjustedDetail}\n\n`;
    }

    // 功能之间添加分隔线
    if (index < data.length - 1) {
      mdContent += '---\n\n';
    }
  });

  // 创建Blob并下载
  const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;

  // 生成文件名（包含时间戳）
  const now = new Date();
  const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
  link.download = `需求文档_${timestamp}.md`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  message.success(`已导出 ${data.length} 个功能的需求文档`);
};

// 暴露方法供父组件调用
defineExpose({
  loadData,
  refresh,
});

// 查看详情
const handleViewDetail = (row: FunctionItem) => {
  currentFunction.value = { ...row };
  drawerEditMode.value = false;
  drawerIsNew.value = false;
  drawerVisible.value = true;
};

// 抽屉关闭前确认
const handleDrawerBeforeClose = (done: () => void) => {
  if (drawerEditMode.value) {
    ElMessageBox.confirm('编辑内容未保存，确定要关闭吗？', '提示', {
      type: 'warning',
    }).then(() => {
      drawerEditMode.value = false;
      done();
    }).catch(() => {
      // 用户取消
    });
  } else {
    done();
  }
};

// 详情保存（调用后端API创建或更新）
const handleDetailSave = async (data: FunctionItem | Partial<FunctionItem>) => {
  try {
    let res;
    if (drawerIsNew.value) {
      // 新建功能
      res = await dataApi.createFunction(data, authStore.user?.username || undefined);
      if (res.data.code === 200 && res.data.data) {
        const newItem = res.data.data;
        // 输出新建功能信息到 output
        const outputStore = useOutputStore();
        outputStore.addOutput(`新建功能成功: ID ${newItem.id}, 名称: ${newItem.function}`, 'success');
        // 添加到前端缓存
        (functionStore as any).updateFunctionInCache(newItem);
        // 更新当前功能引用
        currentFunction.value = newItem;
        message.success(`创建成功，ID: ${newItem.id}`);
        drawerVisible.value = false;
        drawerEditMode.value = false;
        drawerIsNew.value = false;
        // 触发视图刷新
        refresh();
      } else {
        message.error(res.data.message || '创建失败');
      }
    } else {
      // 更新功能（可能是采纳操作，data 可能是完整的功能数据）
      if (!currentFunction.value?.id) {
        message.error('无法获取功能ID');
        return;
      }

      // 如果 data 是完整的功能数据（有 id），直接使用；否则调用 API 更新
      if ((data as FunctionItem).id && Object.keys(data).length > 3) {
        // 这是完整的功能数据（来自采纳操作）
        // 注意：采纳操作已经在 FunctionDetailView 中通过 dataApi.updateFunction 走后端并记录 Action
        // 这里只是同步前端缓存，用于更新 UI 显示
        const updatedItem = data as FunctionItem;
        // 更新前端缓存
        (functionStore as any).updateFunctionInCache(updatedItem);
        // 更新当前功能引用
        currentFunction.value = updatedItem;
        // 不关闭抽屉，保持查看状态
        drawerEditMode.value = false;
        // 触发视图刷新
        refresh();
      } else {
        // 这是部分更新数据，调用 API
        // 输出更新数据信息到 output
        const outputStore = useOutputStore();
        const updateFields = Object.keys(data).join(', ');
        outputStore.addOutput(`发送更新数据: ${updateFields}`, 'info');

        res = await dataApi.updateFunction(currentFunction.value.id, data, authStore.user?.username || undefined);
        if (res.data.code === 200 && res.data.data) {
          const updatedItem = res.data.data;

          // 检查后端返回的 _noChange 标记（前后端双保险）
          if ((updatedItem as any)?._noChange) {
            outputStore.addOutput(`数据与数据库一致，无需更新`, 'info');
            message.info(res.data.message || '数据与数据库一致，无需更新');
            // 退出编辑模式，保持在详情视图（不关闭抽屉）
            drawerEditMode.value = false;
            drawerIsNew.value = false;
            return;
          }

          outputStore.addOutput(`更新功能成功: ID ${updatedItem.id}, 名称: ${updatedItem.function}`, 'success');
          // 更新前端缓存
          (functionStore as any).updateFunctionInCache(updatedItem);
          // 更新当前功能引用
          currentFunction.value = updatedItem;
          message.success(res.data.message || '更新成功');
          // 退出编辑模式，保持在详情视图（不关闭抽屉）
          drawerEditMode.value = false;
          drawerIsNew.value = false;
          // 触发视图刷新
          refresh();
        } else {
          message.error(res.data.message || '更新失败');
        }
      }
    }
  } catch (error: any) {
    const outputStore = useOutputStore();
    const errorMessage = error.response?.data?.message || error.message || (drawerIsNew.value ? '创建失败' : '更新失败');
    outputStore.addOutput(`❌ [功能列表编辑] ${drawerIsNew.value ? '创建' : '更新'}失败: ${errorMessage}`, 'error');
    message.error(errorMessage);
    console.error(`${drawerIsNew.value ? '创建' : '更新'}功能失败:`, error);
  }
};

// 详情取消
const handleDetailCancel = () => {
  // 先切换到查看模式
  drawerEditMode.value = false;
  // 延迟关闭抽屉，让用户看到切换到查看模式的效果
  setTimeout(() => {
    drawerVisible.value = false;
    drawerEditMode.value = false;
    drawerIsNew.value = false;
    currentFunction.value = null;
  }, 300); // 300ms 延迟，让切换动画完成
};

// 详情关闭
const handleDetailClose = () => {
  drawerVisible.value = false;
  drawerEditMode.value = false;
  drawerIsNew.value = false;
  currentFunction.value = null;
};

const handleAdd = () => {
  // 使用抽屉模式
  currentFunction.value = null;
  drawerEditMode.value = true;
  drawerIsNew.value = true;
  drawerVisible.value = true;
};


// 对话框表单提交（保留兼容性）
const handleSubmit = async () => {
  try {
    // 验证必填字段
    if (!formData.value.function) {
      message.warning('请输入功能名称');
      return;
    }

    let res;
    const isNew = !formData.value.id;

    if (isNew) {
      // 新建功能
      res = await dataApi.createFunction(formData.value, authStore.user?.username || undefined);
      if (res.data.code === 200 && res.data.data) {
        const newItem = res.data.data;
        // 添加到前端缓存
        (functionStore as any).updateFunctionInCache(newItem);
        message.success(`创建成功，ID: ${newItem.id}`);
        dialogVisible.value = false;
        // 重置表单
        formData.value = {
          function: '',
          competitor: '',
          competitorMore: '',
          targetYear: new Date().getFullYear(),
          clientGroup: '',
          tag: '',
          developGroup: '',
          phase: '',
          fatherFunctionId: undefined,
          fatherFunction: '',
          personMonths: undefined,
          outsourceCost: 0,
        };
        // 触发视图刷新
        refresh();
      } else {
        message.error(res.data.message || '创建失败');
      }
    } else {
      // 更新功能
      if (!formData.value.id) {
        message.error('无法获取功能ID');
        return;
      }
      res = await dataApi.updateFunction(formData.value.id, formData.value, authStore.user?.username || undefined);
      if (res.data.code === 200 && res.data.data) {
        const updatedItem = res.data.data;
        // 更新前端缓存
        (functionStore as any).updateFunctionInCache(updatedItem);
        message.success('更新成功');
        dialogVisible.value = false;
        // 触发视图刷新
        refresh();
      } else {
        message.error(res.data.message || '更新失败');
      }
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '操作失败';
    message.error(errorMessage);
    console.error('提交功能失败:', error);
  }
};


onMounted(async () => {
  // 如果 store 中没有数据，从后端加载
  if (functionStore.functionList.length === 0) {
    await loadData();
  }
});
</script>

<style scoped>
/* 修改 PhoenixPage 主内容区的 padding */
:deep(.phoenix-main) {
  padding: 10px !important;
  padding-right: 32px !important;
}

.function-list {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-search-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
}

.table-container {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.function-cards {
  flex: 1;
  min-height: 300;
  overflow: visible;
  display: flex;
  flex-direction: column;
}

.table-container :deep(.el-table) {
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.table-container :deep(.el-table__header-wrapper) {
  flex-shrink: 0;
}

.table-container :deep(.el-table__body-wrapper) {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

.function-cards-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.pagination-container {
  flex-shrink: 0;
  padding: 12px 0;
  display: flex;
  justify-content: flex-end;
  background-color: #fff;
  width: 100%;
}

.cards-scroll-container {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 8px 0;
  min-height: 0;
}

.function-card-item {
  margin-bottom: 16px;
}

.function-card-item:last-child {
  margin-bottom: 0;
}

.info-card {
  width: 100%;
  transition: all 0.3s;
}

.info-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.card-header-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
}

.card-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.card-id {
  font-size: 12px;
  color: #909399;
  flex-shrink: 0;
}

.card-function-name {
  font-size: 16px;
  font-weight: 500;
  padding: 0;
  flex-shrink: 0;
}

.tag-icon {
  font-size: 16px;
  margin-left: 4px;
}

.card-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  flex-shrink: 0;
}

.card-body {
  padding: 0;
}

.card-section {
  margin-bottom: 16px;
}

.card-section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  align-items: center;
  gap: 8px;
}

.section-hint {
  font-size: 12px;
  color: #909399;
  font-weight: normal;
}

.section-content {
  font-size: 13px;
  color: #606266;
  line-height: 1.6;
}

.remark-content {
  max-height: 100px;
  overflow-y: auto;
  padding: 8px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.requirement-detail-content {
  margin-top: 8px;
}

.requirement-detail-readonly {
  width: 100%;
}

.requirement-detail-readonly :deep(.el-textarea__inner) {
  width: 100%;
  max-height: 800px;
  overflow-y: auto;
  resize: vertical;
  background-color: #f5f7fa;
  cursor: default;
}

/* 需求详情预览样式（与 FunctionDetailView 保持一致） */
.requirement-detail-preview {
  padding: 16px;
  min-height: 200px;
  line-height: 1.6;
  color: #24292e;
  font-size: 14px;
}

.requirement-detail-preview :deep(h1),
.requirement-detail-preview :deep(h2),
.requirement-detail-preview :deep(h3),
.requirement-detail-preview :deep(h4),
.requirement-detail-preview :deep(h5),
.requirement-detail-preview :deep(h6) {
  margin-top: 24px;
  margin-bottom: 16px;
  font-weight: 600;
  line-height: 1.25;
}

.requirement-detail-preview :deep(h1) {
  font-size: 2em;
  border-bottom: 1px solid #eaecef;
  padding-bottom: 0.3em;
}

.requirement-detail-preview :deep(h2) {
  font-size: 1.5em;
  border-bottom: 1px solid #eaecef;
  padding-bottom: 0.3em;
}

.requirement-detail-preview :deep(h3) {
  font-size: 1.25em;
}

.requirement-detail-preview :deep(h4) {
  font-size: 1em;
}

.requirement-detail-preview :deep(p) {
  margin-bottom: 16px;
}

.requirement-detail-preview :deep(ul),
.requirement-detail-preview :deep(ol) {
  margin-bottom: 16px;
  padding-left: 2em;
}

.requirement-detail-preview :deep(li) {
  margin-bottom: 8px;
}

.requirement-detail-preview :deep(blockquote) {
  padding: 0 1em;
  color: #6a737d;
  border-left: 0.25em solid #dfe2e5;
  margin-bottom: 16px;
}

.requirement-detail-preview :deep(code) {
  padding: 0.2em 0.4em;
  margin: 0;
  font-size: 85%;
  background-color: rgba(27, 31, 35, 0.05);
  border-radius: 3px;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace;
}

.requirement-detail-preview :deep(pre) {
  padding: 16px;
  overflow: auto;
  font-size: 85%;
  line-height: 1.45;
  background-color: #f6f8fa;
  border-radius: 6px;
  margin-bottom: 16px;
}

.requirement-detail-preview :deep(pre code) {
  display: inline;
  max-width: auto;
  padding: 0;
  margin: 0;
  overflow: visible;
  line-height: inherit;
  word-wrap: normal;
  background-color: transparent;
  border: 0;
}

.requirement-detail-preview :deep(table) {
  border-spacing: 0;
  border-collapse: collapse;
  width: 100%;
  margin-bottom: 16px;
}

.requirement-detail-preview :deep(table th),
.requirement-detail-preview :deep(table td) {
  padding: 6px 13px;
  border: 1px solid #dfe2e5;
}

.requirement-detail-preview :deep(table th) {
  font-weight: 600;
  background-color: #f6f8fa;
}

.requirement-detail-preview :deep(table tr:nth-child(2n)) {
  background-color: #f6f8fa;
}

.requirement-detail-preview :deep(a) {
  color: #0366d6;
  text-decoration: none;
}

.requirement-detail-preview :deep(a:hover) {
  text-decoration: underline;
}

.requirement-detail-preview :deep(hr) {
  height: 0.25em;
  padding: 0;
  margin: 24px 0;
  background-color: #e1e4e8;
  border: 0;
}

.empty-content {
  padding: 20px;
  text-align: center;
  color: #909399;
  font-size: 13px;
}

.empty-cards {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 200px;
}

.info-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 0;
}

.info-tag {
  margin: 0;
}

.attributes-panel {
  width: 100%;
  min-width: fit-content;
}

.attributes-section {
  flex-shrink: 0;
}

.collapsible-section {
  margin-bottom: 10px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  user-select: none;
  padding: 2px 0;
  transition: background-color 0.2s;
  border-radius: 4px;
  padding-left: 8px;
  padding-right: 8px;
  margin: -8px -8px 2px -8px;
}

.section-header:hover {
  background-color: #f5f7fa;
}

.section-header h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  flex: 1;
}

.collapse-icon {
  font-size: 14px;
  color: #909399;
  transition: transform 0.3s;
  flex-shrink: 0;
}

.collapse-icon.expanded {
  transform: rotate(180deg);
}

.section-content {
  padding-top: 8px;
}

.attributes-panel h3 {
  margin: 0 0 15px 0;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1px;
  padding: 2px 0;
}

.stat-label {
  font-size: 13px;
  color: #606266;
}

.stat-value {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
}

.filter-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.filter-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 3px 0;
}

.filter-label {
  font-size: 13px;
  color: #606266;
}

.no-filter {
  padding: 8px 0;
  text-align: center;
}

.filter-control-group {
  margin-bottom: 5px;
}

.filter-control-group-inline {
  display: flex;
  align-items: center;
  gap: 12px;
}

.filter-control-label {
  font-size: 13px;
  color: #606266;
  margin-bottom: 4px;
  font-weight: 500;
  flex-shrink: 0;
}

.filter-control-group-inline .filter-control-label {
  margin-bottom: 0;
}

.filter-control-group :deep(.el-checkbox-group) {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-control-group-inline :deep(.el-checkbox-group) {
  flex-direction: row;
  gap: 12px;
}

.filter-control-group :deep(.el-checkbox) {
  margin-right: 0;
}

.filter-select {
  flex: 1;
  min-width: 0;
}

.filter-control-group-inline .filter-select {
  width: auto;
}

.filter-control-group-inline :deep(.el-select) {
  flex: 1;
  min-width: 0;
}

.attributes-panel .el-button {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 0 !important;
}

.attributes-panel .el-button .el-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

.attributes-panel .el-button span {
  flex: 1;
  text-align: left;
}


.hint-text {
  margin-left: auto;
  font-size: 11px;
  color: #909399;
  font-style: italic;
}

/* 列标题拖拽样式 */
.column-header-draggable {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: move;
  user-select: none;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;
}

.column-header-draggable:hover {
  background-color: #f5f7fa;
}

.column-header-draggable.dragging {
  opacity: 0.5;
  background-color: #e4e7ed;
}

.column-header-draggable.drag-over {
  background-color: #e3f2fd;
  border: 2px dashed #409eff;
}

.column-header-draggable.fixed-column {
  cursor: default;
}

.column-header-draggable.fixed-column:hover {
  background-color: transparent;
}

.drag-handle-icon {
  color: #909399;
  cursor: grab;
  font-size: 14px;
  flex-shrink: 0;
}

.drag-handle-icon:active {
  cursor: grabbing;
}

.column-header-label {
  flex: 1;
  text-align: center;
}

.table-container :deep(.el-table__header-wrapper) .column-header-draggable {
  width: 100%;
}

.fixed-badge {
  margin-left: auto;
  padding: 2px 6px;
  font-size: 11px;
  color: #409eff;
  background-color: #ecf5ff;
  border-radius: 2px;
}
</style>
