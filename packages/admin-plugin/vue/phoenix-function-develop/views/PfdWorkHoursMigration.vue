<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <PnwPageLayout title="工时分析">
    <template #actions>
      <el-button
        type="danger"
        :icon="Delete"
        disabled
        title="清空工时数据迁移中"
      >
        清空所有
      </el-button>
    </template>

    <div class="pfd-work-hours">
      <section class="pfd-work-hours-tabs" aria-label="工时分析视图">
        <el-button-group>
          <el-button :type="activeSubTab === 'import' ? 'primary' : ''" @click="activeSubTab = 'import'">
            数据导入
          </el-button>
          <el-button :type="activeSubTab === 'list' ? 'primary' : ''" @click="activeSubTab = 'list'">
            数据列表
          </el-button>
          <el-button :type="activeSubTab === 'chart' ? 'primary' : ''" @click="activeSubTab = 'chart'">
            图表分析
          </el-button>
        </el-button-group>

        <el-radio-group v-if="activeSubTab === 'chart'" v-model="chartType" size="small" aria-label="主图表类型">
          <el-radio-button value="line">折线图</el-radio-button>
          <el-radio-button value="bar">柱状图</el-radio-button>
          <el-radio-button value="scatter">散点图</el-radio-button>
          <el-radio-button value="pie">饼图</el-radio-button>
          <el-radio-button value="radar">雷达图</el-radio-button>
        </el-radio-group>
      </section>

      <section v-if="activeSubTab === 'import'" class="pfd-work-hours-section">
        <el-card>
          <template #header><div class="pfd-card-header"><span>导入工时数据</span></div></template>
          <el-alert type="info" :closable="false" show-icon>
            <template #title>Excel 文件格式说明</template>
            <p>Excel 文件应包含：<strong>month/workDate</strong>、<strong>name/userName</strong>、<strong>hours</strong>；<strong>functionId</strong> 可选。</p>
          </el-alert>
          <el-button class="pfd-import-action" type="primary" size="large" :icon="Upload" disabled>
            选择 Excel 文件（迁移中）
          </el-button>
          <div class="pfd-import-preview">
            <el-empty description="工时导入预览等待独立数据模型、文件读取与权限契约" :image-size="72" />
          </div>
        </el-card>
      </section>

      <section v-else-if="activeSubTab === 'list'" class="pfd-work-hours-section">
        <el-card>
          <template #header>
            <div class="pfd-card-header">
              <span>工时记录列表</span>
              <span class="pfd-record-count">共 {{ filteredRecords.length }} 条</span>
            </div>
          </template>
          <el-table :data="filteredRecords" border stripe style="width: 100%" empty-text="工时读取接口迁移中">
            <el-table-column prop="workDate" label="日期" min-width="150" sortable />
            <el-table-column prop="userName" label="姓名" min-width="120" sortable />
            <el-table-column prop="hours" label="工时（小时）" min-width="120" sortable align="right">
              <template #default="{ row }"><span class="pfd-hours-value">{{ row.hours.toFixed(1) }}</span></template>
            </el-table-column>
            <el-table-column label="功能 ID" min-width="100" align="center"><template #default><el-tag type="info" size="small">待读取</el-tag></template></el-table-column>
            <el-table-column label="操作" width="100" fixed="right"><template #default><el-button type="danger" size="small" :icon="Delete" disabled>删除</el-button></template></el-table-column>
          </el-table>
        </el-card>
      </section>

      <section v-else class="pfd-work-hours-section pfd-chart-section">
        <el-card class="pfd-main-chart-card">
          <template #header><div class="pfd-card-header"><span>工时趋势分析</span><span class="pfd-chart-range">{{ chartTimeRange }}</span></div></template>
          <div class="pfd-chart-canvas" role="img" aria-label="工时趋势图表">
            <el-empty description="工时读取接口迁移中；图表将在取得只读数据后按 Legacy 算法生成" :image-size="72" />
          </div>
          <div v-if="chartType === 'pie' || chartType === 'radar'" class="pfd-time-range">
            <span>时间范围筛选：{{ chartTimeRange || '暂无月份' }}</span>
            <el-slider v-model="mainRange" range :min="0" :max="100" :step="1" disabled />
          </div>
        </el-card>

        <el-card>
          <template #header>
            <div class="pfd-card-header pfd-detail-header">
              <span>单人详细分析</span>
              <div class="pfd-detail-controls">
                <el-button-group><el-button :icon="ArrowLeft" disabled /><el-select placeholder="选择用户查看详细数据" disabled><el-option v-for="name in users" :key="name" :label="name" :value="name" /></el-select><el-button :icon="ArrowRight" disabled /></el-button-group>
                <el-radio-group v-model="detailChartType" size="small"><el-radio-button value="line">折线图</el-radio-button><el-radio-button value="bar">柱状图</el-radio-button><el-radio-button value="radar">雷达图</el-radio-button></el-radio-group>
              </div>
            </div>
          </template>
          <div class="pfd-chart-canvas" role="img" aria-label="单人工时详细图表">
            <el-empty description="选择用户与详情图表将在工时只读接口完成后开放" :image-size="72" />
          </div>
          <div v-if="detailChartType === 'radar'" class="pfd-time-range">
            <span>时间范围筛选：{{ chartTimeRange || '暂无月份' }}</span>
            <el-slider v-model="detailRange" range :min="0" :max="100" :step="1" disabled />
          </div>
        </el-card>
      </section>

      <el-alert class="pfd-migration-boundary" type="warning" :closable="false" show-icon>
        当前仅恢复 Legacy 页面布局、工具栏、表格与图表交互壳；不读取 localStorage，不直连 Excel，不调用未定义 API，也不提供导入、删除或清空的假成功。
      </el-alert>
    </div>
  </PnwPageLayout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ArrowLeft, ArrowRight, Delete, Upload } from '@element-plus/icons-vue';
