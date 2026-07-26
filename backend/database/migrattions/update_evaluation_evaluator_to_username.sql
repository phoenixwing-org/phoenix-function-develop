-- ============================================
-- 将 phoenix_evaluation 表的 evaluator 字段从 realName 更新为 username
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
  FROM phoenix_evaluation
  WHERE evaluator IS NOT NULL;
  
  -- 统计可以匹配的记录数
  SELECT COUNT(*) INTO matchable_count
  FROM phoenix_evaluation e
  WHERE e.evaluator IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM phoenix_user u
      WHERE u."realName" = e.evaluator
    );
  
  -- 统计无法匹配的记录数
  SELECT COUNT(*) INTO unmatched_count
  FROM phoenix_evaluation e
  WHERE e.evaluator IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM phoenix_user u
      WHERE u."realName" = e.evaluator
    );
  
  RAISE NOTICE '更新前统计：总记录数 %，可匹配 %，无法匹配 %', total_count, matchable_count, unmatched_count;
END $$;

-- 通过联表查询，将 evaluation.evaluator（当前是 realName）更新为对应的 username
DO $$
DECLARE
  updated_count INTEGER;
BEGIN
  -- 执行更新
  UPDATE phoenix_evaluation e
  SET evaluator = u.username
  FROM phoenix_user u
  WHERE e.evaluator = u."realName"
    AND e.evaluator IS NOT NULL
    AND u."realName" IS NOT NULL;
  
  -- 获取更新的行数
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  RAISE NOTICE '已更新 % 条记录的 evaluator 字段（从 realName 更新为 username）', updated_count;
END $$;

-- 检查是否有无法匹配的记录（evaluator 值在 user 表中找不到对应的 realName）
DO $$
DECLARE
  unmatched_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO unmatched_count
  FROM phoenix_evaluation e
  WHERE e.evaluator IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM phoenix_user u
      WHERE u."realName" = e.evaluator
    );
  
  IF unmatched_count > 0 THEN
    RAISE NOTICE '警告：有 % 条记录的 evaluator 值无法在 user 表中找到对应的 realName，这些记录未被更新', unmatched_count;
  ELSE
    RAISE NOTICE '所有记录的 evaluator 字段都已成功更新';
  END IF;
END $$;

COMMIT;

-- ============================================
-- 验证更新结果（可选，手动执行）
-- ============================================
-- 1. 查看更新后的数据（检查 evaluator 是否已经是 username）
-- SELECT 
--   e.id,
--   e.evaluator AS current_evaluator,
--   u.username AS expected_username,
--   u."realName" AS original_realname,
--   CASE 
--     WHEN e.evaluator = u.username THEN '已更新为username'
--     WHEN e.evaluator = u."realName" THEN '仍是realName（需要更新）'
--     ELSE '不匹配'
--   END AS status
-- FROM phoenix_evaluation e
-- LEFT JOIN phoenix_user u ON u."realName" = e.evaluator OR u.username = e.evaluator
-- WHERE e.evaluator IS NOT NULL
-- LIMIT 20;

-- 2. 检查哪些记录的 evaluator 值等于某个用户的 realName（需要更新）
-- SELECT 
--   e.id,
--   e.evaluator AS current_evaluator_is_realname,
--   u.username AS should_update_to_username,
--   u."realName" AS matching_realname
-- FROM phoenix_evaluation e
-- INNER JOIN phoenix_user u ON u."realName" = e.evaluator
-- WHERE e.evaluator IS NOT NULL
-- LIMIT 20;

