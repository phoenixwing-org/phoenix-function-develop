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
      <el-button type="default" size="small" @click="handleRefresh" title="刷新">
        <el-icon>
          <Refresh />
        </el-icon>
        刷新
      </el-button>
      <el-button type="primary" @click="handleAdd">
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
                <template #default="{ row }" v-else-if="col && col.prop === 'scheduleStartDate'">
                  {{ row.scheduleStartDate ? formatDate(row.scheduleStartDate) : '-' }}
                </template>
                <template #default="{ row }" v-else-if="col && col.prop === 'scheduleEndDate'">
                  {{ row.scheduleEndDate ? formatDate(row.scheduleEndDate) : '-' }}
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
                <el-button link type="primary" @click="handleViewDetail(row)" :icon="Document" title="详情" />
                <el-button link type="primary" @click="handleEdit(row)" :icon="Edit" title="编辑" />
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
      <el-form-item label="排期开始">
        <el-date-picker
          v-model="formData.scheduleStartDate"
          type="date"
          placeholder="选择排期开始日期"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          style="width: 100%;"
        />
      </el-form-item>
      <el-form-item label="排期结束">
        <el-date-picker
          v-model="formData.scheduleEndDate"
          type="date"
          placeholder="选择排期结束日期"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          style="width: 100%;"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import { message } from '../utils/message';
import { Plus, Refresh, ArrowDown, Document, Edit } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore, type ColumnConfig } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useAuthStore } from '../stores/authStore';
import { useOutputStore } from '../stores/outputStore';
import { DEFAULT_FUNCTION_LIST_COLUMNS } from '../config/columnConfig';
import PhoenixPage from '../components/PhoenixPage.vue';
import FunctionDetailView from '../components/FunctionDetailView.vue';
import SortableTableHeader from '../components/SortableTableHeader.vue';
import { dataApi } from '../api/data';
import type { FunctionItem } from '../api/data';

const attributesExpanded = ref(true);

const functionStore = useFunctionStore();
const configStore = useConfigStore();
const tabStore = useTabStore();
const authStore = useAuthStore();
const loading = ref(false);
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

// 表格高度（用于固定表头）
const windowHeight = ref(window.innerHeight);
const tableHeight = computed(() => {
  // 计算可用高度：视口高度 - 标题栏(48px) - 分页栏(约80px) - 内边距(40px)
  return windowHeight.value - 48 - 80 - 40;
});

// 监听窗口大小变化
const handleResize = () => {
  windowHeight.value = window.innerHeight;
};

// 排序状态（从 tabStore 恢复）
const sortConfig = computed(() => tabStore.functionListSort);

