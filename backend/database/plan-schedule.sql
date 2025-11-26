-- PostgreSQL 计划排期表创建脚本
-- 数据库名: phoenix-function-develop
-- 用户: phoenix-function-develop

-- ============================================
-- 创建 plan_schedules 表（计划排期主表）
-- ============================================
CREATE TABLE IF NOT EXISTS plan_schedules (
  id SERIAL PRIMARY KEY,
  "planId" INTEGER NOT NULL,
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
  "deletedAt" TIMESTAMP,
  
  -- 索引
  CONSTRAINT uk_plan_schedules_plan_id UNIQUE ("planId")
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_plan_schedules_function_id ON plan_schedules("functionId");
CREATE INDEX IF NOT EXISTS idx_plan_schedules_start_date ON plan_schedules("startDate");
CREATE INDEX IF NOT EXISTS idx_plan_schedules_end_date ON plan_schedules("endDate");
CREATE INDEX IF NOT EXISTS idx_plan_schedules_target_year ON plan_schedules("targetYear");
CREATE INDEX IF NOT EXISTS idx_plan_schedules_develop_group ON plan_schedules("developGroup");
CREATE INDEX IF NOT EXISTS idx_plan_schedules_status ON plan_schedules(status);
CREATE INDEX IF NOT EXISTS idx_plan_schedules_created_at ON plan_schedules("createdAt");

-- 添加字段注释
COMMENT ON TABLE plan_schedules IS '计划排期表';
COMMENT ON COLUMN plan_schedules."planId" IS '计划ID（前端生成的唯一ID）';
COMMENT ON COLUMN plan_schedules."planName" IS '计划名称';
COMMENT ON COLUMN plan_schedules."startDate" IS '开始日期';
COMMENT ON COLUMN plan_schedules."endDate" IS '结束日期';
COMMENT ON COLUMN plan_schedules."functionId" IS '关联功能ID';
COMMENT ON COLUMN plan_schedules."functionName" IS '关联功能名称';
COMMENT ON COLUMN plan_schedules."targetYear" IS '目标年份';
COMMENT ON COLUMN plan_schedules."developGroup" IS '开发分组';
COMMENT ON COLUMN plan_schedules.status IS '计划状态（未开始/进行中/已完成/已取消）';
COMMENT ON COLUMN plan_schedules.progress IS '进度（0-100）';
COMMENT ON COLUMN plan_schedules.remark IS '备注';
COMMENT ON COLUMN plan_schedules.color IS '颜色';
COMMENT ON COLUMN plan_schedules."createdAt" IS '创建时间';
COMMENT ON COLUMN plan_schedules."updatedAt" IS '更新时间';
COMMENT ON COLUMN plan_schedules."deletedAt" IS '删除时间（软删除）';

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE plan_schedules TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE plan_schedules_id_seq TO "phoenix-function-develop";

-- 创建触发器（自动更新 updatedAt）
DROP TRIGGER IF EXISTS update_plan_schedules_updated_at ON plan_schedules;
CREATE TRIGGER update_plan_schedules_updated_at 
  BEFORE UPDATE ON plan_schedules 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 创建 plan_schedule_config 表（计划排期配置表）
-- ============================================
CREATE TABLE IF NOT EXISTS plan_schedule_config (
  id SERIAL PRIMARY KEY,
  "lastPlanId" INTEGER NOT NULL DEFAULT 0,
  "currentYear" INTEGER NOT NULL DEFAULT 2026,
  "leftColumnWidth" INTEGER NOT NULL DEFAULT 200,
  "viewMode" VARCHAR(20) NOT NULL DEFAULT 'timeline',
  "tableWidth" INTEGER NOT NULL DEFAULT 1000,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- 只保留一条配置记录
  CONSTRAINT uk_plan_schedule_config_single UNIQUE (id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_plan_schedule_config_current_year ON plan_schedule_config("currentYear");

-- 添加字段注释
COMMENT ON TABLE plan_schedule_config IS '计划排期配置表（单例模式，只保留一条记录）';
COMMENT ON COLUMN plan_schedule_config."lastPlanId" IS '最后一个计划ID';
COMMENT ON COLUMN plan_schedule_config."currentYear" IS '当前年份';
COMMENT ON COLUMN plan_schedule_config."leftColumnWidth" IS '左侧列宽度';
COMMENT ON COLUMN plan_schedule_config."viewMode" IS '视图模式（timeline/list）';
COMMENT ON COLUMN plan_schedule_config."tableWidth" IS '表格宽度';

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE plan_schedule_config TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE plan_schedule_config_id_seq TO "phoenix-function-develop";

-- 创建触发器（自动更新 updatedAt）
DROP TRIGGER IF EXISTS update_plan_schedule_config_updated_at ON plan_schedule_config;
CREATE TRIGGER update_plan_schedule_config_updated_at 
  BEFORE UPDATE ON plan_schedule_config 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- 插入默认配置记录
INSERT INTO plan_schedule_config (id, "lastPlanId", "currentYear", "leftColumnWidth", "viewMode", "tableWidth")
VALUES (1, 0, 2026, 200, 'timeline', 1000)
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 创建 plan_schedule_change_logs 表（计划排期变更日志表）
-- ============================================
CREATE TABLE IF NOT EXISTS plan_schedule_change_logs (
  id SERIAL PRIMARY KEY,
  "planId" INTEGER NOT NULL,
  "planName" VARCHAR(500),
  changes JSONB NOT NULL,
  "changeUser" VARCHAR(100),
  "tag" VARCHAR(20), -- 操作类型标签：新增、删除、变更
  "changeTime" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_plan_schedule_change_logs_plan_id ON plan_schedule_change_logs("planId");
CREATE INDEX IF NOT EXISTS idx_plan_schedule_change_logs_change_time ON plan_schedule_change_logs("changeTime");
CREATE INDEX IF NOT EXISTS idx_plan_schedule_change_logs_created_at ON plan_schedule_change_logs("createdAt");
CREATE INDEX IF NOT EXISTS idx_plan_schedule_change_logs_changes ON plan_schedule_change_logs USING GIN(changes);
CREATE INDEX IF NOT EXISTS idx_plan_schedule_change_logs_change_user ON plan_schedule_change_logs("changeUser");
CREATE INDEX IF NOT EXISTS idx_plan_schedule_change_logs_tag ON plan_schedule_change_logs("tag"); -- 新增标签索引

-- 添加字段注释
COMMENT ON TABLE plan_schedule_change_logs IS '计划排期变更日志表';
COMMENT ON COLUMN plan_schedule_change_logs."planId" IS '计划ID';
COMMENT ON COLUMN plan_schedule_change_logs."planName" IS '计划名称';
COMMENT ON COLUMN plan_schedule_change_logs.changes IS '变更详情（JSONB格式，包含字段、旧值、新值）';
COMMENT ON COLUMN plan_schedule_change_logs."changeUser" IS '变更人（操作变更的用户）';
COMMENT ON COLUMN plan_schedule_change_logs."tag" IS '操作类型标签：新增、删除、变更';
COMMENT ON COLUMN plan_schedule_change_logs."changeTime" IS '变更时间';
COMMENT ON COLUMN plan_schedule_change_logs."createdAt" IS '创建时间';

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE plan_schedule_change_logs TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE plan_schedule_change_logs_id_seq TO "phoenix-function-develop";

