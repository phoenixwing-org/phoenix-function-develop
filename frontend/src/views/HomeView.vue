<template>
  <div class="home-view">
    <PfdAppToolbar
      v-model:active-ribbon-tab="activeRibbonTab"
      :title="systemTitle"
      :ribbon-tabs="pfdRibbonTabs"
      :workbench-tabs="pfdWorkbenchTabs"
      :active-workbench-tab="activeTab"
      :user-label="pfdUserLabel"
      :primary-open="pfdPrimaryOpen"
      @select-workbench-tab="handleTabClick"
      @close-workbench-tab="handleHeaderTabClose"
      @close-all-workbench-tabs="handleCloseAllTabs"
      @toggle-primary="pfdTogglePrimary"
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
import { Document } from '@element-plus/icons-vue';
import PfdAppToolbar from '../components/PfdAppToolbar.vue';
import PfdRibbonPanel from '../components/PfdRibbonPanel.vue';
import PfdPrimaryPanel from '../components/PfdPrimaryPanel.vue';
import PfdBottomPanel from '../components/PfdBottomPanel.vue';
import PfdStatusBar from '../components/PfdStatusBar.vue';
import { pfdResolveWorkbenchComponent } from '../config/PfdWorkbenchBindings';
import { useHomeView } from './HomeView';

const {
  authStore,
  pfdRibbonTabs,
  pfdRibbonGroups,
  pfdWorkbenchTabs,
  pfdVisiblePages,
  pfdUserLabel,
  pfdPrimaryPages,
  pfdActivePageLabel,
  pfdLogCount,
  pfdModificationCount,
  pfdPrimaryOpen,
  pfdBottomOpen,
  pfdPrimaryWidth,
  pfdBottomHeight,
  systemTitle,
  activeTab,
  activeRibbonTab,
  pfdGetPageProps,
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
