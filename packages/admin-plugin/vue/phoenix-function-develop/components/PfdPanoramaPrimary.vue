<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue';
import { PnwPrimaryPanel, PnwPrimarySection } from 'phoenix-wing';

type PfdPanoramaPrimaryModel = {
  sections: { grouping: boolean; display: boolean; stats: boolean };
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
};
const props = defineProps<{ model: PfdPanoramaPrimaryModel }>();
const { sections, rowGroupBy, colGroupBy, panoramaWidth, groupOptions, items, rows, columns, showLegend, showPersonMonths, showOnlyOutsource, showAllPersonMonths, isPersonMonthsGrouped, handleGroupChange } = props.model;
</script>

<template>
  <PnwPrimaryPanel title="全景图 Primary" aria-label="全景图分组、显示和统计" body-scroll>
    <PnwPrimarySection v-model:expanded="sections.grouping" title="分组设置"><div class="pfd-panorama-primary__fields"><el-select v-model="rowGroupBy" @change="handleGroupChange"><template #prefix>行</template><el-option v-for="option in groupOptions" :key="option.value" :label="option.label" :value="option.value" :disabled="option.value === colGroupBy" /></el-select><el-select v-model="colGroupBy" @change="handleGroupChange"><template #prefix>列</template><el-option v-for="option in groupOptions" :key="option.value" :label="option.label" :value="option.value" :disabled="option.value === rowGroupBy" /></el-select></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.display" title="显示设置"><div class="pfd-panorama-primary__fields"><span>全景图宽度</span><el-input-number v-model="panoramaWidth" :min="800" :max="5000" :step="100" controls-position="right" /><el-checkbox v-model="showPersonMonths">显示人月</el-checkbox><el-checkbox v-model="showOnlyOutsource">只显示有外包的条目</el-checkbox><el-checkbox v-if="isPersonMonthsGrouped" v-model="showAllPersonMonths">显示全部人月</el-checkbox><el-checkbox v-model="showLegend">显示图例</el-checkbox><p>截图、拖放与批量评估将在写入能力接通后开放。</p></div></PnwPrimarySection>
    <PnwPrimarySection v-model:expanded="sections.stats" title="数据统计"><dl class="pfd-panorama-primary__stats"><div><dt>总记录数</dt><dd>{{ items.length }}</dd></div><div><dt>行数</dt><dd>{{ rows.length }}</dd></div><div><dt>列数</dt><dd>{{ columns.length }}</dd></div></dl></PnwPrimarySection>
  </PnwPrimaryPanel>
</template>

<style scoped>
.pfd-panorama-primary__fields { display: grid; gap: 10px; padding: 8px; }.pfd-panorama-primary__fields p,.pfd-panorama-primary__fields span { margin: 0; color: var(--el-text-color-secondary); font-size: 13px; line-height: 1.7; }.pfd-panorama-primary__stats { display: grid; gap: 8px; margin: 0; padding: 8px; }.pfd-panorama-primary__stats div { display: flex; justify-content: space-between; gap: 12px; }.pfd-panorama-primary__stats dt { color: var(--el-text-color-secondary); }.pfd-panorama-primary__stats dd { margin: 0; color: var(--el-text-color-primary); font-weight: 600; }
</style>
