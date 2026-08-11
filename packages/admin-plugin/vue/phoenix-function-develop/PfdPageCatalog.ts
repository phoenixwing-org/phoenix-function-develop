// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

/**
 * 全产品迁移目录的唯一前端真源。
 *
 * `active` 表示已随 manifest、Vue View 与 Node controller 一并物化；
 * `planned` 只冻结 Legacy 入口和未来 action 契约，不能据此把未接通动作标成完成。
 * `retained` 保留已物化的旧入口，但明确不纳入 Function 迁移分母，候选由后续插件替代。
 */
export type PfdPageMigrationState = 'active' | 'planned' | 'retained';
/**
 * 页面是否已经完成完整业务迁移，和是否可由 Pah 物化为真实页面是两回事。
 *
 * `active` 页面也可能只是已恢复 UI / 只读或部分动作；完整迁移分子只读取
 * `completion`，避免把已可点击的入口误报为完整读写闭环。
 */
export type PfdPageCompletion = 'complete' | 'partial' | 'excluded';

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
  completion: PfdPageCompletion;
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
    completion: 'complete',
    actions: [
      { id: 'read', label: '读取', capability: pfdCapability('function', 'read'), controllerPath: pfdControllerPath('/function/read'), state: 'active' },
      { id: 'create', label: '新增', capability: pfdCapability('function', 'create'), controllerPath: pfdControllerPath('/function/create'), state: 'active' },
      { id: 'update', label: '编辑', capability: pfdCapability('function', 'update'), controllerPath: pfdControllerPath('/function/update'), state: 'active' },
      { id: 'delete', label: '归档资料', capability: pfdCapability('function', 'delete'), controllerPath: pfdControllerPath('/function/delete'), state: 'active' },
      { id: 'evaluation-read', label: '读取评估', capability: pfdCapability('evaluation', 'read'), controllerPath: pfdControllerPath('/evaluation/read'), state: 'active' },
      { id: 'evaluation-create', label: '新建评估', capability: pfdCapability('evaluation', 'create'), controllerPath: pfdControllerPath('/evaluation/create'), state: 'active' },
      { id: 'evaluation-update', label: '编辑或归档评估', capability: pfdCapability('evaluation', 'update'), controllerPath: pfdControllerPath('/evaluation/update'), state: 'active' },
      { id: 'evaluation-delete', label: '删除评估', capability: pfdCapability('evaluation', 'delete'), controllerPath: pfdControllerPath('/evaluation/delete'), state: 'active' },
      { id: 'evaluation-adopt', label: '采纳评估', capability: pfdCapability('evaluation', 'adopt'), controllerPath: pfdControllerPath('/evaluation/adopt'), state: 'active' },
    ],
  },
  {
    id: 'cards', label: '功能卡片', route: '/function-develop/cards', icon: 'pnw:dashboard', ribbonGroup: '功能与评估', legacyView: 'frontend/src/views/FunctionCards.vue', state: 'active', completion: 'partial',
    actions: [
      { id: 'read', label: '读取卡片', capability: pfdCapability('function', 'read'), controllerPath: pfdControllerPath('/function/read'), state: 'active' },
      { id: 'update', label: '编辑功能', capability: pfdCapability('function', 'update'), controllerPath: pfdControllerPath('/function/update'), state: 'active' },
      { id: 'evaluation-read', label: '读取评估', capability: pfdCapability('evaluation', 'read'), controllerPath: pfdControllerPath('/evaluation/read'), state: 'active' },
      { id: 'evaluation-create', label: '新建评估', capability: pfdCapability('evaluation', 'create'), controllerPath: pfdControllerPath('/evaluation/create'), state: 'active' },
      { id: 'evaluation-update', label: '编辑或归档评估', capability: pfdCapability('evaluation', 'update'), controllerPath: pfdControllerPath('/evaluation/update'), state: 'active' },
      { id: 'evaluation-delete', label: '删除评估', capability: pfdCapability('evaluation', 'delete'), controllerPath: pfdControllerPath('/evaluation/delete'), state: 'active' },
      { id: 'evaluation-adopt', label: '采纳评估', capability: pfdCapability('evaluation', 'adopt'), controllerPath: pfdControllerPath('/evaluation/adopt'), state: 'active' },
      { id: 'export', label: '本地导出 Markdown', capability: pfdCapability('function', 'read'), controllerPath: pfdControllerPath('/function/read'), state: 'active' },
    ],
  },
  {
    id: 'panorama', label: '全景图', route: '/function-develop/panorama', icon: 'pnw:dashboard', ribbonGroup: '功能与评估', legacyView: 'frontend/src/views/PanoramaView.vue', state: 'active', completion: 'partial',
    actions: [
      { id: 'read', label: '读取功能', capability: pfdCapability('function', 'read'), controllerPath: pfdControllerPath('/function/read'), state: 'active' },
      { id: 'save', label: '拖放保存分组', capability: pfdCapability('function', 'update'), controllerPath: pfdControllerPath('/function/update'), state: 'active' },
      { id: 'evaluate', label: '批量创建评估', capability: pfdCapability('evaluation', 'create'), controllerPath: pfdControllerPath('/evaluation/create'), state: 'active' },
      { id: 'adopt-evaluation', label: '批量评估自动采纳', capability: pfdCapability('evaluation', 'adopt'), controllerPath: pfdControllerPath('/evaluation/adopt'), state: 'active' },
    ],
  },
  {
    id: 'analysis', label: '人员需求分析', route: '/function-develop/analysis', icon: 'pnw:report', ribbonGroup: '功能与评估', legacyView: 'frontend/src/views/FunctionAnalysis.vue', state: 'active', completion: 'partial',
    actions: [
      { id: 'read', label: '读取功能统计', capability: pfdCapability('function', 'read'), controllerPath: pfdControllerPath('/function/read'), state: 'active' },
    ],
  },
  {
    id: 'annual-plan', label: '年度计划', route: '/function-develop/annual-plan', icon: 'pnw:list', ribbonGroup: '计划与分析', legacyView: 'frontend/src/views/PlanSchedule.vue', state: 'active', completion: 'partial',
    actions: [
      { id: 'read', label: '读取计划', capability: pfdCapability('plan', 'read'), controllerPath: pfdControllerPath('/plan/read'), state: 'active' },
      { id: 'save', label: '保存自动排列', capability: pfdCapability('plan', 'save'), controllerPath: pfdControllerPath('/plan/save'), state: 'active' },
      { id: 'create', label: '新增计划', capability: pfdCapability('plan', 'create'), controllerPath: pfdControllerPath('/plan/create'), state: 'active' },
      { id: 'update', label: '编辑计划', capability: pfdCapability('plan', 'update'), controllerPath: pfdControllerPath('/plan/update'), state: 'active' },
      { id: 'delete', label: '删除计划', capability: pfdCapability('plan', 'delete'), controllerPath: pfdControllerPath('/plan/delete'), state: 'active' },
      { id: 'import', label: '导入功能计划', capability: pfdCapability('plan', 'import'), controllerPath: pfdControllerPath('/plan/import'), state: 'active' },
      { id: 'save-changes', label: '保存变更', capability: pfdCapability('plan', 'save-changes'), controllerPath: pfdControllerPath('/plan/save-changes'), state: 'planned' },
    ],
  },
  {
    id: 'project-schedule', label: '项目排期管理', route: '/function-develop/project-schedule', icon: 'pnw:history', ribbonGroup: '计划与分析', legacyView: 'frontend/src/views/PMSView.vue', state: 'active', completion: 'partial',
    actions: [
      { id: 'read', label: '读取排期', capability: pfdCapability('plan', 'read'), controllerPath: pfdControllerPath('/plan/read'), state: 'active' },
      { id: 'save', label: '保存排期', capability: pfdCapability('plan', 'save'), controllerPath: pfdControllerPath('/plan/save'), state: 'planned' },
      { id: 'export', label: '本地导出甘特表', capability: pfdCapability('plan', 'read'), controllerPath: pfdControllerPath('/plan/read'), state: 'active' },
    ],
  },
  {
    id: 'work-hours', label: '工时分析', route: '/function-develop/work-hours', icon: 'pnw:report', ribbonGroup: '计划与分析', legacyView: 'frontend/src/views/WorkHoursAnalysis.vue', state: 'retained', completion: 'excluded',
    actions: [
      { id: 'read', label: '读取工时', capability: pfdCapability('work-hours', 'read'), controllerPath: pfdControllerPath('/work-hours/read'), state: 'retained' },
      { id: 'import', label: '导入工时', capability: pfdCapability('work-hours', 'import'), controllerPath: pfdControllerPath('/work-hours/import'), state: 'retained' },
    ],
  },
  {
    id: 'data', label: '数据管理', route: '/function-develop/data', icon: 'pnw:folder', ribbonGroup: '管理', legacyView: 'frontend/src/views/DataManagement.vue', state: 'active', completion: 'partial',
    actions: [
      { id: 'import', label: '导入数据', capability: pfdCapability('function', 'import'), controllerPath: pfdControllerPath('/function/import'), state: 'active' },
      { id: 'export', label: '本地导出 Excel', capability: pfdCapability('function', 'read'), controllerPath: pfdControllerPath('/function/read'), state: 'active' },
      { id: 'database-status', label: '查看数据库状态', capability: pfdCapability('data', 'status'), controllerPath: pfdControllerPath('/data/status'), state: 'planned' },
    ],
  },
  {
    id: 'config', label: '配置管理', route: '/function-develop/config', icon: 'pnw:settings', ribbonGroup: '管理', legacyView: 'frontend/src/views/ConfigManagement.vue', state: 'active', completion: 'partial',
    actions: [
      { id: 'read', label: '读取配置', capability: pfdCapability('config', 'read'), controllerPath: pfdControllerPath('/config/read'), state: 'active' },
      { id: 'update', label: '保存配置', capability: pfdCapability('config', 'update'), controllerPath: pfdControllerPath('/config/update'), state: 'active' },
    ],
  },
] as const;

/** 用户和权限由 Cool/Pah 提供，不进入 Function 插件菜单或业务 DDL。 */
export const PFD_HOST_REUSE_PAGES = [
  { legacyView: 'frontend/src/views/UserList.vue', hostOwner: 'Cool Admin users / departments' },
  { legacyView: 'frontend/src/views/PermissionManagementView.vue', hostOwner: 'Pah capabilities / roles' },
] as const;

export const pfdActivePages = () => PFD_PAGE_CATALOG.filter(page => page.state === 'active');
