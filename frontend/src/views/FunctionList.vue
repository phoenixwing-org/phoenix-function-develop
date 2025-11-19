<template>
  <PhoenixPage title="功能列表" :attributes-expanded="attributesExpanded" :attributes-width="320" config-key="function-list"
    @update:attributes-expanded="attributesExpanded = $event">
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
        <!-- 搜索和筛选 -->
        <div class="toolbar">
          <el-input v-model="searchKeyword" placeholder="搜索功能名称" style="width: 300px; margin-right: 10px;" clearable
            @input="loadData" />
          <el-select v-model="filters.clientGroup" placeholder="自定义分组" clearable
            style="width: 150px; margin-right: 10px;" @change="loadData">
            <el-option v-for="item in clientGroupOptions" :key="item" :label="item" :value="item" />
          </el-select>
          <el-select v-model="filters.competitor" placeholder="对标软件" clearable style="width: 150px; margin-right: 10px;"
            @change="loadData">
            <el-option v-for="item in competitorOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </div>

        <!-- 表格容器 -->
        <div class="table-container">
          <el-table :data="tableData" style="width: 100%;" @selection-change="handleSelectionChange"
            v-loading="loading">
            <el-table-column type="selection" width="55" />
            <template v-for="(col, colIndex) in visibleColumnConfigs" :key="col?.prop || colIndex">
              <el-table-column
                v-if="col && col.prop"
                :prop="col?.prop" :width="col?.width" :fixed="col?.fixed"
                :align="col?.prop === 'outsourceCost' ? 'right' : undefined">
                <template #header v-if="col && col.prop">
                  <SortableTableHeader
                    :label="col?.label || ''"
                    :sortable="col?.sortable !== false"
                    :sort-order="(col?.prop && sortConfig.value?.prop === col.prop) ? sortConfig.value?.order : null"
                    :draggable="col?.prop !== 'function'"
                    :dragging="isColumnDragging(colIndex)"
                    :drag-over="dragOverColumnIndex === colIndex"
                    :fixed="col?.prop === 'function'"
                    @sort="(order: 'ascending' | 'descending') => col?.prop && handleColumnSort(col.prop, order)"
                    @dragstart="(e: DragEvent) => col?.prop && handleColumnDragStart(colIndex, e)"
                    @dragover="(e: DragEvent) => col?.prop && handleColumnDragOver(e, colIndex)"
                    @drop="(e: DragEvent) => col?.prop && handleColumnDrop(e, colIndex)"
                    @dragend="handleColumnDragEnd"
                    @dragleave="handleColumnDragLeave"
                  />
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
              </el-table-column>
            </template>
            <el-table-column label="操作" width="200" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="handleViewDetail(row)">详情</el-button>
                <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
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
              <div class="filter-control-label">有外包：</div>
              <el-checkbox-group v-model="filters.hasOutsource" @change="handleFilterChange">
                <el-checkbox :value="true">有外包费用</el-checkbox>
                <el-checkbox :value="false">无外包费用</el-checkbox>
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
                <span class="filter-label">有外包：</span>
                <el-tag v-for="(val, idx) in filters.hasOutsource" :key="idx" size="small" closable
                  @close="filters.hasOutsource = filters.hasOutsource.filter((v: boolean) => v !== val)"
                  style="margin-right: 5px;">
                  {{ val ? '有外包费用' : '无外包费用' }}
                </el-tag>
              </div>
              <div class="filter-item" v-if="filters.targetYears.length > 0">
                <span class="filter-label">年份：</span>
                <el-tag v-for="year in filters.targetYears" :key="year" size="small" closable
                  @close="filters.targetYears = filters.targetYears.filter((y: number) => y !== year)" style="margin-right: 5px;">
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
                  @close="filters.phases = filters.phases.filter((p: string) => p !== phase)" style="margin-right: 5px;">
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

        <!-- 列显示配置 -->
        <div class="attributes-section column-config-section collapsible-section">
          <div class="section-header" @click="toggleSection('columns')">
            <h3>列显示配置</h3>
            <el-icon class="collapse-icon" :class="{ 'expanded': isSectionExpanded('columns', true) }">
              <ArrowDown />
            </el-icon>
          </div>
          <div class="section-content" v-show="isSectionExpanded('columns', true)">
            <div class="column-config-list">
              <div v-for="col in columnConfigs" :key="col.prop" class="column-config-item"
                :class="{ 'fixed-first': col.prop === 'function' }">
                <el-checkbox v-model="col.visible" @change="saveColumnConfigs" :disabled="col.prop === 'function'">
                  {{ col.label }}
                </el-checkbox>
                <span class="fixed-badge" v-if="col.prop === 'function'">固定</span>
                <span class="hint-text" v-if="col.prop !== 'function'">（可在列标题拖拽排序）</span>
              </div>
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
        <el-select v-model="formData.tag" filterable allow-create placeholder="请选择或输入">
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
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Refresh, ArrowDown } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore, type ColumnConfig } from '../stores/configStore';
import { useTabStore } from '../stores/tabStore';
import { useAuthStore } from '../stores/authStore';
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