// 初始化列配置
const initColumnConfigs = () => {
  const saved = configStore.config?.functionListColumns;
  let configs: ColumnConfig[] = [];

  if (saved && saved.length > 0) {
    // 过滤掉无效的列配置（null、undefined 或缺少 prop）
    const validSaved = saved.filter((col: ColumnConfig | null | undefined) => col && col.prop);
    if (validSaved.length > 0) {
      // 确保功能名称在第一列
      const functionCol = validSaved.find((col: ColumnConfig) => col.prop === 'function');
      const otherCols = validSaved.filter((col: ColumnConfig) => col.prop !== 'function');
      configs = functionCol ? [functionCol, ...otherCols] : [...DEFAULT_FUNCTION_LIST_COLUMNS];
    } else {
      configs = [...DEFAULT_FUNCTION_LIST_COLUMNS];
    }
  } else {
    configs = [...DEFAULT_FUNCTION_LIST_COLUMNS];
  }

  // 检查数据中是否有配置中缺失的字段，自动添加
  const existingProps = new Set<string>(configs.map((col: ColumnConfig) => col.prop));
  const allPossibleProps = [
    'function', 'id', 'competitor', 'competitorMore', 'targetYear',
    'personMonths', 'outsourceCost', 'clientGroup', 'tag',
    'developGroup', 'phase', 'fatherFunction', 'fatherFunctionId',
    'updatedAt', 'adoptedEvaluationId', 'attributes',
    'scheduleStartDate', 'scheduleEndDate', // 新增排期字段
  ];

  // 添加缺失的字段（使用默认配置）
  allPossibleProps.forEach((prop: string) => {
    if (!existingProps.has(prop)) {
      const defaultCol = DEFAULT_FUNCTION_LIST_COLUMNS.find((col: ColumnConfig) => col.prop === prop);
      if (defaultCol) {
        // 插入到合适的位置（outsourceCost 在人月后面）
        if (prop === 'outsourceCost') {
          const personMonthsIndex = configs.findIndex((col: ColumnConfig) => col.prop === 'personMonths');
          if (personMonthsIndex >= 0) {
            configs.splice(personMonthsIndex + 1, 0, defaultCol);
          } else {
            configs.push(defaultCol);
          }
        } else {
          configs.push(defaultCol);
        }
      }
    }
  });

  // 确保所有列都有 sortable 属性（如果没有，默认为 true），并过滤掉无效的列
  configs = configs.filter((col: ColumnConfig | null | undefined) => col && col.prop).map((col: ColumnConfig) => {
    if (col.sortable === undefined) {
      col.sortable = true;
    }
    return col;
  });

  columnConfigs.value = configs;
};

// 列配置（从config加载或使用默认值）
const columnConfigs = ref<ColumnConfig[]>([]);

// 立即初始化列配置
initColumnConfigs();

// 安全获取可见列配置（计算属性，确保始终返回有效数据）
const visibleColumnConfigs = computed(() => {
  return columnConfigs.value.filter((c): c is ColumnConfig =>
    !!c && !!c.prop && c.visible !== false
  );
});

// 列配置的保存已移至配置管理页面，这里不再需要保存功能

// 列标题拖拽排序相关
const draggedColumnIndex = ref<number | null>(null);
const dragOverColumnIndex = ref<number | null>(null);

// 获取可见列的索引（在 columnConfigs 中的实际索引）
const getVisibleColumnIndex = (visibleIndex: number): number | null => {
  const visibleColumns = columnConfigs.value.filter((c: ColumnConfig | null | undefined) => c && c.prop && c.visible !== false);
  const visibleCol = visibleColumns[visibleIndex];
  if (!visibleCol || !visibleCol.prop) return null;
  const index = columnConfigs.value.findIndex((c: ColumnConfig | null | undefined) => c && c.prop === visibleCol.prop);
  return index >= 0 ? index : null;
};

// 判断列是否正在被拖拽
const isColumnDragging = (visibleIndex: number): boolean => {
  if (draggedColumnIndex.value === null) return false;
  const actualIndex = getVisibleColumnIndex(visibleIndex);
  return actualIndex !== null && actualIndex === draggedColumnIndex.value;
};

// 列标题拖拽开始
const handleColumnDragStart = (visibleIndex: number, event: DragEvent) => {
  const actualIndex = getVisibleColumnIndex(visibleIndex);
  if (actualIndex === null) {
    event.preventDefault();
    return;
  }

  const col = columnConfigs.value[actualIndex];
  if (!col) {
    event.preventDefault();
    return;
  }

  // 不允许拖拽功能名称列
  if (col.prop === 'function') {
    event.preventDefault();
    return;
  }

  draggedColumnIndex.value = actualIndex;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(actualIndex));
  }
};

// 列标题拖拽悬停
const handleColumnDragOver = (event: DragEvent, visibleIndex: number) => {
  event.preventDefault();
  if (draggedColumnIndex.value === null) return;

  const actualIndex = getVisibleColumnIndex(visibleIndex);
  if (actualIndex === null) return;

  const targetCol = columnConfigs.value[actualIndex];
  if (!targetCol) return;

  // 不允许移动到功能名称列
  if (targetCol.prop === 'function') {
    dragOverColumnIndex.value = null;
    return;
  }

  dragOverColumnIndex.value = visibleIndex;

  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
};

