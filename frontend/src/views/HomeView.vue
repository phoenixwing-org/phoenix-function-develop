<template>
  <div class="home-view">
    <!-- 顶部栏 -->
    <div class="home-header">
      <div class="sidebar-toggle" @click="toggleSidebar">
        <el-icon>
          <ArrowLeft v-if="!sidebarCollapsed" />
          <ArrowRight v-else />
        </el-icon>
      </div>
      <div class="home-header-title">{{ systemTitle }}</div>
      <div class="home-header-tabs" ref="tabsContainerRef">
        <template v-if="(authStore as any).isActive">
          <!-- 自定义页签头：根据 visibleTabs + 权限渲染，并支持关闭 -->
          <!-- @vue-ignore template type inference -->
          <el-button v-for="tab in visibleHeaderTabs" :key="tab.name" :ref="el => setTabButtonRef(el, tab.name)"
            :type="activeTab === tab.name ? 'primary' : 'default'" size="small" @click="handleTabClick(tab.name)">
            {{ tab.label }}
            <el-icon class="home-header-tab-close" @click.stop="handleHeaderTabClose(tab.name)">
              <Close />
            </el-icon>
          </el-button>
        </template>
      </div>
      <div class="home-header-actions" v-if="visibleTabs.length > 0">
        <el-icon class="home-header-close-all" @click="handleCloseAllTabs">
          <Close />
        </el-icon>
      </div>
    </div>
    <el-container>
      <!-- 左侧栏 -->
      <el-aside :width="sidebarCollapsed ? '64px' : '300px'" class="left-sidebar">
        <!-- 上半部分：用户信息 + 功能按钮 -->
        <div>
          <!-- 用户信息 -->
          <div class="user-info">
            <el-icon>
              <User />
            </el-icon>
            <span v-show="!sidebarCollapsed">{{ authStore.user?.realName || authStore.user?.username || '用户' }}</span>
          </div>
          <el-divider />

          <div class="tab-buttons">
            <!-- 只有 active 状态的用户才能看到功能 tab -->
            <template v-if="(authStore as any).isActive">
              <!-- @vue-ignore template type inference -->
              <el-tooltip v-for="item in sidebarTabs" :key="item.name" :content="item.label" placement="right">
                <el-button :type="activeTab === item.name ? 'primary' : 'default'" class="tab-button"
                  @click="handleTabClick(item.name)">
                  <el-icon>
                    <component :is="item.icon" />
                  </el-icon>
                  <span v-show="!sidebarCollapsed">{{ item.label }}</span>
                </el-button>
              </el-tooltip>
            </template>
          </div>
        </div>

        <!-- 底部：统计信息 + 退出按钮 -->
        <div class="sidebar-footer">
          <div class="statistics" v-show="!sidebarCollapsed">
            <el-divider />
            <h3>数据统计</h3>
            <p>总记录数: {{ functionStore.activeFunctionList.length }}</p>
          </div>

          <el-divider />

          <!-- 退出登录 -->
          <el-button type="info" @click="handleLogout" style="width: 100%;">
            <el-icon>
              <SwitchButton />
            </el-icon>
            <span v-show="!sidebarCollapsed">退出登录</span>
          </el-button>
        </div>
      </el-aside>

      <!-- 中间主内容区 -->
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
                请从左侧菜单选择功能模块开始使用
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
  </div>
</template>

<script setup lang="ts">
import { Grid, ArrowLeft, ArrowRight, DataAnalysis, User, SwitchButton, FolderOpened, Setting, Document, Calendar, Close } from '@element-plus/icons-vue';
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
  functionStore,
  authStore,
  sidebarTabs,
  visibleTabs,
  visibleHeaderTabs,
  systemTitle,
  activeTab,
  sidebarCollapsed,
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
  toggleSidebar,
  handleTabClick,
  handleHeaderTabClose,
  handleCloseAllTabs,
  handleLogout,
  tabsContainerRef,
  setTabButtonRef,
} = useHomeView();

</script>

<style scoped>
@import './HomeView.css';
</style>
