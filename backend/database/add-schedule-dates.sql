-- 为 phoenix_functions 表新增排期开始与结束日期字段

ALTER TABLE IF EXISTS phoenix_functions
    ADD COLUMN IF NOT EXISTS "scheduleStartDate" DATE,
    ADD COLUMN IF NOT EXISTS "scheduleEndDate" DATE;

COMMENT ON COLUMN phoenix_functions."scheduleStartDate" IS '排期开始日期';
COMMENT ON COLUMN phoenix_functions."scheduleEndDate" IS '排期结束日期';

