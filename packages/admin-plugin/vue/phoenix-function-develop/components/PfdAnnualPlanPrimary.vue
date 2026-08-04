<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue';
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';

type PfdAnnualPlanPrimaryModel = {
  sections: { filters: boolean; view: boolean; stats: boolean };
  currentYear: Ref<number>;
  status: Ref<string>;
  viewMode: Ref<'timeline' | 'list'>;
  tableWidth: Ref<number>;
  yearOptions: ComputedRef<number[]>;
};
const props = defineProps<{ model: PfdAnnualPlanPrimaryModel }>();
const { sections, currentYear, status, viewMode, tableWidth, yearOptions } = props.model;
</script>

<template>
  <PnwPrimaryPanel title="年度计划 Primary" aria-label="年度计划筛选和统计" body-scroll>
    <PnwPrimarySection v-model:expanded="sections.filters" title="筛选条件"><div class="pfd-plan-primary__fields"><el-select v-model="currentYear" placeholder="目标年份"><el-option v-for="year in yearOptions" :key="year" :label="`${year}年`" :value="year" /></el-select><el-select v-model="status" clearable placeholder="计划状态"><el-option label="未开始" value="未开始" /><el-option label="进行中" value="进行中" /><el-option label="已完成" value="已完成" /><el-option label="已取消" value="已取消" /></el-select></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.view" title="显示设置"><div class="pfd-plan-primary__fields"><el-radio-group v-model="viewMode"><el-radio-button value="timeline">时间轴</el-radio-button><el-radio-button value="list">列表</el-radio-button></el-radio-group><template v-if="viewMode === 'timeline'"><span>时间轴宽度</span><el-input-number v-model="tableWidth" :min="800" :max="5000" :step="50" controls-position="right" /></template></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.stats" title="数据统计"><p class="pfd-plan-primary__muted">当前计划数：0。读取、保存、导入及自动排列接口正在迁移。</p></PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-plan-primary__fields { display: grid; gap: 10px; padding: 8px; }.pfd-plan-primary__fields span,.pfd-plan-primary__muted { color: var(--el-text-color-secondary); font-size: 13px; }.pfd-plan-primary__muted { margin: 0; padding: 8px; line-height: 1.7; }
</style>
