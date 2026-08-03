-- Phoenix Function Develop：年度计划与项目排期只读结构。
-- Pah 由 Host 在单一 PostgreSQL 事务内执行；本文件不得包含 BEGIN/COMMIT。
-- 仅创建缺失结构，不导入、修正或删除业务数据。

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
  status VARCHAR(50) NOT NULL DEFAULT '未开始',
  progress NUMERIC(5, 2) DEFAULT 0,
  remark TEXT,
  color VARCHAR(50),
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_phoenix_plan_startDate ON phoenix_plan ("startDate");
CREATE INDEX IF NOT EXISTS idx_phoenix_plan_endDate ON phoenix_plan ("endDate");
CREATE INDEX IF NOT EXISTS idx_phoenix_plan_functionId ON phoenix_plan ("functionId");
CREATE INDEX IF NOT EXISTS idx_phoenix_plan_targetYear ON phoenix_plan ("targetYear");
CREATE INDEX IF NOT EXISTS idx_phoenix_plan_developGroup ON phoenix_plan ("developGroup");
CREATE INDEX IF NOT EXISTS idx_phoenix_plan_deletedAt ON phoenix_plan ("deletedAt");
