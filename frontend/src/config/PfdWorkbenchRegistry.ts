// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import type { Component } from 'vue';
import type { PermissionCode } from '../types/permissions';
import {
  Calendar,
  DataAnalysis,
  Document,
  FolderOpened,
  Grid,
  Setting,
  User,
} from '@element-plus/icons-vue';

export type PfdRibbonTabId = 'functions' | 'planning' | 'management';

export type PfdWorkbenchPageId =
  | 'list'
  | 'cards'
  | 'table'
  | 'analysis'
  | 'plan'
  | 'pms'
  | 'work-hours'
  | 'data'
  | 'config'
  | 'users'
  | 'permissions';

export type PfdWorkbenchPageDefinition = {
  id: PfdWorkbenchPageId;
  label: string;
  icon: Component;
  permission?: PermissionCode | PermissionCode[];
  ribbonTab: PfdRibbonTabId;
  ribbonGroup: string;
  activeAware?: boolean;
};

export type PfdRibbonTabDefinition = {
  id: PfdRibbonTabId;
  label: string;
};

export const PfdWorkbenchRibbonTabs: readonly PfdRibbonTabDefinition[] = [
  { id: 'functions', label: '功能' },
  { id: 'planning', label: '计划与分析' },
  { id: 'management', label: '管理' },
];

export const PfdWorkbenchPages: readonly PfdWorkbenchPageDefinition[] = [
  {
    id: 'list',
    label: '功能列表',
    icon: Document,
    permission: 'function.view',
    ribbonTab: 'functions',
    ribbonGroup: '功能视图',
  },
  {
    id: 'cards',
    label: '功能卡片',
    icon: DataAnalysis,
    permission: 'function.view',
    ribbonTab: 'functions',
    ribbonGroup: '功能视图',
  },
  {
    id: 'table',
    label: '全景图',
    icon: Grid,
    permission: 'function.view',
    ribbonTab: 'functions',
    ribbonGroup: '功能视图',
  },
  {
    id: 'analysis',
    label: '人员需求分析',
    icon: DataAnalysis,
    permission: 'evaluation.view',
    ribbonTab: 'functions',
    ribbonGroup: '分析',
    activeAware: true,
  },
  {
    id: 'plan',
    label: '年度计划',
    icon: Calendar,
    permission: 'plan.view',
    ribbonTab: 'planning',
    ribbonGroup: '计划',
  },
  {
    id: 'pms',
    label: '项目排期管理',
    icon: Calendar,
    permission: 'plan.view',
    ribbonTab: 'planning',
    ribbonGroup: '计划',
  },
  {
    id: 'work-hours',
    label: '工时分析',
    icon: Calendar,
    permission: 'work-hours.view',
    ribbonTab: 'planning',
    ribbonGroup: '分析',
  },
  {
    id: 'data',
    label: '数据管理',
    icon: FolderOpened,
    permission: 'function.update',
    ribbonTab: 'management',
    ribbonGroup: '数据',
  },
  {
    id: 'config',
    label: '配置管理',
    icon: Setting,
    permission: 'config.update',
    ribbonTab: 'management',
    ribbonGroup: '数据',
  },
  {
    id: 'users',
    label: '用户列表',
    icon: User,
    permission: 'users.list',
    ribbonTab: 'management',
    ribbonGroup: '系统',
  },
  {
    id: 'permissions',
    label: '权限管理',
    icon: Setting,
    permission: 'users.list',
    ribbonTab: 'management',
    ribbonGroup: '系统',
  },
];

export const PfdWorkbenchPageMap: ReadonlyMap<string, PfdWorkbenchPageDefinition> =
  new Map(PfdWorkbenchPages.map((page) => [page.id, page]));

export const pfdIsWorkbenchPageId = (pageId: string): pageId is PfdWorkbenchPageId =>
  PfdWorkbenchPageMap.has(pageId);
