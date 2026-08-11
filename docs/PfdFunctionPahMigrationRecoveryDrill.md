# Pfd Function Pah v2 迁移恢复预演

## 2026-08-02 本机隔离恢复演练：通过

- PostgreSQL：`16.10 (Homebrew)`；只创建并使用 `pfd_pah_catalog_source`、`pfd_pah_catalog_restore` 两个临时库。
- 制品：`0001-pfd-catalog-bootstrap.sql`，原始字节 SHA-256 为 `44aa661a97d1525c18af460e064d1074d64156fa8370dfc60709480f3dcc5184`。
- DDL：两次临时执行均成功；生成 `phoenix_function`、`phoenix_config` 两张表及 12 个索引。SQL 只包含幂等 `CREATE ... IF NOT EXISTS`/索引，不含 DML、授权或破坏性结构变更。
- 黄金数据：source 写入 2 条虚构功能、1 条虚构列表列配置；未读取或修改 `phoenix_admin` 业务表。
- dump/restore：普通 SQL dump 经 `pg_dump --no-owner --no-privileges` 生成；检测到 1 行 `SET transaction_timeout = 0;`，仅过滤该会话参数后恢复，未改写其他内容。
- 一致性：source/restore 的完整列定义、12 个索引、`function_rows=2`、`config_rows=1` 一致；功能 JSON 哈希 `22b90a86a7b5e3fc148c14ccad522e27`，配置 JSON 哈希 `43486fb3a5be55045662d54080c4e374`，逐项 diff 无输出。
- 清理：两库与 `/private/tmp/pfd-pah-catalog.mpXk0L` dump 目录均已删除，并用 `pg_database` 复核名称不存在。

## 生产安装强制门禁（尚未执行）

1. 以 `synchronize=false` 的受控 Host 登记插件并运行 Pah dry-run，核对自动装配的 descriptor、checksum 和迁移台账。
2. 由可信备份模块生成并验证该插件、`default` 数据源和该 migration 集合的备份证明。
3. 通过 `PahPluginMigrationService` 执行一次安装，核对 `pah_plugin_migration_record`、生命周期和启用前状态。
4. 在等价数据集记录备份 ID、恢复时长、观察窗口和切换责任人；与 Pah 审计及权限拒绝路径一并验收。

本次验证只证明插件 SQL 的隔离 PostgreSQL 可恢复性，不代表 Host 安装、可信备份证明、生产迁移台账或生产切换已通过。

## 受控 Host 生产验证（未安装）：通过

- Host 基线：Vue `1a0d5ae24b55d9c02e9fa853b8557a0ab54f2e98`、Node `e2d45998d8a2d41d5bf4ac2242c67265289d4816`；均使用脱离临时 worktree，未修改主工作树。
- 生产配置：临时数据库 `pfd_pah_host_verify`，Node 以 `synchronize=false`、`initDB=false` 启动；Function 插件源只复制到临时 Host 的编译期模块目录。
- 结果：Vue、Node `pnpm build` 均通过；管理员登记 manifest 后状态为 `verified`，Pah 返回 `dryRun=true`、`artifactsVerified=true`、`backupRequired=true` 的计划，并核对 SQL checksum 为 `44aa661a97d1525c18af460e064d1074d64156fa8370dfc60709480f3dcc5184`。
- 拒绝路径：匿名读取/登记为 HTTP 401；含 DDL 的普通 `/install` 返回受控发布拒绝。没有调用内部 `installCompiled`，没有备份证明、迁移台账、启用或浏览器菜单物化。
- 清理要求：完成本轮文档与测试后停止临时 Host/Vite、删除 `pfd_pah_host_verify` 和两处临时 worktree；只保留提交中的文本审计证据。
