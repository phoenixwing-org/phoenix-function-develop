-- ============================================
-- 将 phoenix_* 表名从复数改为单数的迁移脚本
-- 执行前请先备份数据库
-- ============================================

BEGIN;

-- ============================================
-- 1. phoenix_functions -> phoenix_function
-- ============================================

-- 表
ALTER TABLE phoenix_functions RENAME TO phoenix_function;

-- 序列
ALTER SEQUENCE phoenix_functions_id_seq RENAME TO phoenix_function_id_seq;

-- 索引
ALTER INDEX idx_phoenix_functions_competitor          RENAME TO idx_phoenix_function_competitor;
ALTER INDEX idx_phoenix_functions_targetYear          RENAME TO idx_phoenix_function_targetYear;
ALTER INDEX idx_phoenix_functions_clientGroup         RENAME TO idx_phoenix_function_clientGroup;
ALTER INDEX idx_phoenix_functions_tag                 RENAME TO idx_phoenix_function_tag;
ALTER INDEX idx_phoenix_functions_developGroup        RENAME TO idx_phoenix_function_developGroup;
ALTER INDEX idx_phoenix_functions_fatherFunctionId    RENAME TO idx_phoenix_function_fatherFunctionId;
ALTER INDEX idx_phoenix_functions_adoptedEvaluationId RENAME TO idx_phoenix_function_adoptedEvaluationId;
ALTER INDEX idx_phoenix_functions_createdAt           RENAME TO idx_phoenix_function_createdAt;
ALTER INDEX idx_phoenix_functions_attributes          RENAME TO idx_phoenix_function_attributes;

-- 触发器
ALTER TRIGGER update_phoenix_functions_updated_at
ON phoenix_function
RENAME TO update_phoenix_function_updated_at;

-- ============================================
-- 2. phoenix_actions -> phoenix_action
-- ============================================

ALTER TABLE phoenix_actions RENAME TO phoenix_action;
ALTER SEQUENCE phoenix_actions_id_seq RENAME TO phoenix_action_id_seq;

ALTER INDEX idx_phoenix_actions_module        RENAME TO idx_phoenix_action_module;
ALTER INDEX idx_phoenix_actions_targetId      RENAME TO idx_phoenix_action_targetId;
ALTER INDEX idx_phoenix_actions_createdAt     RENAME TO idx_phoenix_action_createdAt;
ALTER INDEX idx_phoenix_actions_module_target RENAME TO idx_phoenix_action_module_target;
ALTER INDEX idx_phoenix_actions_actionType    RENAME TO idx_phoenix_action_actionType;
ALTER INDEX idx_phoenix_actions_changes       RENAME TO idx_phoenix_action_changes;

ALTER TRIGGER update_phoenix_actions_updated_at
ON phoenix_action
RENAME TO update_phoenix_action_updated_at;

-- ============================================
-- 3. phoenix_evaluations -> phoenix_evaluation
-- ============================================

ALTER TABLE phoenix_evaluations RENAME TO phoenix_evaluation;
ALTER SEQUENCE phoenix_evaluations_id_seq RENAME TO phoenix_evaluation_id_seq;

ALTER INDEX idx_phoenix_evaluations_functionId  RENAME TO idx_phoenix_evaluation_functionId;
ALTER INDEX idx_phoenix_evaluations_evaluator   RENAME TO idx_phoenix_evaluation_evaluator;
ALTER INDEX idx_phoenix_evaluations_evaluatedAt RENAME TO idx_phoenix_evaluation_evaluatedAt;
ALTER INDEX idx_phoenix_evaluations_status      RENAME TO idx_phoenix_evaluation_status;

ALTER TRIGGER update_phoenix_evaluations_updated_at
ON phoenix_evaluation
RENAME TO update_phoenix_evaluation_updated_at;

-- 如果之前有显式外键约束名，可以在这里重命名（按你真实约束名改）：
-- ALTER TABLE phoenix_evaluation
--   RENAME CONSTRAINT fk_evaluations_function TO fk_evaluation_function;

-- ============================================
-- 4. phoenix_users -> phoenix_user
-- ============================================

ALTER TABLE phoenix_users RENAME TO phoenix_user;
ALTER SEQUENCE phoenix_users_id_seq RENAME TO phoenix_user_id_seq;

ALTER INDEX idx_phoenix_users_username      RENAME TO idx_phoenix_user_username;
ALTER INDEX idx_phoenix_users_role          RENAME TO idx_phoenix_user_role;
ALTER INDEX idx_phoenix_users_status        RENAME TO idx_phoenix_user_status;
ALTER INDEX idx_phoenix_users_feishuUserId  RENAME TO idx_phoenix_user_feishuUserId;
ALTER INDEX idx_phoenix_users_feishuOpenId  RENAME TO idx_phoenix_user_feishuOpenId;

ALTER TRIGGER update_phoenix_users_updated_at
ON phoenix_user
RENAME TO update_phoenix_user_updated_at;

-- ============================================
-- 5. phoenix_permissions -> phoenix_permission
-- ============================================

ALTER TABLE phoenix_permissions RENAME TO phoenix_permission;
ALTER SEQUENCE phoenix_permissions_id_seq RENAME TO phoenix_permission_id_seq;

ALTER INDEX idx_phoenix_permissions_code    RENAME TO idx_phoenix_permission_code;
ALTER INDEX idx_phoenix_permissions_module  RENAME TO idx_phoenix_permission_module;
ALTER INDEX idx_phoenix_permissions_action  RENAME TO idx_phoenix_permission_action;
ALTER INDEX idx_phoenix_permissions_enabled RENAME TO idx_phoenix_permission_enabled;

ALTER TRIGGER update_phoenix_permissions_updated_at
ON phoenix_permission
RENAME TO update_phoenix_permission_updated_at;

COMMIT;