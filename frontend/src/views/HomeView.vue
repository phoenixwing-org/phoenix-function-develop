<template>
  <PnwWorkbenchShell
    v-model:layout-state="pfdLayoutState"
    v-model:active-bottom-tab-id="pfdActiveBottomTabId"
    v-model:presentation="pfdPresentation"
    v-model:ribbon-appearance="pfdRibbonAppearance"
    v-model:tree-collapsed="pfdTreeCollapsed"
    v-model:tree-appearance="pfdTreeAppearance"
    v-model:color-scheme="pfdColorScheme"
    v-model:tab-bar-placement="pfdTabBarPlacement"
    v-model:display-settings-positions="pfdDisplaySettingsPositions"
    v-model:expanded-node-ids="pfdExpandedNodeIds"
    class="home-view"
    :class="{ dark: pfdColorScheme === 'dark' }"
    :nodes="pfdNavigationNodes"
    :active-node-id="pfdActiveNavigationNodeId"
    :view-blocks="pfdWorkbenchViewBlocks"
    :tabs="pfdWorkbenchTabs"
    :active-tab-id="activeTab"
    :can-close-all-tabs="pfdWorkbenchTabs.length > 0"
    :brand-title="systemTitle"
    header-aria-label="Function 工作台页眉"
    activity-aria-label="Function Ribbon"
    @select-module="handleRibbonModuleSelect"
    @activate="handleTabClick"
    @select-tab="handleTabClick"
    @close-tab="handleHeaderTabClose"
    @close-all-tabs="handleCloseAllTabs"
  >
    <template #header-actions>
      <div class="pfd-workbench-account">
        <span class="pfd-workbench-user" :title="pfdUserLabel">
          <el-icon><User /></el-icon>
          <span>{{ pfdUserLabel }}</span>
        </span>
        <el-button text size="small" type="danger" title="退出登录" @click="handleLogout">
          <el-icon><SwitchButton /></el-icon>
          <span>退出</span>
        </el-button>
      </div>
    </template>

    <div class="pfd-home-content">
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
        <div v-if="pfdVisiblePages.length === 0 && (authStore as any).isActive" class="welcome-message">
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
        <!-- Tab 容器只负责渲染，页面元数据由单一注册表提供 -->
        <el-tabs v-if="pfdVisiblePages.length > 0" :model-value="activeTab">
          <el-tab-pane
            v-for="page in pfdVisiblePages"
            :key="page.id"
            :name="page.id"
            :label="page.label"
            closable
          >
            <component
              :is="pfdResolveWorkbenchComponent(page.id)"
              v-bind="pfdGetPageProps(page)"
            />
          </el-tab-pane>
        </el-tabs>
    </div>

    <!-- Primary 关闭时保留 Teleport 宿主；重新打开后页面会绑定到 Wing 新建的 Primary Block。 -->
    <div v-show="!pfdPrimaryOpen" class="pfd-primary-fallback-host" aria-hidden="true">
      <div
        v-for="page in pfdPrimaryPages"
        :id="`pfd-primary-${page.id}`"
        :key="page.id"
      />
    </div>

    <template #footer>
      <PfdStatusBar
        :page-label="pfdActivePageLabel"
        :log-count="pfdLogCount"
        :modification-count="pfdModificationCount"
      />
    </template>
  </PnwWorkbenchShell>
</template>

<script setup lang="ts">
import { Document, SwitchButton, User } from '@element-plus/icons-vue';
import { PnwWorkbenchShell } from 'phoenix-wing';
import PfdStatusBar from '../components/PfdStatusBar.vue';
import { pfdResolveWorkbenchComponent } from '../config/PfdWorkbenchBindings';
import { useHomeView } from './HomeView';

const {
  authStore,
  pfdWorkbenchTabs,
  pfdVisiblePages,
  pfdUserLabel,
  pfdPrimaryPages,
  pfdActivePageLabel,
  pfdLogCount,
  pfdModificationCount,
  pfdPrimaryOpen,
  pfdLayoutState,
  pfdPresentation,
  pfdRibbonAppearance,
  pfdTreeCollapsed,
  pfdTreeAppearance,
  pfdColorScheme,
  pfdTabBarPlacement,
  pfdDisplaySettingsPositions,
  pfdExpandedNodeIds,
  pfdNavigationNodes,
  pfdActiveNavigationNodeId,
  pfdWorkbenchViewBlocks,
  pfdActiveBottomTabId,
  systemTitle,
  activeTab,
  pfdGetPageProps,
  handleTabClick,
  handleHeaderTabClose,
  handleCloseAllTabs,
  handleLogout,
  handleRibbonModuleSelect,
} = useHomeView();

</script>

<style scoped>
@import './HomeView.css';
</style>
