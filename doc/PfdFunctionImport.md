# Function 功能资料导入与备份恢复（插件 `0.2.1-admin.7` 候选）

本功能恢复 Legacy 的“空库初始化导入”边界，不提供页面内覆盖或合并。

## 可导入文件

- `example/functions_CAD_example.json`：30 条功能资料，也是数据管理页面推荐选择的 JSON 样例。
- `example/functions_CAD_example.xlsx`：30 条功能资料；首行为字段名。
- 支持 `.json` 与 `.xlsx`，单文件不超过 5 MB。
- 必需列：`id`、`function`、`competitor`、`targetYear`、`clientGroup`、`tag`、`developGroup`。

JSON/XLSX 均保留源 `id`。XLSX 按首行英文列名读取，不把 JSON 与 XLSX 的不同数值相互覆盖；例如样例第一条的 XLSX 人月为 `9`，JSON 为 `8`，以用户选择的文件为准。

## 用户操作

1. 以拥有 `phoenix-function-develop:function:import` 的账号打开“数据管理”。
2. 选择 JSON 或 XLSX；产品随包的 Node CommonJS Excel 运行时制品只读解析并显示记录数、ID 范围和前 20 条预览。
3. 确认“数据库现有记录”为 `0` 后点击“确认导入（仅空库）”。
4. 服务端再次在事务内检查空库，保留源 ID 插入全部记录，并把 PostgreSQL sequence 调整到最大 ID。
5. 返回“功能列表”刷新，确认记录数与预览相同。

导入期间或提交前已有任何记录时，提交被拒绝；不会局部写入、更新、合并或清空既有资料。

## 版本化 functions-only 备份恢复

除上述 JSON/XLSX 初始化导入外，数据管理页可预览并恢复 PFD v1 版本化 JSON
备份包。它只包含 `functions` 数据集，不是全站备份，不包含计划、配置、评估、
历史、用户、角色或权限。

1. 以拥有 `phoenix-function-develop:function:backup:preview` 的账号选择 v1 JSON。
2. 服务端验证 `format`、`schemaVersion`、`producer`、UTF-8 payload SHA-256 与字节
   长度、字段白名单、重复 ID/功能名称、必填字段、数值和年份；页面显示来源、版本、
   生成时间、完整性信息与字段修正清单。
3. 以 `phoenix-function-develop:function:backup:restore` 确认恢复。服务端在同一
   transaction 中再次确认 `phoenix_function=0`，保留源 ID 并调整 sequence。

v1 同时兼容明确标记为低可信来源的 Legacy 裸数组；`functionName` /
`fatherFunctionName` 别名会规范化，`adoptedEvaluator`、软删除缓存等不可安全迁移
字段会被明确丢弃或更正。未知数据集、未知字段、重复业务键或完整性不符均拒绝，
不会降级为部分写入。

## 旧数据库迁移

旧 PostgreSQL 不能由浏览器直接连接或复制。迁移必须由管理员在专用环境完成：确认源/目标数据库、表映射、备份、校验、恢复演练与唯一写入窗口后，导出为上述 JSON/XLSX，或使用单独的受控运维脚本。该页面不接收数据库 URL、密码、表名或任意 SQL。

## Host 安装门禁

产品提交准备 `function/import`、`function:backup:preview`、`function:backup:restore`
capability，以及对应的 `/admin/phoenix-function-develop/function/import`、
`/function/backup/preview`、`/function/backup/restore` controller。真正可用前仍需 Node
受控执行 disable → register → dry-run → 备份/恢复演练 → installCompiled → enable，并验证
匿名 401、无能力 403、授权 200、空库成功与非空库拒绝。不得使用普通 install 或
`synchronize=true`。

## Node 运行时制品与装配契约

XLSX 解析依赖由产品的锁定 `esbuild` 从 `runtime-src/PfdFunctionImportExcelRuntimeSource.ts` 预构建为 `midway/phoenix-function-develop/runtime/PfdFunctionImportExcelRuntime.cjs`；服务只通过同目录相对路径加载该 CJS 制品，不在 Host 安装 `exceljs`、不使用环境声明掩盖依赖。`pah-plugin.artifacts.json` 的附加 `runtimeArtifacts` 条目记录 `id`、`runtime=node`、`format=commonjs`、相对 `path`、原始字节 `size` 与 `sha256`；相邻 meta 文件另记录 gzip 大小和输入数。

Host 的通用装配器应只接受该受控字段集：拒绝绝对路径、`..` 路径、符号链接、未知 runtime/format 或完整性不符的文件；按 descriptor 原路径把制品从插件源码复制到编译 dist。Host 不得安装插件依赖或针对 Function 编写复制规则。插件 `pack` 包含该 CJS/meta 制品，排除 `test`、`fixture` 与 `node_modules`。

`pnpm admin-plugin:test:function-import-runtime-consumer` 会创建空临时消费者目录，仅复制 CJS 制品与两份 30 条样例，再由新的 Node 进程解析 JSON/XLSX；它不借用本仓 `node_modules`。当前产品机器没有可执行的 Node 22，故本地只记录该隔离闭包测试；Node 22 的同一命令由受控 Host 验收环境执行，结果不得以本机 Node 23 替代。
