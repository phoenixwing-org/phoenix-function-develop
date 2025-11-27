-- ============================================
-- 初始化 phoenix_permission 表（权限点表）
-- 独立脚本：可在已存在数据库上单独执行
-- ============================================

-- 依赖：已存在通用更新时间触发器函数 update_updated_at_column()
-- 如果还未创建，请先在 init.sql 中执行对应函数创建语句。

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


