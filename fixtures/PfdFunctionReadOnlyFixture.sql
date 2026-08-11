-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
-- SPDX-License-Identifier: Apache-2.0
--
-- 仅用于 Phoenix Admin 的受控开发/validation 验收，绝不属于 Pah migration 或插件运行时制品。
-- 调用方必须使用 psql -X -v ON_ERROR_STOP=1 -f；本脚本自行开启唯一事务。

BEGIN;

DO $$
BEGIN
  IF current_database() NOT IN (
    'pfd_function_fixture_validation_20260803',
    'phoenix_admin_multi_plugin_clean_dev_20260802'
  ) THEN
    RAISE EXCEPTION 'PFD fixture rejected database: %', current_database();
  END IF;

  IF EXISTS (SELECT 1 FROM phoenix_function) THEN
    RAISE EXCEPTION 'PFD fixture requires an empty phoenix_function table';
  END IF;
END
$$;

INSERT INTO phoenix_function (
  "functionName", competitor, "competitorMore", "targetYear", phase,
  "personMonths", "outsourceCost", "clientGroup", tag, "developGroup",
  "fatherFunctionId", "fatherFunctionName", attributes, remark,
  "requirementDetail", "adoptedEvaluationId"
)
VALUES
  (
    'PFD-READONLY-FIXTURE-20260803-A',
    'PFD CAD Alpha', 'PFD CAD Beta', 2026, 'PFD-验证',
    12.00, 120000.00, 'PFD-仿真分析', 'PFD-火焰', 'PFD-核心研发',
    0, NULL,
    '{"fixture":"pfd-readonly-20260803","priority":"high","source":"synthetic"}'::jsonb,
    '仅用于只读 UI 验收的合成记录 A。',
    '# PFD 验收需求 A\n\n- 验证 **Markdown 预览**\n- 覆盖全景图和人员需求分析',
    101
  ),
  (
    'PFD-READONLY-FIXTURE-20260803-B',
    'PFD CAD Gamma', NULL, 2027, 'PFD-规划',
    18.00, 0.00, 'PFD-工程图', 'PFD-时钟', 'PFD-平台研发',
    0, NULL,
    '{"fixture":"pfd-readonly-20260803","priority":"normal","source":"synthetic"}'::jsonb,
    '仅用于只读 UI 验收的合成记录 B。',
    '## PFD 验收需求 B\n\n覆盖第二个年份、分组、开发类型与人月。',
    0
  )
RETURNING id, "functionName";

DO $$
DECLARE
  pfd_count INTEGER;
BEGIN
  SELECT count(*) INTO pfd_count
  FROM phoenix_function
  WHERE attributes @> '{"fixture":"pfd-readonly-20260803"}'::jsonb;
  IF pfd_count <> 2 THEN
    RAISE EXCEPTION 'PFD fixture expected 2 rows, got %', pfd_count;
  END IF;

  IF EXISTS (
    SELECT expected."functionName"
    FROM (VALUES
      ('PFD-READONLY-FIXTURE-20260803-A'),
      ('PFD-READONLY-FIXTURE-20260803-B')
    ) AS expected("functionName")
    EXCEPT
    SELECT "functionName"
    FROM phoenix_function
    WHERE attributes @> '{"fixture":"pfd-readonly-20260803"}'::jsonb
  ) THEN
    RAISE EXCEPTION 'PFD fixture golden business keys are incomplete';
  END IF;
END
$$;

-- Cards: two entities and Markdown requirement details.
SELECT count(*) AS pfd_cards_rows,
       count(*) FILTER (WHERE "requirementDetail" LIKE '%Markdown%') AS pfd_markdown_rows
FROM phoenix_function
WHERE attributes @> '{"fixture":"pfd-readonly-20260803"}'::jsonb;

-- Analysis: two years, two development groups, 30 person-months and 12万元 outsourced cost.
SELECT array_agg(DISTINCT "targetYear" ORDER BY "targetYear") AS pfd_years,
       array_agg(DISTINCT "developGroup" ORDER BY "developGroup") AS pfd_develop_groups,
       sum("personMonths") AS pfd_person_months,
       sum("outsourceCost") AS pfd_outsource_cost
FROM phoenix_function
WHERE attributes @> '{"fixture":"pfd-readonly-20260803"}'::jsonb;

-- Panorama: two independent row/column group values and both cost states.
SELECT array_agg(DISTINCT "clientGroup" ORDER BY "clientGroup") AS pfd_client_groups,
       array_agg(DISTINCT competitor ORDER BY competitor) AS pfd_competitors,
       array_agg(DISTINCT tag ORDER BY tag) AS pfd_tags,
       count(*) FILTER (WHERE "outsourceCost" > 0) AS pfd_outsource_rows,
       count(*) FILTER (WHERE "outsourceCost" = 0) AS pfd_non_outsource_rows
FROM phoenix_function
WHERE attributes @> '{"fixture":"pfd-readonly-20260803"}'::jsonb;

COMMIT;
