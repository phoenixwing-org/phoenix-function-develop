-- 删除外键约束脚本
-- 如果表已经创建了外键约束，执行此脚本可以删除所有外键约束

-- 方法一：删除所有外键约束（推荐）
DO $$
DECLARE
    r RECORD;
BEGIN
    -- 查找 functions 表上的所有外键约束
    FOR r IN (
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'functions'::regclass
        AND contype = 'f'
    ) LOOP
        EXECUTE format('ALTER TABLE functions DROP CONSTRAINT IF EXISTS %I', r.conname);
        RAISE NOTICE '已删除外键约束: %', r.conname;
    END LOOP;
    
    -- 如果没有找到任何约束，输出提示
    IF NOT FOUND THEN
        RAISE NOTICE '未找到外键约束';
    END IF;
END $$;

-- 方法二：直接删除已知的约束名（如果方法一失败）
ALTER TABLE functions DROP CONSTRAINT IF EXISTS FK_aa59bf038ddac20f383f3594725;
ALTER TABLE functions DROP CONSTRAINT IF EXISTS fk_father_function;
ALTER TABLE functions DROP CONSTRAINT IF EXISTS "FK_aa59bf038ddac20f383f3594725";

-- 验证约束是否已删除
SELECT 
    conname AS constraint_name,
    contype AS constraint_type,
    conrelid::regclass AS table_name
FROM pg_constraint
WHERE conrelid = 'functions'::regclass
AND contype = 'f';

-- 如果查询结果为空，说明外键约束已成功删除

