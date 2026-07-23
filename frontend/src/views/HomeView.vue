<template>
  <div class="home-view">
    <PfdAppToolbar
      v-model:active-ribbon-tab="activeRibbonTab"
      :title="systemTitle"
      :ribbon-tabs="pfdRibbonTabs"
      :workbench-tabs="pfdWorkbenchTabs"
      :active-workbench-tab="activeTab"
      :user-label="pfdUserLabel"
      @select-workbench-tab="handleTabClick"
      @close-workbench-tab="handleHeaderTabClose"
      @close-all-workbench-tabs="handleCloseAllTabs"
      @logout="handleLogout"
    />

    <PfdRibbonPanel
      v-if="(authStore as any).isActive"
      :groups="pfdRibbonGroups"
      @open="handleTabClick"
    />

    <div class="pfd-workbench-shell">
      <PfdPrimaryPanel
        v-model:width="pfdPrimaryWidth"
        :open="pfdPrimaryOpen"
        :pages="pfdPrimaryPages"
        :active-page-id="activeTab"
        @close="pfdTogglePrimary"
      />

      <div class="pfd-workbench-main">
        <el-container class="pfd-home-content">
          <el-main>
        <!-- 待审批用户提示 -->
        <div v-if="(authStore as any).isPending" class="pending-warning">
          <el-alert title="账号待审批" type="warning" :closable="false" show-icon>
            <template #default>
              <p>您的账号正在等待管理员审批，请联系管理员。</p>
              <p>审批通过后即可使用系统功能。</p>
            </template>
          </el-alert>
        </div>
        <!-- 如果没有显示的tab，显示欢迎信息 -->
        <div v-if="visibleTabs.length === 0 && (authStore as any).isActive" class="welcome-message">
          <el-empty description="欢迎使用系统">
            <template #image>
              <el-icon style="font-size: 80px; color: #409eff;">
                <Document />
              </el-icon>
            </template>
            <template #description>
              <p style="font-size: 16px; color: #606266; margin: 20px 0;">
                请从上方 Ribbon 选择功能模块开始使用
              </p>
            </template>
          </el-empty>
        </div>



        <!-- Tab标签页（仅负责内容渲染，切换逻辑由顶部 header 控制） -->
        <el-tabs v-if="visibleTabs.length > 0" v-model="activeTab">
          <el-tab-pane v-if="isTabVisible('list')" name="list" closable>
            <FunctionList ref="listRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('cards')" name="cards" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <DataAnalysis />
                </el-icon>
                <span>功能卡片</span>
              </span>
            </template>
            <FunctionCards ref="cardsRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('table')" name="table" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Grid />
                </el-icon>
                <span>全景图</span>
              </span>
            </template>
            <PanoramaView ref="tableRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('analysis')" name="analysis" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <DataAnalysis />
                </el-icon>
                <span>人员需求分析</span>
              </span>
            </template>
            <FunctionAnalysis ref="analysisRef" :active="activeTab === 'analysis'" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('work-hours')" name="work-hours" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Calendar />
                </el-icon>
                <span>工时分析</span>
              </span>
            </template>
            <WorkHoursAnalysis ref="workHoursRef" />
          </el-tab-pane>
          <!-- 需要数据管理相关权限才能看到数据管理 -->
          <el-tab-pane v-if="isTabVisible('data')" name="data" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <FolderOpened />
                </el-icon>
                <span>数据管理</span>
              </span>
            </template>
            <DataManagement ref="dataRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('config')" name="config" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Setting />
                </el-icon>
                <span>配置管理</span>
              </span>
            </template>
            <ConfigManagement ref="configRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('plan')" name="plan" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Calendar />
                </el-icon>
                <span>年度计划</span>
              </span>
            </template>
            <PlanSchedule ref="planRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('pms')" name="pms" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Calendar />
                </el-icon>
                <span>项目排期管理</span>
              </span>
            </template>
            <PMSView ref="pmsRef" />
          </el-tab-pane>
          <!-- 需要用户管理相关权限才能看到用户和权限管理 -->
          <el-tab-pane v-if="isTabVisible('users')" name="users" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <User />
                </el-icon>
                <span>用户列表</span>
              </span>
            </template>
            <UserList ref="usersRef" />
          </el-tab-pane>
          <el-tab-pane v-if="isTabVisible('permissions')" name="permissions" closable>
            <template #label>
              <span class="tab-label">
                <el-icon>
                  <Setting />
                </el-icon>
                <span>权限管理</span>
              </span>
            </template>
            <PermissionManagementView />
          </el-tab-pane>
            </el-tabs>
          </el-main>
        </el-container>

        <PfdBottomPanel
          v-model:height="pfdBottomHeight"
          :open="pfdBottomOpen"
          @close="pfdToggleBottom"
        />
      </div>
    </div>

    <PfdStatusBar
      :page-label="pfdActivePageLabel"
      :primary-open="pfdPrimaryOpen"
      :bottom-open="pfdBottomOpen"
      :log-count="pfdLogCount"
      :modification-count="pfdModificationCount"
      @toggle-primary="pfdTogglePrimary"
      @toggle-bottom="pfdToggleBottom"
    />
  </div>
</template>

<script setup lang="ts">
import { Grid, DataAnalysis, User, FolderOpened, Setting, Document, Calendar } from '@element-plus/icons-vue';
import PfdAppToolbar from '../components/PfdAppToolbar.vue';
import PfdRibbonPanel from '../components/PfdRibbonPanel.vue';
import PfdPrimaryPanel from '../components/PfdPrimaryPanel.vue';
import PfdBottomPanel from '../components/PfdBottomPanel.vue';
import PfdStatusBar from '../components/PfdStatusBar.vue';
import FunctionList from './FunctionList.vue';
import FunctionCards from './FunctionCards.vue';
import PanoramaView from './PanoramaView.vue';
import FunctionAnalysis from './FunctionAnalysis.vue';
import WorkHoursAnalysis from './WorkHoursAnalysis.vue';
import ConfigManagement from './ConfigManagement.vue';
import DataManagement from './DataManagement.vue';
import PlanSchedule from './PlanSchedule.vue';
import PMSView from './PMSView.vue';
import UserList from './UserList.vue';
import PermissionManagementView from './PermissionManagementView.vue';
import { useHomeView } from './HomeView';

const {
  authStore,
  pfdRibbonTabs,
  pfdRibbonGroups,
  pfdWorkbenchTabs,
  pfdUserLabel,
  pfdPrimaryPages,
  pfdActivePageLabel,
  pfdLogCount,
  pfdModificationCount,
  pfdPrimaryOpen,
  pfdBottomOpen,
  pfdPrimaryWidth,
  pfdBottomHeight,
  visibleTabs,
  systemTitle,
  activeTab,
  activeRibbonTab,
  listRef,
  cardsRef,
  tableRef,
  analysisRef,
  workHoursRef,
  configRef,
  dataRef,
  planRef,
  pmsRef,
  usersRef,
  isTabVisible,
  handleTabClick,
  handleHeaderTabClose,
  handleCloseAllTabs,
  handleLogout,
  pfdTogglePrimary,
  pfdToggleBottom,
} = useHomeView();

</script>

<style scoped>
@import './HomeView.css';
</style>
