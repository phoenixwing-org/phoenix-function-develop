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

-- 创建 functions 表（使用小驼峰命名）
CREATE TABLE IF NOT EXISTS functions (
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
  --   REFERENCES functions(id) ON DELETE SET NULL
);

-- 创建索引（使用小驼峰字段名）
CREATE INDEX IF NOT EXISTS idx_functions_competitor ON functions(competitor);
CREATE INDEX IF NOT EXISTS idx_functions_targetYear ON functions("targetYear");
CREATE INDEX IF NOT EXISTS idx_functions_clientGroup ON functions("clientGroup");
CREATE INDEX IF NOT EXISTS idx_functions_tag ON functions(tag);
CREATE INDEX IF NOT EXISTS idx_functions_developGroup ON functions("developGroup");
CREATE INDEX IF NOT EXISTS idx_functions_fatherFunctionId ON functions("fatherFunctionId");
CREATE INDEX IF NOT EXISTS idx_functions_createdAt ON functions("createdAt");
CREATE INDEX IF NOT EXISTS idx_functions_attributes ON functions USING GIN(attributes);

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE functions TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE functions_id_seq TO "phoenix-function-develop";

-- 更新时间自动更新触发器函数（使用小驼峰字段名）
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- 创建触发器
DROP TRIGGER IF EXISTS update_functions_updated_at ON functions;
CREATE TRIGGER update_functions_updated_at 
  BEFORE UPDATE ON functions 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

