-- PostgreSQL 数据库初始化脚本
-- 数据库名: phoenix-function-develop
-- 用户: phoenix-function-develop

-- 创建数据库（需要在 postgres 用户下执行）
-- CREATE DATABASE "phoenix-function-develop";

-- 创建用户（需要在 postgres 用户下执行）
-- CREATE USER "phoenix-function-develop" WITH PASSWORD 'your_secure_password';

-- 授予数据库权限
-- GRANT ALL PRIVILEGES ON DATABASE "phoenix-function-develop" TO "phoenix-function-develop";

-- 连接到数据库 phoenix-function-develop 后执行以下 SQL

-- ============================================
-- 更新时间自动更新触发器函数（使用小驼峰字段名）
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- ============================================
-- 1. 创建 phoenix_function 表（原 functions 表）
-- ============================================
CREATE TABLE IF NOT EXISTS phoenix_function (
  id SERIAL PRIMARY KEY,
  "functionName" VARCHAR(500) NOT NULL,
  competitor VARCHAR(200) NOT NULL,
  "competitorMore" TEXT,
  "targetYear" INTEGER NOT NULL,
  phase VARCHAR(100),
  "personMonths" NUMERIC(10, 2) NOT NULL DEFAULT 0,
  "outsourceCost" NUMERIC(15, 2) NOT NULL DEFAULT 0,
  "clientGroup" VARCHAR(200) NOT NULL,
  tag VARCHAR(200) NOT NULL,
  "developGroup" VARCHAR(200) NOT NULL,
  "fatherFunctionId" INTEGER NOT NULL DEFAULT 0,
  "fatherFunctionName" VARCHAR(500),
  attributes JSONB,
  remark TEXT,
  "requirementDetail" TEXT,
  "adoptedEvaluationId" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP
  
  -- 注意：不创建外键约束，允许非严格数据
  -- 如果需要外键约束，可以取消下面的注释：
  -- CONSTRAINT fk_father_function FOREIGN KEY ("fatherFunctionId") 
  --   REFERENCES phoenix_function(id) ON DELETE SET NULL
);

-- 创建索引（使用小驼峰字段名）
CREATE INDEX IF NOT EXISTS idx_phoenix_function_competitor ON phoenix_function(competitor);
CREATE INDEX IF NOT EXISTS idx_phoenix_function_targetYear ON phoenix_function("targetYear");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_clientGroup ON phoenix_function("clientGroup");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_tag ON phoenix_function(tag);
CREATE INDEX IF NOT EXISTS idx_phoenix_function_developGroup ON phoenix_function("developGroup");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_fatherFunctionId ON phoenix_function("fatherFunctionId");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_adoptedEvaluationId ON phoenix_function("adoptedEvaluationId");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_createdAt ON phoenix_function("createdAt");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_attributes ON phoenix_function USING GIN(attributes);

-- 添加字段注释
COMMENT ON COLUMN phoenix_function."fatherFunctionId" IS '父功能ID（0表示没有父功能）';
COMMENT ON COLUMN phoenix_function."adoptedEvaluationId" IS '采纳的评估记录ID（0表示未采纳）';

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE phoenix_function TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_function_id_seq TO "phoenix-function-develop";

-- 创建触发器
DROP TRIGGER IF EXISTS update_phoenix_function_updated_at ON phoenix_function;
CREATE TRIGGER update_phoenix_function_updated_at 
  BEFORE UPDATE ON phoenix_function 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 2. 创建 phoenix_config 表
