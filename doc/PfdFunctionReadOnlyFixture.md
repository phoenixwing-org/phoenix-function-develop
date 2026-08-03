# Pfd Function 最小只读验收 Fixture

## 用途与来源

`fixtures/PfdFunctionReadOnlyFixture.sql` 是 Cards、人员需求分析、全景图的**合成开发验收数据**，不是 Legacy 或生产导出数据。字段形状来自冻结 Legacy `eeb1fdece00a0bc43127b0834ef516ccf2c40a75` 的查询/统计/全景图领域测试，以及插件 `0001-pfd-catalog-bootstrap.sql` 的既有表结构。数据不含个人、客户、项目或生产业务信息。

两条固定业务键为：

- `PFD-READONLY-FIXTURE-20260803-A`：2026、仿真分析、核心研发、12 人月、12 万元外包、评估 ID 101、Markdown。
- `PFD-READONLY-FIXTURE-20260803-B`：2027、工程图、平台研发、18 人月、0 外包、未采纳评估、Markdown。

它们共同覆盖两个年份、两个自定义分组、两个开发类型、两个竞争方/标签、成本有无、人月汇总和 Cards 的 Markdown 源码/预览。

## 受控执行契约

只允许以下数据库：

- validation：`pfd_function_fixture_validation_20260803`
- 权威多插件开发库：`phoenix_admin_multi_plugin_clean_dev_20260802`

两份 SQL 都用 `current_database()` 守卫、单一事务和 `ON_ERROR_STOP` 运行。apply 在写前要求 `phoenix_function=0`；因此它的可重试语义是**先执行精确 cleanup，再重新 apply**，不会静默合并或覆盖非 fixture 数据。没有 DDL、用户/角色、Pah registry 或 API 调用。

推荐验证顺序：

1. 在 validation 库确保 `synchronize=false`、`initialize=false`，并运行既有 `0001`（仅缺失结构）后确认 `phoenix_function=0`。
2. `psql -X -v ON_ERROR_STOP=1 -d <allowed-db> -f fixtures/PfdFunctionReadOnlyFixture.sql`；记录返回的精确 ID 与三组黄金查询。
3. 确认 Cards 为 2 行且至少一条 Markdown；Analysis 的年份为 2026/2027、开发类型为两个、人月合计 30、外包费用合计 120000；Panorama 有两个行/列分组、一个有外包和一个无外包条目。
4. 浏览器验收结束后执行 cleanup。它先验证 marker + 两个固定 `functionName`，精确删除 2 条并断言全表为 0。

Sequence 有意**不回退**：不会调用 `setval` 或 `ALTER SEQUENCE`，以免测试清理破坏同库其他已分配 ID。

## 交付给 Node 的完整性信息

提交后由产品任务提供 apply/cleanup 的 SHA-256、产品 commit 和 validation 实测结果。Node 先对 validation 库验证，再按其可信备份/恢复流程向权威开发库单事务装入；Node 不应自行改写 fixture 内容。
