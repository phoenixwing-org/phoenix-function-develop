/**
 * 数据库表名常量
 * 统一管理所有表名，避免硬编码
 */
export const PHOENIX_TABLE = {
  FUNCTIONS: 'phoenix_functions',
  ACTIONS: 'phoenix_actions',
  EVALUATIONS: 'phoenix_evaluations',
  CONFIG: 'phoenix_config',
  USERS: 'phoenix_users',
  PERMISSIONS: 'phoenix_permissions',
} as const;

/**
 * 表名类型（用于类型检查）
 */
export type TableName = typeof PHOENIX_TABLE[keyof typeof PHOENIX_TABLE];