-- ============================================
CREATE TABLE IF NOT EXISTS phoenix_config (
    id SERIAL PRIMARY KEY,
    "configKey" VARCHAR(100) NOT NULL UNIQUE,
    "configValue" JSONB NOT NULL,
    description TEXT,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" VARCHAR(100)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_phoenix_config_key ON phoenix_config("configKey");

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE phoenix_config TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_config_id_seq TO "phoenix-function-develop";

-- 创建更新时间触发器
DROP TRIGGER IF EXISTS update_phoenix_config_updated_at ON phoenix_config;
CREATE TRIGGER update_phoenix_config_updated_at 
  BEFORE UPDATE ON phoenix_config 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 3. 创建 phoenix_action 表
-- ============================================
CREATE TABLE IF NOT EXISTS phoenix_action (
    id SERIAL PRIMARY KEY,
    module VARCHAR(100) NOT NULL,
    "targetId" INTEGER NOT NULL,
    "actionType" VARCHAR(50) NOT NULL,
    changes JSONB NOT NULL,
    author VARCHAR(100),
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    description TEXT
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_phoenix_action_module ON phoenix_action(module);
CREATE INDEX IF NOT EXISTS idx_phoenix_action_targetId ON phoenix_action("targetId");
CREATE INDEX IF NOT EXISTS idx_phoenix_action_createdAt ON phoenix_action("createdAt");
CREATE INDEX IF NOT EXISTS idx_phoenix_action_module_target ON phoenix_action(module, "targetId");
CREATE INDEX IF NOT EXISTS idx_phoenix_action_actionType ON phoenix_action("actionType");

-- 创建 JSONB 字段的 GIN 索引（用于高效查询 changes 字段）
CREATE INDEX IF NOT EXISTS idx_phoenix_action_changes ON phoenix_action USING GIN(changes);

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE phoenix_action TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_action_id_seq TO "phoenix-function-develop";

-- 创建更新时间触发器
DROP TRIGGER IF EXISTS update_phoenix_action_updated_at ON phoenix_action;
CREATE TRIGGER update_phoenix_action_updated_at 
  BEFORE UPDATE ON phoenix_action 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 4. 创建 phoenix_evaluation 表
-- ============================================
CREATE TABLE IF NOT EXISTS phoenix_evaluation (
    id SERIAL PRIMARY KEY,
    "functionId" INTEGER NOT NULL,
    evaluator VARCHAR(100) NOT NULL,
    "evaluatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "personMonths" NUMERIC(10, 2) NOT NULL DEFAULT 0,
    "outsourceCost" NUMERIC(15, 2) NOT NULL DEFAULT 0,
    reason TEXT,
    status VARCHAR(20) DEFAULT 'draft',
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_phoenix_evaluation_functionId ON phoenix_evaluation("functionId");
CREATE INDEX IF NOT EXISTS idx_phoenix_evaluation_evaluator ON phoenix_evaluation(evaluator);
CREATE INDEX IF NOT EXISTS idx_phoenix_evaluation_evaluatedAt ON phoenix_evaluation("evaluatedAt");
CREATE INDEX IF NOT EXISTS idx_phoenix_evaluation_status ON phoenix_evaluation(status);

-- 外键约束（可选）
-- ALTER TABLE phoenix_evaluation ADD CONSTRAINT fk_evaluations_function 
--   FOREIGN KEY ("functionId") REFERENCES phoenix_function(id) ON DELETE CASCADE;

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE phoenix_evaluation TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_evaluation_id_seq TO "phoenix-function-develop";

-- 为现有表添加 adopted 相关字段（如果表已存在）
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'phoenix_evaluation') THEN
        -- 添加 adopted 字段
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'phoenix_evaluation' AND column_name = 'adopted') THEN
            ALTER TABLE phoenix_evaluation ADD COLUMN adopted BOOLEAN DEFAULT FALSE;
        END IF;
        -- 添加 adoptedAt 字段
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'phoenix_evaluation' AND column_name = 'adoptedAt') THEN
            ALTER TABLE phoenix_evaluation ADD COLUMN "adoptedAt" TIMESTAMP;
        END IF;
        -- 添加 adoptedBy 字段
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'phoenix_evaluation' AND column_name = 'adoptedBy') THEN
            ALTER TABLE phoenix_evaluation ADD COLUMN "adoptedBy" VARCHAR(100);
        END IF;
    END IF;
END $$;

-- 创建更新时间触发器
DROP TRIGGER IF EXISTS update_phoenix_evaluation_updated_at ON phoenix_evaluation;
CREATE TRIGGER update_phoenix_evaluation_updated_at 
  BEFORE UPDATE ON phoenix_evaluation 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 5. 创建 phoenix_user 表（用户表）
