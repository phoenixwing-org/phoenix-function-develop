<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue';
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';

type PfdPanoramaPrimaryModel = {
  sections: { grouping: boolean; display: boolean; stats: boolean; changes: boolean };
  rowGroupBy: Ref<string>;
  colGroupBy: Ref<string>;
  panoramaWidth: Ref<number>;
  groupOptions: readonly { value: string; label: string }[];
  items: Ref<unknown[]>;
  rows: ComputedRef<Array<string | number>>;
  columns: ComputedRef<Array<string | number>>;
  showLegend: Ref<boolean>;
  showPersonMonths: Ref<boolean>;
  showOnlyOutsource: Ref<boolean>;
  showAllPersonMonths: Ref<boolean>;
  isPersonMonthsGrouped: ComputedRef<boolean>;
  handleGroupChange: () => void;
  canEvaluationCreate: ComputedRef<boolean>;
  openBatchEvaluation: () => void;
};
const props = defineProps<{ model: PfdPanoramaPrimaryModel }>();
const { sections, rowGroupBy, colGroupBy, panoramaWidth, groupOptions, items, rows, columns, showLegend, showPersonMonths, showOnlyOutsource, showAllPersonMonths, isPersonMonthsGrouped, handleGroupChange, canEvaluationCreate, openBatchEvaluation } = props.model;
</script>

<template>
  <PnwPrimaryPanel title="全景图 Primary" aria-label="全景图分组、显示和统计" body-scroll>
    <PnwPrimarySection v-model:expanded="sections.grouping" title="分组设置"><div class="pfd-panorama-primary__fields"><el-select v-model="rowGroupBy" @change="handleGroupChange"><template #prefix>行</template><el-option v-for="option in groupOptions" :key="option.value" :label="option.label" :value="option.value" :disabled="option.value === colGroupBy" /></el-select><el-select v-model="colGroupBy" @change="handleGroupChange"><template #prefix>列</template><el-option v-for="option in groupOptions" :key="option.value" :label="option.label" :value="option.value" :disabled="option.value === rowGroupBy" /></el-select></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.display" title="显示设置"><div class="pfd-panorama-primary__fields"><span>全景图宽度</span><el-input-number v-model="panoramaWidth" :min="800" :max="5000" :step="100" controls-position="right" /><el-checkbox v-model="showPersonMonths">显示人月</el-checkbox><el-checkbox v-model="showOnlyOutsource">只显示有外包的条目</el-checkbox><el-checkbox v-if="isPersonMonthsGrouped" v-model="showAllPersonMonths">显示全部人月</el-checkbox><el-checkbox v-model="showLegend">显示图例</el-checkbox><p>截图使用浏览器本地下载；拖放分组和当前已保存功能的批量评估均已接通。</p></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.stats" title="数据统计"><dl class="pfd-panorama-primary__stats"><div><dt>总记录数</dt><dd>{{ items.length }}</dd></div><div><dt>行数</dt><dd>{{ rows.length }}</dd></div><div><dt>列数</dt><dd>{{ columns.length }}</dd></div></dl></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.changes" title="修改状态"><div class="pfd-panorama-primary__fields"><el-alert type="info" :closable="false" title="拖放分组已接通" description="具备 function:update 权限时，直接把卡片拖入目标单元格即可即时保存分组字段。批量评估从当前已保存数据创建独立评估记录；它不伪造旧版草稿撤销。" /><el-button type="primary" :disabled="!canEvaluationCreate" @click="openBatchEvaluation">批量评估</el-button><el-alert v-if="!canEvaluationCreate" type="info" :closable="false" title="需要 evaluation:create 权限才能批量评估" /><el-button type="danger" disabled>撤销已保存变更（即时保存模式不支持）</el-button></div></PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-panorama-primary__fields { display: grid; gap: 10px; padding: 8px; }.pfd-panorama-primary__fields p,.pfd-panorama-primary__fields span { margin: 0; color: var(--el-text-color-secondary); font-size: 13px; line-height: 1.7; }.pfd-panorama-primary__stats { display: grid; gap: 8px; margin: 0; padding: 8px; }.pfd-panorama-primary__stats div { display: flex; justify-content: space-between; gap: 12px; }.pfd-panorama-primary__stats dt { color: var(--el-text-color-secondary); }.pfd-panorama-primary__stats dd { margin: 0; color: var(--el-text-color-primary); font-weight: 600; }
</style>
