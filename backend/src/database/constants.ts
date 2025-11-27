/**
 * 数据库表名常量
 * 统一管理所有表名，避免硬编码
 */
export const PHOENIX_TABLE = {
  FUNCTION: 'phoenix_function',
  ACTION: 'phoenix_action',
  EVALUATION: 'phoenix_evaluation',
  CONFIG: 'phoenix_config',
  USER: 'phoenix_user',
  PERMISSION: 'phoenix_permission',
  PERMISSION_GROUP: 'phoenix_permission_group',
  PLAN: 'phoenix_plan',
} as const;

/**
 * 表名类型（用于类型检查）
 */
export type TableName = typeof PHOENIX_TABLE[keyof typeof PHOENIX_TABLE];