// 排序状态（从 tabStore 恢复）
const sortConfig = computed({
  get: () => tabStore.functionListSort,
  set: (value: { prop: string | null; order: 'ascending' | 'descending' | null }) => {
    (tabStore as any).setFunctionListSort(value.prop, value.order);
  }
});

// 默认列配置（功能名称固定第一列，其他可排序）
// 注意：outsourceCost 默认显示在 personMonths 后面
const defaultColumns: ColumnConfig[] = [
  { prop: 'function', label: '功能名称', width: 200, fixed: 'left', visible: true, sortable: true },
  { prop: 'id', label: 'ID', width: 80, visible: true, sortable: true },
  { prop: 'competitor', label: '对标软件', width: 150, visible: true, sortable: true },
  { prop: 'competitorMore', label: '多个竞争方', width: 180, visible: true, sortable: true },
  { prop: 'targetYear', label: '目标年份', width: 100, visible: true, sortable: true },
  { prop: 'personMonths', label: '人月', width: 100, visible: true, sortable: true },
  { prop: 'outsourceCost', label: '外包费用', width: 120, visible: true, sortable: true },
  { prop: 'clientGroup', label: '自定义分组', width: 120, visible: true, sortable: true },
  { prop: 'tag', label: '标签', width: 100, visible: true, sortable: true },
  { prop: 'developGroup', label: '开发分组', width: 120, visible: true, sortable: true },
  { prop: 'phase', label: '阶段', width: 100, visible: true, sortable: true },
  { prop: 'fatherFunction', label: '父功能', width: 150, visible: true, sortable: true },
  { prop: 'fatherFunctionId', label: '父功能ID', width: 100, visible: true, sortable: true },
];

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
      configs = functionCol ? [functionCol, ...otherCols] : [...defaultColumns];
    } else {
      configs = [...defaultColumns];
    }
  } else {
    configs = [...defaultColumns];
  }

  // 检查数据中是否有配置中缺失的字段，自动添加
  const existingProps = new Set<string>(configs.map((col: ColumnConfig) => col.prop));
  const allPossibleProps = [
    'function', 'id', 'competitor', 'competitorMore', 'targetYear',
    'personMonths', 'outsourceCost', 'clientGroup', 'tag',
    'developGroup', 'phase', 'fatherFunction', 'fatherFunctionId'
  ];

  // 添加缺失的字段（使用默认配置）
  allPossibleProps.forEach((prop: string) => {
    if (!existingProps.has(prop)) {
      const defaultCol = defaultColumns.find((col: ColumnConfig) => col.prop === prop);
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

// 保存列配置到config
const saveColumnConfigs = () => {
  if (!configStore.config) return;

  const newConfig = { ...configStore.config };
  newConfig.functionListColumns = columnConfigs.value;
  configStore.setConfig(newConfig);

  // 同时保存到localStorage的config-management
  try {
    const frontendConfig = localStorage.getItem('config-management');
    const parsed = frontendConfig ? JSON.parse(frontendConfig) : {};
    parsed.functionListColumns = columnConfigs.value;
    localStorage.setItem('config-management', JSON.stringify(parsed));
  } catch (e) {
    console.warn('保存列配置失败:', e);
  }
};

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

  saveColumnConfigs();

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
  (tabStore as any).setFunctionListSort(order === null ? null : prop, order);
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
  ElMessage.success('已刷新');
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
        console.log('新建功能返回的数据:', newItem);
        // 添加到前端缓存
        (functionStore as any).updateFunctionInCache(newItem);
        // 更新当前功能引用
        currentFunction.value = newItem;
        ElMessage.success(`创建成功，ID: ${newItem.id}`);
        drawerVisible.value = false;
        drawerEditMode.value = false;
        drawerIsNew.value = false;
        // 触发视图刷新
        refresh();
      } else {
        ElMessage.error(res.data.message || '创建失败');
      }
    } else {
      // 更新功能（可能是采纳操作，data 可能是完整的功能数据）
      if (!currentFunction.value?.id) {
        ElMessage.error('无法获取功能ID');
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
        console.log('📤 前端发送更新数据:', {
          id: currentFunction.value.id,
          data: data,
          author: authStore.username || undefined,
        });
        res = await dataApi.updateFunction(currentFunction.value.id, data, authStore.username || undefined);
        if (res.data.code === 200 && res.data.data) {
          const updatedItem = res.data.data;
          console.log('更新功能返回的数据:', updatedItem);
          // 更新前端缓存
          (functionStore as any).updateFunctionInCache(updatedItem);
          // 更新当前功能引用
          currentFunction.value = updatedItem;
          ElMessage.success('更新成功');
          // 退出编辑模式，保持在详情视图（不关闭抽屉）
          drawerEditMode.value = false;
          drawerIsNew.value = false;
          // 触发视图刷新
          refresh();
        } else {
          ElMessage.error(res.data.message || '更新失败');
        }
      }
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || (drawerIsNew.value ? '创建失败' : '更新失败');
    ElMessage.error(errorMessage);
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
};

// 对话框表单提交（保留兼容性）
const handleSubmit = async () => {
  try {
    // 验证必填字段
    if (!formData.value.function) {
      ElMessage.warning('请输入功能名称');
      return;
    }

    let res;
    const isNew = !formData.value.id;

    if (isNew) {
      // 新建功能
      res = await dataApi.createFunction(formData.value, authStore.username || undefined);
      if (res.data.code === 200 && res.data.data) {
        const newItem = res.data.data;
        // 添加到前端缓存
        (functionStore as any).updateFunctionInCache(newItem);
        ElMessage.success(`创建成功，ID: ${newItem.id}`);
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
        ElMessage.error(res.data.message || '创建失败');
      }
    } else {
      // 更新功能
      if (!formData.value.id) {
        ElMessage.error('无法获取功能ID');
        return;
      }
      res = await dataApi.updateFunction(formData.value.id, formData.value, authStore.username || undefined);
      if (res.data.code === 200 && res.data.data) {
        const updatedItem = res.data.data;
        // 更新前端缓存
        (functionStore as any).updateFunctionInCache(updatedItem);
        ElMessage.success('更新成功');
        dialogVisible.value = false;
        // 触发视图刷新
        refresh();
      } else {
        ElMessage.error(res.data.message || '更新失败');
      }
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '操作失败';
    ElMessage.error(errorMessage);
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
});

// 监听config变化，更新列配置
watch(() => configStore.config?.functionListColumns, () => {
  initColumnConfigs();
}, { deep: true });
</script>

<style scoped>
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

.toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  flex-shrink: 0;
  margin-bottom: 20px;
}

.table-container {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  max-height: calc(100vh - 250px);
}

.table-container :deep(.el-table) {
  width: 100%;
}

.table-container :deep(.el-table__body-wrapper) {
  overflow-y: auto;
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

.attributes-section.column-config-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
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
  padding: 8px 0;
  transition: background-color 0.2s;
  border-radius: 4px;
  padding-left: 8px;
  padding-right: 8px;
  margin: -8px -8px 8px -8px;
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
  margin-bottom: 10px;
  padding: 8px 0;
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
  gap: 10px;
}

.filter-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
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
  margin-bottom: 15px;
}

.filter-control-group-inline {
  display: flex;
  align-items: center;
  gap: 12px;
}

.filter-control-label {
  font-size: 13px;
  color: #606266;
  margin-bottom: 8px;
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

.column-config-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  overflow-y: auto;
  min-height: 0;
}

.column-config-item {
  display: flex;
  align-items: center;
  padding: 8px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  transition: all 0.2s;
  background-color: #fff;
  gap: 8px;
}

.column-config-item:hover {
  background-color: #f5f7fa;
  border-color: #c0c4cc;
}

.column-config-item.fixed-first {
  background-color: #f0f9ff;
  border-color: #b3d8ff;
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
