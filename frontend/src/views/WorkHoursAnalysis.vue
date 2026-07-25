<template>
  <PhoenixPage title="工时分析" pfd-primary-id="work-hours" :attributes-expanded="controller.attributesExpanded.value" :attributes-width="320"
    config-key="work-hours-analysis" @update:attributes-expanded="controller.attributesExpanded.value = $event">
    <template #titleCenter>
      <div class="sub-tabs-header">
        <el-button-group>
          <el-button size="small" :type="controller.activeSubTab.value === 'import' ? 'primary' : ''"
            @click="controller.activeSubTab.value = 'import'">
            数据导入
          </el-button>
          <el-button size="small" :type="controller.activeSubTab.value === 'list' ? 'primary' : ''"
            @click="controller.activeSubTab.value = 'list'">
            数据列表
          </el-button>
          <el-button size="small" :type="controller.activeSubTab.value === 'chart' ? 'primary' : ''"
            @click="controller.activeSubTab.value = 'chart'">
            图表分析
          </el-button>
        </el-button-group>
      </div>
    </template>
    <template #titleActions>
      <div v-if="controller.activeSubTab.value === 'chart'" class="chart-type-selector work-hours-header-chart-types">
        <el-radio-group v-model="controller.chartType.value" size="small" aria-label="主图表类型"
          @change="() => controller.updateChart()">
          <el-radio-button value="line">折线图</el-radio-button>
          <el-radio-button value="bar">柱状图</el-radio-button>
          <el-radio-button value="scatter">散点图</el-radio-button>
          <el-radio-button value="pie">饼图</el-radio-button>
          <el-radio-button value="radar">雷达图</el-radio-button>
        </el-radio-group>
      </div>
      <el-button size="small" type="danger" :icon="Delete" @click="controller.handleClearAll"
        v-if="controller.filteredRecords.value.length > 0">
        清空所有
      </el-button>
    </template>

    <template #main>
      <div class="work-hours-analysis">
        <!-- 子 Tab 内容 -->
        <div v-if="controller.activeSubTab.value === 'import'" class="sub-tab-content">
          <div class="import-section">
            <el-card>
              <template #header>
                <div class="card-header">
                  <span>导入工时数据</span>
                </div>
              </template>

              <div class="import-content">
                <el-alert title="Excel 文件格式说明" type="info" :closable="false" show-icon style="margin-bottom: 20px;">
                  <template #default>
                    <p>Excel 文件应包含以下列：</p>
                    <ul style="margin: 10px 0; padding-left: 20px;">
                      <li><strong>month</strong> 或 <strong>workDate</strong>：工作日期（格式：YYYY年M月 或 YYYY年M月D日）</li>
                      <li><strong>name</strong> 或 <strong>userName</strong>：用户名</li>
                      <li><strong>hours</strong>：工时（小时）</li>
                      <li><strong>functionId</strong>（可选）：功能ID，0表示未指定</li>
                    </ul>
                  </template>
                </el-alert>

                <el-button type="primary" size="large" :icon="Upload" @click="controller.handleImport"
                  style="width: 100%;">
                  选择 Excel 文件
                </el-button>

                <div v-if="workHoursStore.records.length > 0" class="import-stats" style="margin-top: 20px;">
                  <el-statistic title="已导入记录数" :value="workHoursStore.records.length" />
                </div>

                <!-- 导入日志 -->
                <div v-if="controller.importLogs.value.length > 0" class="import-logs" style="margin-top: 20px;">
                  <el-card>
                    <template #header>
                      <div class="card-header">
                        <span>导入日志</span>
                      </div>
                    </template>
                    <el-scrollbar height="200px">
                      <pre class="log-content">{{ controller.importLogs.value.join('\n') }}</pre>
                    </el-scrollbar>
                  </el-card>
                </div>
              </div>
            </el-card>
          </div>
        </div>

        <div v-if="controller.activeSubTab.value === 'list'" class="sub-tab-content">
          <div class="list-section">
            <el-card>
              <template #header>
                <div class="card-header">
                  <span>工时记录列表</span>
                  <span class="record-count">共 {{ controller.filteredRecords.value.length }} 条</span>
                </div>
              </template>

              <el-table :data="controller.filteredRecords.value" border stripe style="width: 100%"
                :default-sort="{ prop: 'workDate', order: 'descending' }">
                <el-table-column type="selection" width="55" />
                <el-table-column 
                  prop="workDate" 
                  label="日期" 
                  width="150" 
                  sortable 
                  :sort-method="(a: any, b: any) => {
                    return controller.sortByDate(a, b);
                  }"
                />
                <el-table-column prop="userName" label="姓名" width="120" sortable />
                    <el-table-column prop="hours" label="工时（小时）" width="120" sortable align="right">
                      <template #default="{ row }">
                        <span style="font-weight: bold; color: #409EFF;">{{ row.hours.toFixed(1) }}</span>
                      </template>
                    </el-table-column>
                <el-table-column prop="functionId" label="功能ID" width="100" sortable align="center">
                  <template #default="{ row }">
                    <el-tag v-if="row.functionId === 0" type="info" size="small">未指定</el-tag>
                    <span v-else>{{ row.functionId }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100" fixed="right">
                  <template #default="{ $index }">
                    <el-button type="danger" size="small" :icon="Delete"
                      @click="controller.handleDeleteRecords([$index])">
                      删除
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </div>
        </div>

        <div v-if="controller.activeSubTab.value === 'chart'" class="sub-tab-content">
          <div class="chart-section">
            <el-card class="main-chart-card" aria-label="工时趋势分析">
              <div 
                :ref="(el) => controller.chartRef.value = el as HTMLDivElement" 
                style="width: 100%; height: 500px; cursor: pointer;" 
                :title="controller.currentHoveredUser.value ? `当前曲线：${controller.currentHoveredUser.value}（点击可切换到该用户的详细图表）` : '点击曲线可切换到该用户的详细图表'">
              </div>
              <!-- 饼图和雷达图时间范围滑块 -->
              <div v-if="(controller.chartType.value === 'pie' || controller.chartType.value === 'radar') && controller.monthlyStatistics.value.months.length > 0" 
                style="padding: 10px 20px; border-top: 1px solid #ebeef5;">
                <div style="margin-bottom: 8px; font-size: 12px; color: #909399;">
                  时间范围筛选：
                  <span style="color: #409EFF;">
                    {{ controller.formatTimeRange(
                      controller.monthlyStatistics.value.months,
                      workHoursStore.mainChartTimeRange.start,
                      workHoursStore.mainChartTimeRange.end
                    ) }}
                  </span>
                </div>
                <el-slider
                  v-model="mainRadarTimeRange"
                  :min="0"
                  :max="100"
                  range
                  :step="1"
                  :format-tooltip="(val: number) => controller.formatSliderTooltip(val)"
                  @change="controller.handleRadarTimeRangeChange"
                  style="margin: 0;"
                />
              </div>
            </el-card>
            
            <!-- 单人图表 -->
            <el-card style="margin-top: 20px;">
              <template #header>
                <div class="card-header">
                  <span>单人详细分析</span>
                  <div style="display: flex; align-items: center; gap: 20px;">
                    <div class="user-controls">
                      <el-button-group>
                        <el-button :icon="ArrowLeft" @click="controller.handlePreviousUser" 
                          :disabled="controller.userNames.value.length === 0" 
                          title="上一个用户">
                        </el-button>
                        <el-select
                          v-model="controller.selectedUserForDetail.value"
                          placeholder="选择用户查看详细数据"
                          clearable
                          style="width: 200px;"
                        >
                          <el-option
                            v-for="name in controller.userNames.value"
                            :key="name"
                            :label="name"
                            :value="name"
                          />
                        </el-select>
                        <el-button :icon="ArrowRight" @click="controller.handleNextUser"
                          :disabled="controller.userNames.value.length === 0"
                          title="下一个用户">
                        </el-button>
                      </el-button-group>
                    </div>
                    <div class="chart-type-selector">
                      <el-radio-group v-model="controller.detailChartType.value" size="small" @change="() => controller.updateDetailChart()">
                        <el-radio-button value="line">折线图</el-radio-button>
                        <el-radio-button value="bar">柱状图</el-radio-button>
                        <el-radio-button value="radar">雷达图</el-radio-button>
                      </el-radio-group>
                    </div>
                  </div>
                </div>
              </template>
              
              <div :ref="(el) => controller.detailChartRef.value = el as HTMLDivElement" style="width: 100%; height: 400px;">
              </div>
              <!-- 单人图雷达图时间范围滑块 -->
              <div v-if="controller.detailChartType.value === 'radar' && controller.monthlyStatistics.value.months.length > 0" 
                style="padding: 10px 20px; border-top: 1px solid #ebeef5;">
                <div style="margin-bottom: 8px; font-size: 12px; color: #909399;">
                  时间范围筛选：
                  <span style="color: #409EFF;">
                    {{ controller.formatTimeRange(
                      controller.monthlyStatistics.value.months,
                      workHoursStore.detailChartTimeRange.start,
                      workHoursStore.detailChartTimeRange.end
                    ) }}
                  </span>
                </div>
                <el-slider
                  v-model="detailRadarTimeRange"
                  :min="0"
                  :max="100"
                  range
                  :step="1"
                  :format-tooltip="(val: number) => controller.formatSliderTooltip(val)"
                  @change="controller.handleDetailRadarTimeRangeChange"
                  style="margin: 0;"
                />
              </div>
            </el-card>
          </div>
        </div>
      </div>
    </template>

    <template #attributes>
      <div class="attributes-panel">
        <h3>筛选条件</h3>

        <div class="filter-control-group">
          <div class="filter-control-label">用户：</div>
          <el-select v-model="controller.selectedUserNames.value" multiple placeholder="选择用户"
            class="filter-select" clearable>
            <el-option v-for="name in controller.userNames.value" :key="name" :label="name" :value="name" />
          </el-select>
        </div>

        <div class="filter-control-group">
          <div class="filter-control-label">功能 ID：</div>
          <div class="pfd-primary-field-control pfd-work-hours-primary-control">
            <el-select v-model="controller.selectedFunctionIds.value" multiple placeholder="选择功能ID"
              class="filter-select" clearable>
              <el-option v-for="id in controller.functionIds.value" :key="id"
                :label="controller.getFunctionDisplayText(id)" :value="id" />
            </el-select>
            <el-button type="primary" size="small" text aria-label="显示功能 ID 列表"
              @click="controller.showFunctionIdsDialog.value = true">
              列表
            </el-button>
          </div>
        </div>

        <div class="filter-control-group">
          <div class="filter-control-label">月份：</div>
          <el-select v-model="controller.selectedMonths.value" multiple placeholder="选择月份"
            class="filter-select" clearable>
            <el-option v-for="month in controller.months.value" :key="month" :label="month" :value="month" />
          </el-select>
        </div>

        <el-divider />

        <div class="stat-section">
          <h3>统计信息</h3>
          <div class="stat-item">
            <span class="stat-label">总记录数：</span>
            <span class="stat-value">{{ workHoursStore.records.length }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">筛选后记录数：</span>
            <span class="stat-value">{{ controller.filteredRecords.value.length }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">总工时：</span>
            <span class="stat-value">
              {{controller.filteredRecords.value.reduce((sum, r) => sum + r.hours, 0).toFixed(1)}} 小时
            </span>
          </div>
          <div class="stat-item">
            <span class="stat-label">用户数：</span>
            <span class="stat-value">{{ controller.userNames.value.length }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">月份数：</span>
            <span class="stat-value">{{ controller.months.value.length }}</span>
          </div>
        </div>
      </div>
    </template>
  </PhoenixPage>

  <!-- 文件上传隐藏input -->
  <input :ref="(el) => controller.fileInput.value = el as HTMLInputElement" type="file" accept=".xlsx,.xls"
    style="display: none" @change="controller.handleFileChange" />

  <!-- 功能ID列表对话框 -->
  <el-dialog v-model="controller.showFunctionIdsDialog.value" title="功能ID列表" width="500px">
    <div style="max-height: 400px; overflow-y: auto;">
      <el-table :data="controller.functionIds.value.map(id => ({ id, displayText: controller.getFunctionDisplayText(id) }))" border stripe style="width: 100%">
        <el-table-column prop="displayText" label="功能ID" width="300" align="left">
          <template #default="{ row }">
            <span>{{ row.displayText }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="controller.handleSelectFunctionId(row.id)">
              选择
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <div v-if="controller.functionIds.value.length === 0" style="text-align: center; padding: 20px; color: #909399;">
        暂无功能ID数据
      </div>
    </div>
    <template #footer>
      <el-button @click="controller.showFunctionIdsDialog.value = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { Upload, Delete, ArrowLeft, ArrowRight } from '@element-plus/icons-vue';
import PhoenixPage from '../components/PhoenixPage.vue';
import { WorkHoursAnalysisController } from './WorkHoursAnalysisController';
import { useWorkHoursStore } from '../stores/workHoursStore';

const workHoursStore = useWorkHoursStore();

// 实例化 Controller
const controller = new WorkHoursAnalysisController();

// 主图表雷达图时间范围滑块的值（用于双向绑定）
const mainRadarTimeRange = ref([workHoursStore.mainChartTimeRange.start, workHoursStore.mainChartTimeRange.end]);

// 单人图表雷达图时间范围滑块的值（用于双向绑定）
const detailRadarTimeRange = ref([workHoursStore.detailChartTimeRange.start, workHoursStore.detailChartTimeRange.end]);

// 同步 store 的值到 ref
watch(() => workHoursStore.mainChartTimeRange, (newVal) => {
  mainRadarTimeRange.value = [newVal.start, newVal.end];
}, { deep: true });

watch(() => workHoursStore.detailChartTimeRange, (newVal) => {
  detailRadarTimeRange.value = [newVal.start, newVal.end];
}, { deep: true });

// 初始化生命周期
let cleanup: (() => void) | undefined;
onMounted(() => {
  cleanup = controller.initializeLifecycle();
});

onUnmounted(() => {
  if (cleanup) {
    cleanup();
  }
});
</script>

<style scoped>
@import './WorkHoursAnalysis.css';
</style>
