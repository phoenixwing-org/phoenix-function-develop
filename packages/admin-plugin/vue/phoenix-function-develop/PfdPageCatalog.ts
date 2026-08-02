// SPDX-FileCopyrightText: 2026 The Phoenix Contributors
// SPDX-License-Identifier: Apache-2.0

/**
 * 全产品迁移目录的唯一前端真源。
 *
 * `active` 表示已随 manifest、Vue View 与 Node controller 一并物化；
 * `planned` 只冻结 Legacy 入口和未来 action 契约，不能据此暴露菜单或调用 API。
 * 这样可以先整体搭架，又不会让未迁入页面成为假入口。
 */
export type PfdPageMigrationState = 'active' | 'planned';

export type PfdPageAction = {
  id: string;
  label: string;
  capability: string;
  controllerPath: string;
  state: PfdPageMigrationState;
};

export type PfdPageDefinition = {
  id: string;
  label: string;
  route: string;
  icon: `pnw:${string}`;
  ribbonGroup: '功能与评估' | '计划与分析' | '管理';
  legacyView: string;
  state: PfdPageMigrationState;
  actions: readonly PfdPageAction[];
};

const PFD_PLUGIN_ID = 'phoenix-function-develop';
const pfdCapability = (resource: string, action: string) => `${PFD_PLUGIN_ID}:${resource}:${action}`;
const pfdControllerPath = (path: string) => `/admin/${PFD_PLUGIN_ID}${path}`;

