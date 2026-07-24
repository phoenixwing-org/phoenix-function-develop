/**
 * 权限点类型定义
 * 从后端 permissions.registry.ts 同步，确保前后端权限点名称一致
 */

/**
 * 所有权限点代码的联合类型
 */
export type PermissionCode =
  // 功能数据
  | 'function.view'
  | 'function.create'
  | 'function.update'
  | 'function.delete'
  | 'function.import'
  // 计划排期
  | 'plan.view'
  | 'plan.save'
  | 'plan.saveChanges'
  // 工时分析
  | 'work-hours.view'
  // 配置管理
  | 'config.view'
  | 'config.update'
  // Excel
  | 'excel.import'
  | 'excel.export'
  // 评估
  | 'evaluation.view'
  | 'evaluation.stats'
  | 'evaluation.create'
  | 'evaluation.update'
  | 'evaluation.delete'
  // 用户管理
  | 'users.me'
  | 'users.list'
  | 'users.create'
  | 'users.update'
  | 'users.approve'
  | 'users.resetPassword'
  | 'users.delete'
  // 变更记录
  | 'actions.view'
  | 'actions.create'
  // 数据库
  | 'data.db.status'
  | 'data.db.init';

/**
 * 权限点常量（用于类型检查和自动补全）
 */
export const PERMISSION_CODES = {
  // 功能数据
  FUNCTION_VIEW: 'function.view',
  FUNCTION_CREATE: 'function.create',
  FUNCTION_UPDATE: 'function.update',
  FUNCTION_DELETE: 'function.delete',
  FUNCTION_IMPORT: 'function.import',
  // 计划排期
  PLAN_VIEW: 'plan.view',
  PLAN_SAVE: 'plan.save',
  PLAN_SAVE_CHANGES: 'plan.saveChanges',
  // 工时分析
  WORK_HOURS_VIEW: 'work-hours.view',
  // 配置管理
  CONFIG_VIEW: 'config.view',
  CONFIG_UPDATE: 'config.update',
  // Excel
  EXCEL_IMPORT: 'excel.import',
  EXCEL_EXPORT: 'excel.export',
  // 评估
  EVALUATION_VIEW: 'evaluation.view',
  EVALUATION_STATS: 'evaluation.stats',
  EVALUATION_CREATE: 'evaluation.create',
  EVALUATION_UPDATE: 'evaluation.update',
  EVALUATION_DELETE: 'evaluation.delete',
  // 用户管理
  USERS_ME: 'users.me',
  USERS_LIST: 'users.list',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_APPROVE: 'users.approve',
  USERS_RESET_PASSWORD: 'users.resetPassword',
  USERS_DELETE: 'users.delete',
  // 变更记录
  ACTIONS_VIEW: 'actions.view',
  ACTIONS_CREATE: 'actions.create',
  // 数据库
  DATA_DB_STATUS: 'data.db.status',
  DATA_DB_INIT: 'data.db.init',
} as const;

/**
 * 权限点代码数组（用于类型检查）
 */
export const ALL_PERMISSION_CODES: PermissionCode[] = Object.values(PERMISSION_CODES);
