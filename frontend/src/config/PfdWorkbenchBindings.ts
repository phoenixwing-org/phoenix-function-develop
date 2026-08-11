// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { defineAsyncComponent, type Component } from 'vue';
import type { PfdWorkbenchPageId } from './PfdWorkbenchRegistry';

// 页面在工作台实际打开时再加载，避免 API 路由与 Home 形成初始化环，并缩小首屏依赖。
const PfdWorkbenchComponents: Record<PfdWorkbenchPageId, Component> = {
  list: defineAsyncComponent(() => import('../views/FunctionList.vue')),
  cards: defineAsyncComponent(() => import('../views/FunctionCards.vue')),
  table: defineAsyncComponent(() => import('../views/PanoramaView.vue')),
  analysis: defineAsyncComponent(() => import('../views/FunctionAnalysis.vue')),
  plan: defineAsyncComponent(() => import('../views/PlanSchedule.vue')),
  pms: defineAsyncComponent(() => import('../views/PMSView.vue')),
  'work-hours': defineAsyncComponent(() => import('../views/WorkHoursAnalysis.vue')),
  data: defineAsyncComponent(() => import('../views/DataManagement.vue')),
  config: defineAsyncComponent(() => import('../views/ConfigManagement.vue')),
  users: defineAsyncComponent(() => import('../views/UserList.vue')),
  permissions: defineAsyncComponent(() => import('../views/PermissionManagementView.vue')),
};

export const pfdResolveWorkbenchComponent = (pageId: PfdWorkbenchPageId): Component =>
  PfdWorkbenchComponents[pageId];
