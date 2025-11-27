-- ============================================
-- Phoenix 用户表初始化脚本
-- 文件名: init_users_table.sql
-- 说明: 创建 phoenix_user 表及相关索引、触发器
-- ============================================

-- 连接到数据库 phoenix-function-develop 后执行以下 SQL

-- ============================================
-- 更新时间自动更新触发器函数（如果不存在）
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- ============================================
-- 创建 phoenix_user 表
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

-- ============================================
-- 创建索引
-- ============================================
CREATE INDEX IF NOT EXISTS idx_phoenix_user_username ON phoenix_user(username);
CREATE INDEX IF NOT EXISTS idx_phoenix_user_role ON phoenix_user(role);
CREATE INDEX IF NOT EXISTS idx_phoenix_user_status ON phoenix_user(status);
CREATE INDEX IF NOT EXISTS idx_phoenix_user_feishuUserId ON phoenix_user("feishuUserId");
CREATE INDEX IF NOT EXISTS idx_phoenix_user_feishuOpenId ON phoenix_user("feishuOpenId");

-- ============================================
-- 添加字段注释
-- ============================================
COMMENT ON TABLE phoenix_user IS 'Phoenix 用户表';
COMMENT ON COLUMN phoenix_user.id IS '用户ID（主键，自增）';
COMMENT ON COLUMN phoenix_user.username IS '用户名（唯一，用于登录）';
COMMENT ON COLUMN phoenix_user."realName" IS '真实姓名';
COMMENT ON COLUMN phoenix_user.role IS '角色：admin(管理员), editor(可修改用户), viewer(浏览用户), pending(待审批)';
COMMENT ON COLUMN phoenix_user.status IS '状态：active(激活), pending(待审批), disabled(禁用)';
COMMENT ON COLUMN phoenix_user.password IS '密码（加密存储，普通登录用）';
COMMENT ON COLUMN phoenix_user."feishuUserId" IS '飞书用户ID（唯一）';
COMMENT ON COLUMN phoenix_user."feishuOpenId" IS '飞书OpenID（唯一）';
COMMENT ON COLUMN phoenix_user."createdAt" IS '创建时间';
COMMENT ON COLUMN phoenix_user."updatedAt" IS '更新时间';
COMMENT ON COLUMN phoenix_user."deletedAt" IS '删除时间（软删除）';

-- ============================================
-- 授予表权限
-- ============================================
GRANT ALL PRIVILEGES ON TABLE phoenix_user TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE phoenix_user_id_seq TO "phoenix-function-develop";

-- ============================================
-- 创建更新时间触发器
-- ============================================
DROP TRIGGER IF EXISTS update_phoenix_user_updated_at ON phoenix_user;
CREATE TRIGGER update_phoenix_user_updated_at 
  BEFORE UPDATE ON phoenix_user 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 可选：创建初始管理员用户（密码需要手动加密）
-- ============================================
-- 注意：以下 SQL 需要先使用 bcrypt 加密密码后才能执行
-- 示例：密码 "admin123" 的 bcrypt 哈希值（salt rounds=10）
-- 可以使用 Node.js 代码生成：const bcrypt = require('bcrypt'); bcrypt.hash('admin123', 10).then(hash => console.log(hash));
--
-- INSERT INTO phoenix_user (username, "realName", role, status, password)
-- VALUES ('admin', '系统管理员', 'admin', 'active', '$2b$10$YOUR_BCRYPT_HASHED_PASSWORD')
-- ON CONFLICT (username) DO NOTHING;

