-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
-- SPDX-License-Identifier: Apache-2.0
--
-- 精确清理 PfdFunctionReadOnlyFixture.sql 产生的两条记录；不回退 sequence。

BEGIN;

DO $$
DECLARE
  pfd_count INTEGER;
  pfd_deleted INTEGER;
BEGIN
  IF current_database() NOT IN (
    'pfd_function_fixture_validation_20260803',
    'phoenix_admin_multi_plugin_clean_dev_20260802'
  ) THEN
    RAISE EXCEPTION 'PFD fixture cleanup rejected database: %', current_database();
  END IF;

  SELECT count(*) INTO pfd_count
  FROM phoenix_function
  WHERE attributes @> '{"fixture":"pfd-readonly-20260803"}'::jsonb;
  IF pfd_count <> 2 THEN
    RAISE EXCEPTION 'PFD fixture cleanup expected exactly 2 marked rows, got %', pfd_count;
  END IF;

  IF EXISTS (
    SELECT "functionName"
    FROM phoenix_function
    WHERE attributes @> '{"fixture":"pfd-readonly-20260803"}'::jsonb
    EXCEPT
    SELECT expected."functionName"
    FROM (VALUES
      ('PFD-READONLY-FIXTURE-20260803-A'),
      ('PFD-READONLY-FIXTURE-20260803-B')
    ) AS expected("functionName")
  ) THEN
    RAISE EXCEPTION 'PFD fixture cleanup found unexpected marked business key';
  END IF;

  DELETE FROM phoenix_function
  WHERE attributes @> '{"fixture":"pfd-readonly-20260803"}'::jsonb
    AND "functionName" IN (
      'PFD-READONLY-FIXTURE-20260803-A',
      'PFD-READONLY-FIXTURE-20260803-B'
    );
  GET DIAGNOSTICS pfd_deleted = ROW_COUNT;
  IF pfd_deleted <> 2 THEN
    RAISE EXCEPTION 'PFD fixture cleanup expected 2 deletes, got %', pfd_deleted;
  END IF;

  IF EXISTS (SELECT 1 FROM phoenix_function) THEN
    RAISE EXCEPTION 'PFD fixture cleanup requires phoenix_function=0 after deletion';
  END IF;
END
$$;

COMMIT;

SELECT count(*) AS pfd_remaining_rows FROM phoenix_function;
SELECT last_value, is_called FROM phoenix_function_id_seq;
