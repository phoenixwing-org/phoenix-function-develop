-- Phoenix Function Develop：功能列表只读基础结构。
-- Pah SQL v1 由 Host 在单一 PostgreSQL 事务内执行；本文件不得包含 BEGIN/COMMIT。
-- 仅创建缺失结构，不导入、修正或删除业务数据。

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
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_phoenix_function_competitor ON phoenix_function (competitor);
CREATE INDEX IF NOT EXISTS idx_phoenix_function_targetYear ON phoenix_function ("targetYear");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_clientGroup ON phoenix_function ("clientGroup");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_tag ON phoenix_function (tag);
CREATE INDEX IF NOT EXISTS idx_phoenix_function_developGroup ON phoenix_function ("developGroup");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_fatherFunctionId ON phoenix_function ("fatherFunctionId");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_adoptedEvaluationId ON phoenix_function ("adoptedEvaluationId");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_attributes ON phoenix_function USING GIN (attributes);

CREATE TABLE IF NOT EXISTS phoenix_config (
  id SERIAL PRIMARY KEY,
  "configKey" VARCHAR(100) NOT NULL UNIQUE,
  "configValue" JSONB NOT NULL,
  description TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedBy" VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_phoenix_config_key ON phoenix_config ("configKey");