-- ============================================
CREATE TABLE IF NOT EXISTS phoenix_user (
  id SERIAL PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  "realName" VARCHAR(100) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'pending',
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  password VARCHAR(255),
  "feishuUserId" VARCHAR(100) UNIQUE,
  "feishuOpenId" VARCHAR(100) UNIQUE,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_phoenix_user_username ON phoenix_user(username);
CREATE INDEX IF NOT EXISTS idx_phoenix_user_role ON phoenix_user(role);
CREATE INDEX IF NOT EXISTS idx_phoenix_user_status ON phoenix_user(status);
CREATE INDEX IF NOT EXISTS idx_phoenix_user_feishuUserId ON phoenix_user("feishuUserId");
CREATE INDEX IF NOT EXISTS idx_phoenix_user_feishuOpenId ON phoenix_user("feishuOpenId");

-- 添加字段注释
COMMENT ON COLUMN phoenix_user.role IS '角色：admin(管理员), editor(可修改用户), viewer(浏览用户), pending(待审批)';
COMMENT ON COLUMN phoenix_user.status IS '状态：active(激活), pending(待审批), disabled(禁用)';
COMMENT ON COLUMN phoenix_user.password IS '密码（加密存储，普通登录用）';
COMMENT ON COLUMN phoenix_user."feishuUserId" IS '飞书用户ID';
COMMENT ON COLUMN phoenix_user."feishuOpenId" IS '飞书OpenID';

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE phoenix_user TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_user_id_seq TO "phoenix-function-develop";

-- 创建更新时间触发器
DROP TRIGGER IF EXISTS update_phoenix_user_updated_at ON phoenix_user;
CREATE TRIGGER update_phoenix_user_updated_at 
  BEFORE UPDATE ON phoenix_user 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();


-- ============================================
-- 6. 创建 phoenix_permission 表（权限点表）
-- ============================================
CREATE TABLE IF NOT EXISTS phoenix_permission (
  id SERIAL PRIMARY KEY,
  code VARCHAR(100) NOT NULL UNIQUE,
  module VARCHAR(50) NOT NULL,
  action VARCHAR(50) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_phoenix_permission_code ON phoenix_permission(code);
CREATE INDEX IF NOT EXISTS idx_phoenix_permission_module ON phoenix_permission(module);
CREATE INDEX IF NOT EXISTS idx_phoenix_permission_action ON phoenix_permission(action);
CREATE INDEX IF NOT EXISTS idx_phoenix_permission_enabled ON phoenix_permission(enabled);

-- 字段注释
COMMENT ON COLUMN phoenix_permission.code IS '权限代码，例如 data.update';
COMMENT ON COLUMN phoenix_permission.module IS '所属模块，例如 data/users/config';
COMMENT ON COLUMN phoenix_permission.action IS '动作，例如 view/create/update/delete/import/export';
COMMENT ON COLUMN phoenix_permission.enabled IS '是否启用（废弃权限点会标记为 false）';

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE phoenix_permission TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_permission_id_seq TO "phoenix-function-develop";

-- 创建更新时间触发器
DROP TRIGGER IF EXISTS update_phoenix_permission_updated_at ON phoenix_permission;
CREATE TRIGGER update_phoenix_permission_updated_at
  BEFORE UPDATE ON phoenix_permission
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 7. 创建 phoenix_plan 表（年度计划排期主表）
-- ============================================
CREATE TABLE IF NOT EXISTS phoenix_plan (
  id SERIAL PRIMARY KEY,
  "planId" INTEGER NOT NULL UNIQUE,
  "planName" VARCHAR(500),
  "startDate" DATE NOT NULL,
  "endDate" DATE NOT NULL,
  "functionId" INTEGER,
  "functionName" VARCHAR(500),
  "targetYear" INTEGER,
  "developGroup" VARCHAR(200),
  status VARCHAR(50) DEFAULT '未开始',
  progress NUMERIC(5, 2) DEFAULT 0,
  remark TEXT,
  color VARCHAR(50),
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_phoenix_plan_planId ON phoenix_plan("planId");
CREATE INDEX IF NOT EXISTS idx_phoenix_plan_targetYear ON phoenix_plan("targetYear");
CREATE INDEX IF NOT EXISTS idx_phoenix_plan_functionId ON phoenix_plan("functionId");
CREATE INDEX IF NOT EXISTS idx_phoenix_plan_status ON phoenix_plan(status);

-- 字段注释
COMMENT ON TABLE phoenix_plan IS '年度计划排期主表';
COMMENT ON COLUMN phoenix_plan."planId" IS '前端使用的计划ID（业务ID）';
COMMENT ON COLUMN phoenix_plan."functionId" IS '关联的功能ID';
COMMENT ON COLUMN phoenix_plan.status IS '计划状态，例如：未开始/进行中/已完成';
COMMENT ON COLUMN phoenix_plan.progress IS '进度百分比';

-- 授权
GRANT ALL PRIVILEGES ON TABLE phoenix_plan TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_plan_id_seq TO "phoenix-function-develop";

-- 更新时间触发器
DROP TRIGGER IF EXISTS update_phoenix_plan_updated_at ON phoenix_plan;
CREATE TRIGGER update_phoenix_plan_updated_at
  BEFORE UPDATE ON phoenix_plan
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();


