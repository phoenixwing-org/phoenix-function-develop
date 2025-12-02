// 权限点注册表
// 说明：
// - code 一般采用 "module.action" 命名，例如 "data.view"
// - 后续接口推荐使用这些常量，而不是手写字符串，避免拼写错误

export interface PermissionDefinition {
  code: string;      // 唯一编码，例如 data.view
  module: string;    // 模块名，例如 data / users / config
  action: string;    // 动作名，例如 view / create / update / delete / import / export
  name: string;      // 中文名称
  description?: string;
}

// 按模块分组的权限常量
export const PERMISSIONS = {
  // ==== 功能数据（Function，路由前缀为 /api/function） ====
  FUNCTION_VIEW: {
    code: 'function.view',
    module: 'function',
    action: 'view',
    name: '功能数据-查看',
    description: '查看功能数据列表、JSON 和表格等只读信息',
  } satisfies PermissionDefinition,

  FUNCTION_CREATE: {
    code: 'function.create',
    module: 'function',
    action: 'create',
    name: '功能数据-创建',
    description: '创建新的功能记录',
  } satisfies PermissionDefinition,

  FUNCTION_UPDATE: {
    code: 'function.update',
    module: 'function',
    action: 'update',
    name: '功能数据-编辑',
    description: '更新已有功能记录，包括批量修改等',
  } satisfies PermissionDefinition,

  FUNCTION_DELETE: {
    code: 'function.delete',
    module: 'function',
    action: 'delete',
    name: '功能数据-删除',
    description: '删除或批量删除功能记录（通常为软删除）',
  } satisfies PermissionDefinition,

  FUNCTION_IMPORT: {
    code: 'function.import',
    module: 'function',
    action: 'import',
    name: '功能数据-导入',
    description: '通过 JSON 文件或数据数组导入功能数据',
  } satisfies PermissionDefinition,

  // ==== 计划排期（Plan，路由前缀 /api/plan，权限 module 统一为 plan） ====
  PLAN_VIEW: {
    code: 'plan.view',
    module: 'plan',
    action: 'view',
    name: '计划排期-查看',
    description: '查看计划排期数据和变更记录',
  } satisfies PermissionDefinition,

  PLAN_SAVE: {
    code: 'plan.save',
    module: 'plan',
    action: 'save',
    name: '计划排期-保存',
    description: '保存计划排期数据到数据库',
  } satisfies PermissionDefinition,

  PLAN_SAVE_CHANGES: {
    code: 'plan.saveChanges',
    module: 'plan',
    action: 'saveChanges',
    name: '计划排期-保存变更日志',
    description: '保存计划排期的变更记录（Change Logs）',
  } satisfies PermissionDefinition,

  DATA_DB_STATUS: {
    code: 'data.db.status',
    module: 'data',
    action: 'db.status',
    name: '数据库状态-查看',
    description: '查看数据库连接、表状态等信息',
  } satisfies PermissionDefinition,

  DATA_DB_INIT: {
    code: 'data.db.init',
    module: 'data',
    action: 'db.init',
    name: '数据库-初始化',
    description: '执行数据库初始化脚本（高危操作，仅限少数管理员）',
  } satisfies PermissionDefinition,

  // ==== 配置管理（/api/config） ====
  CONFIG_VIEW: {
    code: 'config.view',
    module: 'config',
    action: 'view',
    name: '配置-查看',
    description: '查看系统配置（功能列配置等）',
  } satisfies PermissionDefinition,

  CONFIG_UPDATE: {
    code: 'config.update',
    module: 'config',
    action: 'update',
    name: '配置-修改',
    description: '修改并保存系统配置到数据库',
  } satisfies PermissionDefinition,

  // ==== Excel 导入导出（/api/excel） ====
  EXCEL_IMPORT: {
    code: 'excel.import',
    module: 'excel',
    action: 'import',
    name: 'Excel-导入',
    description: '从 Excel 文件导入功能数据',
  } satisfies PermissionDefinition,

  EXCEL_EXPORT: {
    code: 'excel.export',
    module: 'excel',
    action: 'export',
    name: 'Excel-导出',
    description: '导出功能列表/甘特图为 Excel 文件',
  } satisfies PermissionDefinition,

  // ==== 评估记录（/api/evaluations） ====
  EVALUATION_VIEW: {
    code: 'evaluation.view',
    module: 'evaluation',
    action: 'view',
    name: '评估-查看',
    description: '查看功能的评估记录及单条评估详情',
  } satisfies PermissionDefinition,

  EVALUATION_STATS: {
    code: 'evaluation.stats',
    module: 'evaluation',
    action: 'stats',
    name: '评估-统计',
    description: '查看评估统计信息（人月、外包费用等）',
  } satisfies PermissionDefinition,

  EVALUATION_CREATE: {
    code: 'evaluation.create',
    module: 'evaluation',
    action: 'create',
    name: '评估-创建',
    description: '新增评估记录',
  } satisfies PermissionDefinition,

  EVALUATION_UPDATE: {
    code: 'evaluation.update',
    module: 'evaluation',
    action: 'update',
    name: '评估-编辑',
    description: '更新评估记录内容或状态',
  } satisfies PermissionDefinition,

  EVALUATION_DELETE: {
    code: 'evaluation.delete',
    module: 'evaluation',
    action: 'delete',
    name: '评估-删除',
    description: '删除评估记录',
  } satisfies PermissionDefinition,

  // ==== 用户管理（/api/users） ====
  USERS_ME: {
    code: 'users.me',
    module: 'users',
    action: 'me',
    name: '用户-当前用户信息',
    description: '查看当前登录用户的基本信息',
  } satisfies PermissionDefinition,

  USERS_LIST: {
    code: 'users.list',
    module: 'users',
    action: 'list',
    name: '用户-列表',
    description: '查看用户列表',
  } satisfies PermissionDefinition,

  USERS_CREATE: {
    code: 'users.create',
    module: 'users',
    action: 'create',
    name: '用户-创建',
    description: '创建新用户账号',
  } satisfies PermissionDefinition,

  USERS_UPDATE: {
    code: 'users.update',
    module: 'users',
    action: 'update',
    name: '用户-编辑',
    description: '编辑用户信息（真实姓名、状态等）',
  } satisfies PermissionDefinition,

  USERS_APPROVE: {
    code: 'users.approve',
    module: 'users',
    action: 'approve',
    name: '用户-审批',
    description: '审批待审批用户，分配权限组或角色',
  } satisfies PermissionDefinition,

  USERS_RESET_PASSWORD: {
    code: 'users.resetPassword',
    module: 'users',
    action: 'resetPassword',
    name: '用户-重置密码',
    description: '为指定用户重置登录密码',
  } satisfies PermissionDefinition,

  USERS_DELETE: {
    code: 'users.delete',
    module: 'users',
    action: 'delete',
    name: '用户-删除',
    description: '删除（软删除）用户账号',
  } satisfies PermissionDefinition,

  // ==== Action 变更记录（/api/actions） ====
  ACTIONS_VIEW: {
    code: 'actions.view',
    module: 'actions',
    action: 'view',
    name: '变更记录-查看',
    description: '查看各模块的变更 Action 记录',
  } satisfies PermissionDefinition,

  ACTIONS_CREATE: {
    code: 'actions.create',
    module: 'actions',
    action: 'create',
    name: '变更记录-创建',
    description: '手动记录 Action（通常由系统内部调用）',
  } satisfies PermissionDefinition,

  // ==== 工时分析（Work Hours） ====
  WORK_HOURS_VIEW: {
    code: 'work-hours.view',
    module: 'work-hours',
    action: 'view',
    name: '工时分析-查看',
    description: '查看工时分析数据、导入工时记录、查看工时趋势图表',
  } satisfies PermissionDefinition,
} as const;

// 方便后续遍历/初始化到数据库的权限点列表
export const ALL_PERMISSIONS: PermissionDefinition[] = Object.values(PERMISSIONS);


