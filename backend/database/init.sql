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
-- 1. 创建 phoenix_functions 表（原 functions 表）
-- ============================================
CREATE TABLE IF NOT EXISTS phoenix_functions (
  id SERIAL PRIMARY KEY,
  "functionName" VARCHAR(500) NOT NULL,
  competitor VARCHAR(200) NOT NULL,
  "competitorMore" TEXT,
  "targetYear" INTEGER NOT NULL,
  phase VARCHAR(100),
  "personMonths" NUMERIC(10, 2),
  "outsourceCost" NUMERIC(15, 2),
  "clientGroup" VARCHAR(200) NOT NULL,
  tag VARCHAR(200) NOT NULL,
  "developGroup" VARCHAR(200) NOT NULL,
  "fatherFunctionId" INTEGER,
  "fatherFunctionName" VARCHAR(500),
  attributes JSONB,
  remark TEXT,
  "requirementDetail" TEXT,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP
  
  -- 注意：不创建外键约束，允许非严格数据
  -- 如果需要外键约束，可以取消下面的注释：
  -- CONSTRAINT fk_father_function FOREIGN KEY ("fatherFunctionId") 
  --   REFERENCES phoenix_functions(id) ON DELETE SET NULL
);

-- 创建索引（使用小驼峰字段名）
CREATE INDEX IF NOT EXISTS idx_phoenix_functions_competitor ON phoenix_functions(competitor);
CREATE INDEX IF NOT EXISTS idx_phoenix_functions_targetYear ON phoenix_functions("targetYear");
CREATE INDEX IF NOT EXISTS idx_phoenix_functions_clientGroup ON phoenix_functions("clientGroup");
CREATE INDEX IF NOT EXISTS idx_phoenix_functions_tag ON phoenix_functions(tag);
CREATE INDEX IF NOT EXISTS idx_phoenix_functions_developGroup ON phoenix_functions("developGroup");
CREATE INDEX IF NOT EXISTS idx_phoenix_functions_fatherFunctionId ON phoenix_functions("fatherFunctionId");
CREATE INDEX IF NOT EXISTS idx_phoenix_functions_createdAt ON phoenix_functions("createdAt");
CREATE INDEX IF NOT EXISTS idx_phoenix_functions_attributes ON phoenix_functions USING GIN(attributes);

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE phoenix_functions TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_functions_id_seq TO "phoenix-function-develop";

-- 创建触发器
DROP TRIGGER IF EXISTS update_phoenix_functions_updated_at ON phoenix_functions;
CREATE TRIGGER update_phoenix_functions_updated_at 
  BEFORE UPDATE ON phoenix_functions 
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
-- 3. 创建 phoenix_actions 表
-- ============================================
CREATE TABLE IF NOT EXISTS phoenix_actions (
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
CREATE INDEX IF NOT EXISTS idx_phoenix_actions_module ON phoenix_actions(module);
CREATE INDEX IF NOT EXISTS idx_phoenix_actions_targetId ON phoenix_actions("targetId");
CREATE INDEX IF NOT EXISTS idx_phoenix_actions_createdAt ON phoenix_actions("createdAt");
CREATE INDEX IF NOT EXISTS idx_phoenix_actions_module_target ON phoenix_actions(module, "targetId");
CREATE INDEX IF NOT EXISTS idx_phoenix_actions_actionType ON phoenix_actions("actionType");

-- 创建 JSONB 字段的 GIN 索引（用于高效查询 changes 字段）
CREATE INDEX IF NOT EXISTS idx_phoenix_actions_changes ON phoenix_actions USING GIN(changes);

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE phoenix_actions TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_actions_id_seq TO "phoenix-function-develop";

-- 创建更新时间触发器
DROP TRIGGER IF EXISTS update_phoenix_actions_updated_at ON phoenix_actions;
CREATE TRIGGER update_phoenix_actions_updated_at 
  BEFORE UPDATE ON phoenix_actions 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 4. 创建 phoenix_evaluations 表
-- ============================================
CREATE TABLE IF NOT EXISTS phoenix_evaluations (
    id SERIAL PRIMARY KEY,
    "functionId" INTEGER NOT NULL,
    evaluator VARCHAR(100) NOT NULL,
    "evaluatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "personMonths" NUMERIC(10, 2),
    "outsourceCost" NUMERIC(15, 2),
    reason TEXT,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_phoenix_evaluations_functionId ON phoenix_evaluations("functionId");
CREATE INDEX IF NOT EXISTS idx_phoenix_evaluations_evaluator ON phoenix_evaluations(evaluator);
CREATE INDEX IF NOT EXISTS idx_phoenix_evaluations_evaluatedAt ON phoenix_evaluations("evaluatedAt");

-- 外键约束（可选）
-- ALTER TABLE phoenix_evaluations ADD CONSTRAINT fk_evaluations_function 
--   FOREIGN KEY ("functionId") REFERENCES phoenix_functions(id) ON DELETE CASCADE;

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE phoenix_evaluations TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_evaluations_id_seq TO "phoenix-function-develop";

-- 创建更新时间触发器
DROP TRIGGER IF EXISTS update_phoenix_evaluations_updated_at ON phoenix_evaluations;
CREATE TRIGGER update_phoenix_evaluations_updated_at 
  BEFORE UPDATE ON phoenix_evaluations 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