// 列标题拖拽放下
const handleColumnDrop = (event: DragEvent, visibleIndex: number) => {
  event.preventDefault();
  event.stopPropagation();

  if (draggedColumnIndex.value === null) {
    dragOverColumnIndex.value = null;
    return;
  }

  const draggedActualIndex = draggedColumnIndex.value;
  const targetActualIndex = getVisibleColumnIndex(visibleIndex);

  if (targetActualIndex === null) {
    draggedColumnIndex.value = null;
    dragOverColumnIndex.value = null;
    return;
  }

  // 如果拖拽到同一位置，不处理
  if (draggedActualIndex === targetActualIndex) {
    draggedColumnIndex.value = null;
    dragOverColumnIndex.value = null;
    return;
  }

  const dragged = columnConfigs.value[draggedActualIndex];
  const target = columnConfigs.value[targetActualIndex];

  if (!dragged || !target) {
    draggedColumnIndex.value = null;
    dragOverColumnIndex.value = null;
    return;
  }

  // 不允许移动功能名称列
  if (dragged.prop === 'function' || target.prop === 'function') {
    draggedColumnIndex.value = null;
    dragOverColumnIndex.value = null;
    return;
  }

  // 交换位置
  const newConfigs = [...columnConfigs.value];
  newConfigs.splice(draggedActualIndex, 1);
  newConfigs.splice(targetActualIndex, 0, dragged);
  columnConfigs.value = newConfigs;

  // 列配置的保存已移至配置管理页面，这里只更新本地显示
  // 如需持久化，请到"配置管理"页面保存

  draggedColumnIndex.value = null;
  dragOverColumnIndex.value = null;
};

// 列标题拖拽离开
const handleColumnDragLeave = () => {
  // 不清除 dragOverColumnIndex，保持悬停效果
};

// 列标题拖拽结束
const handleColumnDragEnd = () => {
  draggedColumnIndex.value = null;
  dragOverColumnIndex.value = null;
};

// 从Pinia store获取配置选项（确保响应式）
const configOptions = computed(() => ({
  clientGroups: configStore.config.clientGroups || [],
  competitors: configStore.config.competitors || [],
  tags: configStore.config.tags || [],
  developGroups: configStore.config.developGroups || [],
  phases: configStore.config.phases || [],
}));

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
  // 添加排期字段
  scheduleStartDate: undefined,
  scheduleEndDate: undefined,
});

// 格式化日期时间
const formatDateTime = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '-';
  try {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
};

// 格式化日期显示（YYYY-MM-DD）
const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '-';
  try {
    const date = new Date(dateStr as string);
    const isoString = date.toISOString() as string;
    return (isoString.split('T')[0] as string);
  } catch {
    return '-';
  }
};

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

// 列排序处理
const handleColumnSort = (prop: string, order: 'ascending' | 'descending' | null) => {
  // 使用 tabStore 保存排序状态
  // 当 order 为 null 时，只有当 prop 与当前排序的 prop 相同时，才清除排序状态
  // 这样可以正确识别当前列的排序状态，实现循环切换：null -> ascending -> descending -> null
  if (order === null && sortConfig.value.prop === prop) {
    // 清除排序状态（同一列的第三次点击）
    (tabStore as any).setFunctionListSort(null, null);
  } else {
    // 设置新的排序状态
    (tabStore as any).setFunctionListSort(prop, order);
  }

  // 排序后重置到第一页
  pagination.value.page = 1;
};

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
    filters.value.developGroups.length > 0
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
      res = await dataApi.createFunction(data, authStore.username || undefined);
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

        res = await dataApi.updateFunction(currentFunction.value.id, data, authStore.username || undefined);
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

