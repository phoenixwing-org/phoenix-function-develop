-- ============================================
-- Phoenix 用户表测试数据
-- 文件名: init_users_data.sql
-- 说明: 插入测试用的用户数据
-- ============================================

-- 注意：密码使用 bcrypt 加密（salt rounds=10）
-- 密码对应关系：
--   admin123 -> $2b$10$833kcqM2VEWfmYo2d7I70.R5uKv4HdygnsMZ.1HdDWpaVA.vNd9x.
--   editor123 -> $2b$10$.cInizsn64fXO6hThBhVT.bvku0LoVi09JWXm89SfxnPAvFN5JAfq
--   viewer123 -> $2b$10$wle0rRr5F04zVrrJadcyPuZQ1cEiaL1Hk.emx1pRuB7H1q2qaSOmy
--   test123 -> $2b$10$sy/.7XlzX4uC9qUH55s8GOz8oiLJrvLSvl4OayinVL.mbl8by4Cfe

-- 清空现有数据（可选，仅用于测试环境）
-- TRUNCATE TABLE phoenix_users RESTART IDENTITY CASCADE;

-- 插入测试用户
INSERT INTO phoenix_users (username, "realName", role, status, password, "createdAt", "updatedAt")
VALUES
  -- 管理员用户
  (
    'admin',
    '系统管理员',
    'admin',
    'active',
    '$2b$10$833kcqM2VEWfmYo2d7I70.R5uKv4HdygnsMZ.1HdDWpaVA.vNd9x.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  -- 可修改用户
  (
    'editor1',
    '编辑用户1',
    'editor',
    'active',
    '$2b$10$.cInizsn64fXO6hThBhVT.bvku0LoVi09JWXm89SfxnPAvFN5JAfq',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'editor2',
    '编辑用户2',
    'editor',
    'active',
    '$2b$10$.cInizsn64fXO6hThBhVT.bvku0LoVi09JWXm89SfxnPAvFN5JAfq',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  -- 浏览用户
  (
    'viewer1',
    '浏览用户1',
    'viewer',
    'active',
    '$2b$10$wle0rRr5F04zVrrJadcyPuZQ1cEiaL1Hk.emx1pRuB7H1q2qaSOmy',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'viewer2',
    '浏览用户2',
    'viewer',
    'active',
    '$2b$10$wle0rRr5F04zVrrJadcyPuZQ1cEiaL1Hk.emx1pRuB7H1q2qaSOmy',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  -- 待审批用户（模拟飞书首次登录）
  (
    'feishu_pending_001',
    '待审批用户1',
    'pending',
    'pending',
    NULL,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'feishu_pending_002',
    '待审批用户2',
    'pending',
    'pending',
    NULL,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  -- 禁用用户
  (
    'disabled_user',
    '禁用用户',
    'viewer',
    'disabled',
    '$2b$10$sy/.7XlzX4uC9qUH55s8GOz8oiLJrvLSvl4OayinVL.mbl8by4Cfe',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  )
ON CONFLICT (username) DO NOTHING;

-- 查询插入的用户（验证）
SELECT 
  id,
  username,
  "realName",
  role,
  status,
  CASE WHEN password IS NULL THEN '无密码' ELSE '已设置密码' END AS password_status,
  "feishuUserId",
  "createdAt"
FROM phoenix_users
ORDER BY id;

-- ============================================
-- 用户说明
-- ============================================
-- 
-- 管理员用户：
--   用户名: admin
--   密码: admin123
--   角色: admin (管理员)
--   状态: active (激活)
-- 
-- 可修改用户：
--   用户名: editor1, editor2
--   密码: editor123
--   角色: editor (可修改用户)
--   状态: active (激活)
-- 
-- 浏览用户：
--   用户名: viewer1, viewer2
--   密码: viewer123
--   角色: viewer (浏览用户)
--   状态: active (激活)
-- 
-- 待审批用户：
--   用户名: feishu_pending_001, feishu_pending_002
--   密码: 无（飞书登录用户）
--   角色: pending (待审批)
--   状态: pending (待审批)
-- 
-- 禁用用户：
--   用户名: disabled_user
--   密码: test123
--   角色: viewer (浏览用户)
--   状态: disabled (禁用)
-- 
-- ============================================

