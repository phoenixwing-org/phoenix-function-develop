-- ============================================
-- 初始化 phoenix_plan 表（年度计划排期主表）
-- 独立脚本：可在已存在数据库上单独执行
-- ============================================

-- 依赖：已存在通用更新时间触发器函数 update_updated_at_column()
-- 如果还未创建，请先在 init.sql 中执行对应函数创建语句。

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
DROp TRIGGER IF EXISTS update_phoenix_plan_updated_at ON phoenix_plan;
CREATE TRIGGER update_phoenix_plan_updated_at
  BEFORE UPDATE ON phoenix_plan
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();


