<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue';
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';

type PfdFunctionListPrimaryModel = {
  primarySections: { filters: boolean; stats: boolean; columns: boolean };
  filters: Ref<any>;
  searchKeyword: Ref<string>;
  selectedIds: Ref<number[]>;
  functionStore: { functionList: unknown[] };
  tableData: ComputedRef<unknown[]>;
  yearOptions: ComputedRef<number[]>;
  tagOptions: ComputedRef<Array<{ value: string; label: string }>>;
  phaseOptions: ComputedRef<Array<{ value: string; label: string }>>;
  developGroupOptions: ComputedRef<Array<{ value: string; label: string }>>;
  hasActiveFilters: ComputedRef<boolean>;
  handleFilterChange: () => void;
  handleOutsourceFilterChange: (values: Array<boolean | string | number>) => void;
  handleEvaluatedFilterChange: (values: Array<boolean | string | number>) => void;
  handleRequirementFilterChange: (values: Array<boolean | string | number>) => void;
};

const props = defineProps<{ model: PfdFunctionListPrimaryModel }>();
const {
  primarySections,
  filters,
  searchKeyword,
  selectedIds,
  functionStore,
  tableData,
  yearOptions,
  tagOptions,
  phaseOptions,
  developGroupOptions,
  hasActiveFilters,
  handleFilterChange,
  handleOutsourceFilterChange,
  handleEvaluatedFilterChange,
  handleRequirementFilterChange,
} = props.model;
</script>

<template>
  <PnwPrimaryPanel title="功能列表 Primary" aria-label="功能列表筛选和统计" body-scroll>
    <PnwPrimarySection v-model:expanded="primarySections.filters" title="筛选条件">
      <div class="pfd-primary-section-content">
        <div class="filter-control-group filter-control-group-inline">
          <div class="filter-control-label">外包：</div>
          <el-checkbox-group v-model="filters.hasOutsource" @change="handleOutsourceFilterChange">
            <el-checkbox :value="true">有费用</el-checkbox>
            <el-checkbox :value="false">无费用</el-checkbox>
          </el-checkbox-group>
        </div>

        <div class="filter-control-group filter-control-group-inline">
          <div class="filter-control-label">评估：</div>
          <el-checkbox-group v-model="filters.hasEvaluated" @change="handleEvaluatedFilterChange">
            <el-checkbox :value="true">已评估</el-checkbox>
            <el-checkbox :value="false">未评估</el-checkbox>
          </el-checkbox-group>
        </div>

        <div class="filter-control-group filter-control-group-inline">
          <div class="filter-control-label">需求：</div>
          <el-checkbox-group v-model="filters.hasRequirement" @change="handleRequirementFilterChange">
            <el-checkbox :value="true">有需求</el-checkbox>
            <el-checkbox :value="false">无需求</el-checkbox>
          </el-checkbox-group>
        </div>

        <div class="filter-control-group filter-control-group-inline">
          <div class="filter-control-label">年份：</div>
          <el-select v-model="filters.targetYears" multiple placeholder="选择年份" clearable
            @change="handleFilterChange" class="filter-select">
            <el-option v-for="year in yearOptions" :key="year" :label="year" :value="year" />
          </el-select>
        </div>

        <div class="filter-control-group filter-control-group-inline">
          <div class="filter-control-label">类型：</div>
          <el-select v-model="filters.tags" multiple placeholder="选择类型" clearable @change="handleFilterChange"
            class="filter-select">
            <el-option v-for="tag in tagOptions" :key="tag.value" :label="tag.label" :value="tag.value" />
          </el-select>
        </div>

        <div class="filter-control-group filter-control-group-inline">
          <div class="filter-control-label">阶段：</div>
          <el-select v-model="filters.phases" multiple placeholder="选择阶段" clearable @change="handleFilterChange"
            class="filter-select">
            <el-option v-for="phase in phaseOptions" :key="phase.value" :label="phase.label" :value="phase.value" />
          </el-select>
        </div>

        <div class="filter-control-group filter-control-group-inline">
          <div class="filter-control-label">开发分组：</div>
          <el-select v-model="filters.developGroups" multiple placeholder="选择开发分组" clearable
            @change="handleFilterChange" class="filter-select">
            <el-option v-for="group in developGroupOptions" :key="group.value" :label="group.label" :value="group.value" />
          </el-select>
        </div>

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
            <span class="pfd-primary-muted">暂无筛选条件</span>
          </div>
        </div>
      </div>
    </PnwPrimarySection>

    <PnwPrimarySection v-model:expanded="primarySections.stats" title="数据统计">
      <div class="pfd-primary-section-content">
        <div class="stat-item"><span class="stat-label">总记录数：</span><span class="stat-value">{{ functionStore.functionList.length }}</span></div>
        <div class="stat-item"><span class="stat-label">当前显示：</span><span class="stat-value">{{ tableData.length }}</span></div>
        <div class="stat-item"><span class="stat-label">已选中：</span><span class="stat-value">{{ selectedIds.length }}</span></div>
      </div>
    </PnwPrimarySection>

    <PnwPrimarySection v-model:expanded="primarySections.columns" title="列显示配置">
      <div class="pfd-primary-section-content">
        <el-alert type="info" :closable="false" show-icon>
          <template #default>
            <div style="line-height: 1.6;">
              <p>列显示和排序配置可在"配置管理"页面进行设置。</p>
              <p class="pfd-primary-hint">• 可在列标题拖拽调整列顺序<br />• 点击列标题可进行排序</p>
            </div>
          </template>
        </el-alert>
      </div>
    </PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-primary-section-content { padding: 8px; }
.stat-item { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1px; padding: 2px 0; }
.stat-label, .filter-label, .filter-control-label { font-size: 13px; color: var(--el-text-color-regular); }
.stat-value { font-size: 13px; font-weight: 500; color: var(--el-text-color-primary); }
.filter-info { display: flex; flex-direction: column; gap: 5px; }
.filter-item { display: flex; align-items: center; justify-content: space-between; padding: 3px 0; }
.no-filter { padding: 8px 0; text-align: center; }
.filter-control-group { margin-bottom: 5px; }
.filter-control-group-inline { display: flex; align-items: center; gap: 12px; }
.filter-control-label { margin-bottom: 4px; font-weight: 500; flex-shrink: 0; }
.filter-control-group-inline .filter-control-label { margin-bottom: 0; }
.filter-control-group :deep(.el-checkbox-group) { display: flex; flex-direction: column; gap: 8px; }
.filter-control-group-inline :deep(.el-checkbox-group) { flex-direction: row; gap: 12px; }
.filter-control-group :deep(.el-checkbox) { margin-right: 0; }
.filter-select { flex: 1; min-width: 0; width: auto; }
.filter-control-group-inline :deep(.el-select) { flex: 1; min-width: 0; }
.pfd-primary-muted, .pfd-primary-hint { color: var(--el-text-color-secondary); font-size: 12px; }
.pfd-primary-hint { margin-top: 8px; }
</style>
