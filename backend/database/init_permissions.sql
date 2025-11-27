-- ============================================
-- 初始化 phoenix_permissions 表（权限点表）
-- 独立脚本：可在已存在数据库上单独执行
-- ============================================

-- 依赖：已存在通用更新时间触发器函数 update_updated_at_column()
-- 如果还未创建，请先在 init.sql 中执行对应函数创建语句。

CREATE TABLE IF NOT EXISTS phoenix_permissions (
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
CREATE INDEX IF NOT EXISTS idx_phoenix_permissions_code ON phoenix_permissions(code);
CREATE INDEX IF NOT EXISTS idx_phoenix_permissions_module ON phoenix_permissions(module);
CREATE INDEX IF NOT EXISTS idx_phoenix_permissions_action ON phoenix_permissions(action);
CREATE INDEX IF NOT EXISTS idx_phoenix_permissions_enabled ON phoenix_permissions(enabled);

-- 字段注释
COMMENT ON COLUMN phoenix_permissions.code IS '权限代码，例如 data.update';
COMMENT ON COLUMN phoenix_permissions.module IS '所属模块，例如 data/users/config';
COMMENT ON COLUMN phoenix_permissions.action IS '动作，例如 view/create/update/delete/import/export';
COMMENT ON COLUMN phoenix_permissions.enabled IS '是否启用（废弃权限点会标记为 false）';

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE phoenix_permissions TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_permissions_id_seq TO "phoenix-function-develop";

-- 创建更新时间触发器
DROP TRIGGER IF EXISTS update_phoenix_permissions_updated_at ON phoenix_permissions;
CREATE TRIGGER update_phoenix_permissions_updated_at
  BEFORE UPDATE ON phoenix_permissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();


