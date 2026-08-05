-- Phoenix Function Develop：功能评估独立业务表。
-- 评估人只保存 Host 稳定用户 ID；不复制旧站 username/realName，也不自动修改 Host 用户表。
-- Pah 由 Host 在单一 PostgreSQL 事务内执行；本文件不得包含 BEGIN/COMMIT 或业务数据。

CREATE TABLE IF NOT EXISTS phoenix_function_evaluation (
  id SERIAL PRIMARY KEY,
  "functionId" INTEGER NOT NULL,
  "evaluatorUserId" INTEGER NOT NULL,
  "evaluatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "personMonths" NUMERIC(10, 2) NOT NULL DEFAULT 0,
  "outsourceCost" NUMERIC(15, 2) NOT NULL DEFAULT 0,
  reason TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_phoenix_function_evaluation_functionId
  ON phoenix_function_evaluation ("functionId");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_evaluation_evaluatorUserId
  ON phoenix_function_evaluation ("evaluatorUserId");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_evaluation_evaluatedAt
  ON phoenix_function_evaluation ("evaluatedAt");
CREATE INDEX IF NOT EXISTS idx_phoenix_function_evaluation_status
  ON phoenix_function_evaluation (status);