const handleEdit = (row: FunctionItem) => {
  // 使用抽屉模式
  currentFunction.value = { ...row };
  drawerEditMode.value = true;
  drawerIsNew.value = false;
  drawerVisible.value = true;
  
  // 兼容旧对话框模式：如果对话框还在使用，也设置formData
  // 注意：这里保留兼容性，但推荐使用抽屉模式
  formData.value = {
    ...row,
    scheduleStartDate: row.scheduleStartDate || undefined,
    scheduleEndDate: row.scheduleEndDate || undefined,
  };
  dialogTitle.value = '编辑功能';
  dialogVisible.value = false; // 默认使用抽屉，不打开对话框
};

// 对话框打开时的处理（兼容性）
const handleDialogOpened = () => {
  // 如果对话框打开时formData没有id，说明是新建模式
  // 如果formData有id，说明是编辑模式，数据应该已经在handleEdit中设置了
  console.log('对话框打开，formData:', formData.value);
};

// 对话框表单提交（保留兼容性）
const handleSubmit = async () => {
  try {
    // 验证必填字段
    if (!formData.value.function) {
      message.warning('请输入功能名称');
      return;
    }

    // 准备提交数据，处理null值
    const submitData: Partial<FunctionItem> = { ...formData.value };
    
    // 调试输出：提交前的数据
    console.log('提交前的formData:', JSON.parse(JSON.stringify(formData.value)));
    console.log('scheduleStartDate原始值:', formData.value.scheduleStartDate, '类型:', typeof formData.value.scheduleStartDate);
    console.log('scheduleEndDate原始值:', formData.value.scheduleEndDate, '类型:', typeof formData.value.scheduleEndDate);
    
    // 将排期字段的null或undefined转换为空字符串（与FunctionDetailView保持一致，用于清空数据库中的值）
    // 注意：如果值存在且不为空，保持不变；如果值为null或undefined，转换为空字符串
    if (submitData.scheduleStartDate === null || submitData.scheduleStartDate === undefined) {
      submitData.scheduleStartDate = '';
      console.log('scheduleStartDate从null/undefined转换为空字符串');
    }
    
    if (submitData.scheduleEndDate === null || submitData.scheduleEndDate === undefined) {
      submitData.scheduleEndDate = '';
      console.log('scheduleEndDate从null/undefined转换为空字符串');
    }
    
    // 调试输出：提交前的数据
    console.log('提交前的submitData:', JSON.parse(JSON.stringify(submitData)));
    console.log('scheduleStartDate最终值:', submitData.scheduleStartDate, '类型:', typeof submitData.scheduleStartDate);
    console.log('scheduleEndDate最终值:', submitData.scheduleEndDate, '类型:', typeof submitData.scheduleEndDate);

    let res;
    const isNew = !formData.value.id;

    if (isNew) {
      // 新建功能
      res = await dataApi.createFunction(submitData, authStore.username || undefined);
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
          scheduleStartDate: undefined,
          scheduleEndDate: undefined,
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
      res = await dataApi.updateFunction(formData.value.id, submitData, authStore.username || undefined);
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

const handleSelectionChange = (selection: FunctionItem[]) => {
  selectedIds.value = selection.map(item => item.id!).filter(Boolean);
};

onMounted(async () => {
  // 配置已从HomeView的onMounted中加载到Pinia，这里重新初始化列配置以确保使用最新配置
  initColumnConfigs();

  // 如果 store 中没有数据，从后端加载
  if (functionStore.functionList.length === 0) {
    await loadData();
  }

  // 监听窗口大小变化
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  // 移除窗口大小变化监听器
  window.removeEventListener('resize', handleResize);
});

// 监听config变化，更新列配置
watch(() => configStore.config?.functionListColumns, () => {
  initColumnConfigs();
}, { deep: true });
</script>

<style scoped>
/* 修改 PhoenixPage 主内容区的 padding */
:deep(.phoenix-main) {
  padding: 10px !important;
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

.pagination-container {
  flex-shrink: 0;
  padding: 20px 0;
  display: flex;
  justify-content: flex-end;
  background-color: #fff;
  width: 100%;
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
