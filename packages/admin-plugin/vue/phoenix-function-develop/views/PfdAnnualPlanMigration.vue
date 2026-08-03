<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <PnwPageLayout title="年度计划">
    <template #actions>
      <div class="pfd-plan-year-selector">
        <el-button @click="currentYear--" title="上一年">‹</el-button>
        <el-select v-model="currentYear" class="pfd-plan-year"><el-option v-for="year in yearOptions" :key="year" :label="`${year}年`" :value="year" /></el-select>
        <el-button @click="currentYear++" title="下一年">›</el-button>
      </div>
      <el-select v-model="status" placeholder="计划状态" clearable class="pfd-plan-status"><el-option label="未开始" value="未开始" /><el-option label="进行中" value="进行中" /><el-option label="已完成" value="已完成" /><el-option label="已取消" value="已取消" /></el-select>
      <el-button-group><el-button :type="viewMode === 'timeline' ? 'primary' : 'default'" @click="viewMode = 'timeline'">时间轴</el-button><el-button :type="viewMode === 'list' ? 'primary' : 'default'" @click="viewMode = 'list'">列表</el-button></el-button-group>
      <el-tooltip content="计划写入接口将在后续能力簇迁移中接通"><el-button disabled>导入计划</el-button></el-tooltip>
      <el-tooltip content="计划写入接口将在后续能力簇迁移中接通"><el-button disabled>自动排列</el-button></el-tooltip>
      <el-tooltip content="计划写入接口将在后续能力簇迁移中接通"><el-button type="primary" disabled>添加计划</el-button></el-tooltip>
    </template>

    <main class="pfd-plan" :aria-label="`${currentYear}年度计划`">
      <section v-if="viewMode === 'timeline'" class="pfd-plan-timeline">
        <table class="pfd-plan-table"><thead><tr><th class="pfd-plan-name-header">计划名称</th><th><div class="pfd-plan-months"><div v-for="month in months" :key="month" class="pfd-plan-month"><span>{{ month }}月</span><i /><i /></div></div></th></tr></thead><tbody><tr><td colspan="2"><el-empty description="暂无计划，计划读取接口迁移中" /></td></tr></tbody></table>
      </section>
      <section v-else class="pfd-plan-list"><el-table :data="[]" empty-text="暂无计划，计划读取接口迁移中"><el-table-column prop="name" label="计划名称" min-width="220" /><el-table-column prop="startDate" label="开始时间" width="130" /><el-table-column prop="endDate" label="结束时间" width="130" /><el-table-column prop="status" label="状态" width="110" /><el-table-column prop="functionName" label="关联功能" min-width="160" /><el-table-column prop="remark" label="备注" min-width="200" /></el-table></section>
      <footer class="pfd-plan-status"><el-tag size="small" type="info">读取、保存、导入和自动排列正在迁移</el-tag><span>当前：{{ currentYear }}年{{ status ? ` · ${status}` : '' }}</span></footer>
    </main>
  </PnwPageLayout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { PnwPageLayout } from 'phoenix-wing';

const currentYear = ref(new Date().getFullYear());
const status = ref('');
const viewMode = ref<'timeline' | 'list'>('timeline');
const yearOptions = computed(() => Array.from({ length: 8 }, (_, index) => new Date().getFullYear() - 2 + index));
const months = Array.from({ length: 12 }, (_, index) => index + 1);
</script>

<style scoped>
.pfd-plan { height: 100%; overflow: auto; }.pfd-plan-year-selector { display: inline-flex; align-items: center; gap: 4px; }.pfd-plan-year,.pfd-plan-status { width: 120px; }
.pfd-plan-timeline { min-width: 760px; border: 1px solid var(--el-border-color); }.pfd-plan-table { width: 100%; border-collapse: collapse; }.pfd-plan-table th,.pfd-plan-table td { border: 1px solid var(--el-border-color); }.pfd-plan-name-header { width: 220px; padding: 14px; text-align: left; background: var(--el-fill-color-light); }.pfd-plan-months { display: grid; grid-template-columns: repeat(12, 1fr); }.pfd-plan-month { min-height: 54px; padding: 8px; border-right: 1px solid var(--el-border-color); color: var(--el-text-color-regular); text-align: center; }.pfd-plan-month:last-child { border-right: 0; }.pfd-plan-month i { display: inline-block; width: 33%; height: 18px; border-right: 1px dashed var(--el-border-color); }
.pfd-plan-list { min-width: 680px; }.pfd-plan-status { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-top: 12px; color: var(--el-text-color-secondary); }
@media (max-width: 720px) { .pfd-plan { overflow-x: auto; }.pfd-plan-year-selector,.pfd-plan-year,.pfd-plan-status { width: 100%; } }
</style>
