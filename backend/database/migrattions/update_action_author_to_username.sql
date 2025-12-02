-- ============================================
-- 将 phoenix_action 表的 author 字段从 realName 更新为 username
-- 执行前请先备份数据库
-- ============================================

BEGIN;

-- 显示更新前的统计信息
DO $$
DECLARE
  total_count INTEGER;
  matchable_count INTEGER;
  unmatched_count INTEGER;
BEGIN
  -- 统计总记录数
  SELECT COUNT(*) INTO total_count
  FROM phoenix_action
  WHERE author IS NOT NULL;
  
  -- 统计可以匹配的记录数
  SELECT COUNT(*) INTO matchable_count
  FROM phoenix_action a
  WHERE a.author IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM phoenix_user u
      WHERE u."realName" = a.author
    );
  
  -- 统计无法匹配的记录数
  SELECT COUNT(*) INTO unmatched_count
  FROM phoenix_action a
  WHERE a.author IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM phoenix_user u
      WHERE u."realName" = a.author
    );
  
  RAISE NOTICE '更新前统计：总记录数 %，可匹配 %，无法匹配 %', total_count, matchable_count, unmatched_count;
END $$;

-- 通过联表查询，将 action.author（当前是 realName）更新为对应的 username
DO $$
DECLARE
  updated_count INTEGER;
BEGIN
  -- 执行更新
  UPDATE phoenix_action a
  SET author = u.username
  FROM phoenix_user u
  WHERE a.author = u."realName"
    AND a.author IS NOT NULL
    AND u."realName" IS NOT NULL;
  
  -- 获取更新的行数
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  RAISE NOTICE '已更新 % 条记录的 author 字段（从 realName 更新为 username）', updated_count;
END $$;

-- 检查是否有无法匹配的记录（author 值在 user 表中找不到对应的 realName）
DO $$
DECLARE
  unmatched_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO unmatched_count
  FROM phoenix_action a
  WHERE a.author IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM phoenix_user u
      WHERE u."realName" = a.author
    );
  
  IF unmatched_count > 0 THEN
    RAISE NOTICE '警告：有 % 条记录的 author 值无法在 user 表中找到对应的 realName，这些记录未被更新', unmatched_count;
  ELSE
    RAISE NOTICE '所有记录的 author 字段都已成功更新';
  END IF;
END $$;

COMMIT;

-- ============================================
-- 验证更新结果（可选，手动执行）
-- ============================================
-- 1. 查看更新后的数据（检查 author 是否已经是 username）
-- SELECT 
--   a.id,
--   a.author AS current_author,
--   u.username AS expected_username,
--   u."realName" AS original_realname,
--   CASE 
--     WHEN a.author = u.username THEN '已更新为username'
--     WHEN a.author = u."realName" THEN '仍是realName（需要更新）'
--     ELSE '不匹配'
--   END AS status
-- FROM phoenix_action a
-- LEFT JOIN phoenix_user u ON u."realName" = a.author OR u.username = a.author
-- WHERE a.author IS NOT NULL
-- LIMIT 20;

-- 2. 检查哪些记录的 author 值等于某个用户的 realName（需要更新）
-- SELECT 
--   a.id,
--   a.author AS current_author_is_realname,
--   u.username AS should_update_to_username,
--   u."realName" AS matching_realname
-- FROM phoenix_action a
-- INNER JOIN phoenix_user u ON u."realName" = a.author
-- WHERE a.author IS NOT NULL
-- LIMIT 20;