export const PFD_PAGE_CATALOG: readonly PfdPageDefinition[] = [
  {
    id: 'catalog',
    label: '功能列表',
    route: '/function-develop/catalog',
    icon: 'pnw:document',
    ribbonGroup: '功能与评估',
    legacyView: 'frontend/src/views/FunctionList.vue',
    state: 'active',
    actions: [
      { id: 'read', label: '读取', capability: pfdCapability('function', 'read'), controllerPath: pfdControllerPath('/function/read'), state: 'active' },
      { id: 'create', label: '新增', capability: pfdCapability('function', 'create'), controllerPath: pfdControllerPath('/function/create'), state: 'active' },
      { id: 'update', label: '编辑', capability: pfdCapability('function', 'update'), controllerPath: pfdControllerPath('/function/update'), state: 'active' },
    ],
  },
  {
    id: 'cards', label: '功能卡片', route: '/function-develop/cards', icon: 'pnw:dashboard', ribbonGroup: '功能与评估', legacyView: 'frontend/src/views/FunctionCards.vue', state: 'planned',
    actions: [
      { id: 'read', label: '读取卡片', capability: pfdCapability('function', 'read'), controllerPath: pfdControllerPath('/function/read'), state: 'planned' },
      { id: 'update', label: '编辑功能', capability: pfdCapability('function', 'update'), controllerPath: pfdControllerPath('/function/update'), state: 'planned' },
      { id: 'export', label: '导出/打印', capability: pfdCapability('excel', 'export'), controllerPath: pfdControllerPath('/excel/export'), state: 'planned' },
    ],
  },
  {
    id: 'panorama', label: '全景图', route: '/function-develop/panorama', icon: 'pnw:dashboard', ribbonGroup: '功能与评估', legacyView: 'frontend/src/views/PanoramaView.vue', state: 'planned',
    actions: [
      { id: 'read', label: '读取功能', capability: pfdCapability('function', 'read'), controllerPath: pfdControllerPath('/function/read'), state: 'planned' },
      { id: 'save', label: '保存布局', capability: pfdCapability('function', 'update'), controllerPath: pfdControllerPath('/function/update'), state: 'planned' },
      { id: 'evaluate', label: '评估', capability: pfdCapability('evaluation', 'create'), controllerPath: pfdControllerPath('/evaluation/create'), state: 'planned' },
    ],
  },
  {
    id: 'analysis', label: '人员需求分析', route: '/function-develop/analysis', icon: 'pnw:report', ribbonGroup: '功能与评估', legacyView: 'frontend/src/views/FunctionAnalysis.vue', state: 'planned',
    actions: [
      { id: 'read', label: '读取统计', capability: pfdCapability('evaluation', 'stats'), controllerPath: pfdControllerPath('/evaluation/stats'), state: 'planned' },
    ],
  },
  {
    id: 'annual-plan', label: '年度计划', route: '/function-develop/annual-plan', icon: 'pnw:list', ribbonGroup: '计划与分析', legacyView: 'frontend/src/views/PlanSchedule.vue', state: 'planned',
    actions: [
      { id: 'read', label: '读取计划', capability: pfdCapability('plan', 'read'), controllerPath: pfdControllerPath('/plan/read'), state: 'planned' },
      { id: 'save', label: '保存计划', capability: pfdCapability('plan', 'save'), controllerPath: pfdControllerPath('/plan/save'), state: 'planned' },
      { id: 'save-changes', label: '保存变更', capability: pfdCapability('plan', 'save-changes'), controllerPath: pfdControllerPath('/plan/save-changes'), state: 'planned' },
    ],
  },
  {
    id: 'project-schedule', label: '项目排期管理', route: '/function-develop/project-schedule', icon: 'pnw:history', ribbonGroup: '计划与分析', legacyView: 'frontend/src/views/PMSView.vue', state: 'planned',
    actions: [
      { id: 'read', label: '读取排期', capability: pfdCapability('plan', 'read'), controllerPath: pfdControllerPath('/plan/read'), state: 'planned' },
      { id: 'save', label: '保存排期', capability: pfdCapability('plan', 'save'), controllerPath: pfdControllerPath('/plan/save'), state: 'planned' },
      { id: 'export', label: '导出甘特图', capability: pfdCapability('excel', 'export'), controllerPath: pfdControllerPath('/excel/export'), state: 'planned' },
    ],
  },
  {
    id: 'work-hours', label: '工时分析', route: '/function-develop/work-hours', icon: 'pnw:report', ribbonGroup: '计划与分析', legacyView: 'frontend/src/views/WorkHoursAnalysis.vue', state: 'planned',
    actions: [
      { id: 'read', label: '读取工时', capability: pfdCapability('work-hours', 'read'), controllerPath: pfdControllerPath('/work-hours/read'), state: 'planned' },
      { id: 'import', label: '导入工时', capability: pfdCapability('work-hours', 'import'), controllerPath: pfdControllerPath('/work-hours/import'), state: 'planned' },
    ],
  },
  {
    id: 'data', label: '数据管理', route: '/function-develop/data', icon: 'pnw:folder', ribbonGroup: '管理', legacyView: 'frontend/src/views/DataManagement.vue', state: 'planned',
    actions: [
      { id: 'import', label: '导入数据', capability: pfdCapability('function', 'import'), controllerPath: pfdControllerPath('/function/import'), state: 'planned' },
      { id: 'export', label: '导出数据', capability: pfdCapability('excel', 'export'), controllerPath: pfdControllerPath('/excel/export'), state: 'planned' },
      { id: 'database-status', label: '查看数据库状态', capability: pfdCapability('data', 'status'), controllerPath: pfdControllerPath('/data/status'), state: 'planned' },
    ],
  },
  {
    id: 'config', label: '配置管理', route: '/function-develop/config', icon: 'pnw:settings', ribbonGroup: '管理', legacyView: 'frontend/src/views/ConfigManagement.vue', state: 'planned',
    actions: [
      { id: 'read', label: '读取配置', capability: pfdCapability('config', 'read'), controllerPath: pfdControllerPath('/config/read'), state: 'planned' },
      { id: 'update', label: '保存配置', capability: pfdCapability('config', 'update'), controllerPath: pfdControllerPath('/config/update'), state: 'planned' },
    ],
  },
] as const;

/** 用户和权限由 Cool/Pah 提供，不进入 Function 插件菜单或业务 DDL。 */
export const PFD_HOST_REUSE_PAGES = [
  { legacyView: 'frontend/src/views/UserList.vue', hostOwner: 'Cool Admin users / departments' },
  { legacyView: 'frontend/src/views/PermissionManagementView.vue', hostOwner: 'Pah capabilities / roles' },
] as const;

export const pfdActivePages = () => PFD_PAGE_CATALOG.filter(page => page.state === 'active');