import { PnwPageLayout } from 'phoenix-wing';
import {
  pfdAggregateWorkHoursByMonth,
  pfdFormatWorkHoursTimeRange,
  type PfdWorkHoursRecord,
} from '../domain/PfdWorkHoursAnalysis';
import {
  pfdBuildWorkHoursDetailRadarStatistics,
  pfdBuildWorkHoursMonthlyChartStatistics,
  type PfdWorkHoursMainChartType,
} from '../domain/PfdWorkHoursChartStatistics';

type PfdWorkHoursSubTab = 'import' | 'list' | 'chart';
type PfdWorkHoursDetailChartType = 'line' | 'bar' | 'radar';

const activeSubTab = ref<PfdWorkHoursSubTab>('import');
const chartType = ref<PfdWorkHoursMainChartType>('line');
const detailChartType = ref<PfdWorkHoursDetailChartType>('line');
const mainRange = ref<[number, number]>([0, 100]);
const detailRange = ref<[number, number]>([0, 100]);

// 工时归属和只读 API 尚未冻结；严禁回退到 Legacy localStorage 作为 Admin 数据源。
const records = ref<readonly PfdWorkHoursRecord[]>([]);
const filteredRecords = computed(() => records.value);
const aggregation = computed(() => pfdAggregateWorkHoursByMonth(filteredRecords.value));
const users = computed(() => aggregation.value.users);
const chartStatistics = computed(() => pfdBuildWorkHoursMonthlyChartStatistics(
  filteredRecords.value,
  chartType.value,
  { start: mainRange.value[0], end: mainRange.value[1] },
));
const detailRadarStatistics = computed(() => pfdBuildWorkHoursDetailRadarStatistics(
  chartStatistics.value.months,
  [],
  { start: detailRange.value[0], end: detailRange.value[1] },
));
const chartTimeRange = computed(() => pfdFormatWorkHoursTimeRange(
  detailRadarStatistics.value.filteredMonths,
  mainRange.value[0],
  mainRange.value[1],
));
</script>

<style scoped>
.pfd-work-hours { min-height: 100%; overflow: auto; }
.pfd-work-hours-tabs { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 0 12px; flex-wrap: wrap; }
.pfd-work-hours-section :deep(.el-card) { margin-bottom: 12px; }
.pfd-work-hours-section :deep(.el-card__header) { padding: 12px 16px; }
.pfd-work-hours-section :deep(.el-card__body) { padding: 16px; }
.pfd-card-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.pfd-record-count,.pfd-chart-range { color: var(--el-text-color-secondary); font-size: 13px; }
.pfd-import-action { width: 100%; margin-top: 16px; }
.pfd-import-preview { margin-top: 12px; border-top: 1px solid var(--el-border-color-lighter); }
.pfd-hours-value { color: var(--el-color-primary); font-weight: 700; }
.pfd-chart-canvas { display: grid; min-height: 400px; place-items: center; border: 1px dashed var(--el-border-color); background: var(--el-fill-color-lighter); }
.pfd-time-range { display: grid; gap: 8px; padding: 10px 20px; border-top: 1px solid var(--el-border-color-lighter); color: var(--el-text-color-secondary); font-size: 12px; }
.pfd-detail-controls { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.pfd-detail-controls :deep(.el-select) { width: 200px; }
.pfd-migration-boundary { margin-top: 12px; }
@media (max-width: 720px) {
  .pfd-work-hours-tabs,.pfd-card-header,.pfd-detail-header { align-items: flex-start; flex-direction: column; }
  .pfd-detail-controls { width: 100%; }
  .pfd-detail-controls :deep(.el-select) { width: min(200px, 100%); }
  .pfd-chart-canvas { min-height: 280px; }
}
</style>
