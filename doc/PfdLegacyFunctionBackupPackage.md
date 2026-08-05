# PFD Legacy 功能备份包 v1（候选）

此规范只服务于 Phoenix Function Develop 的 **functions** 数据集迁移。它不是全站备份，也不迁移 Host 的用户、角色或权限。

## 旧站现状

Legacy 的 `backend/data/functions_*.json` 是无版本裸数组；`/api/function/save` 只导出功能资料，导入也只接收数组。它没有 format、schemaVersion、checksum 或数据修正报告。计划、配置、评估和历史记录分别保存在其他表/接口，不能被称作已经包含在这类 JSON 中。

## v1 格式

```json
{
  "format": "phoenix-function-develop/function-backup",
  "schemaVersion": 1,
  "producer": { "product": "phoenix-function-develop-legacy", "version": "0.2.1" },
  "createdAt": "2026-08-03T00:00:00.000Z",
  "payload": { "functions": [] },
  "integrity": { "algorithm": "sha256", "payloadSha256": "…64 hex…", "payloadByteLength": 0 }
}
```

`payloadSha256` 和 `payloadByteLength` 覆盖按键名字典序递归序列化后的 UTF-8 payload 字节。导入先校验 format、精确版本、producer、ISO 时间、白名单数据集、字节长度和 SHA-256；任一项不符都只能预览失败，不能提交。

## 数据边界与修正报告

- v1 仅允许 `payload.functions`；出现 `plan`、`config`、`evaluation`、`action`、`user` 或 `permission` 即拒绝。
- 仅接受功能字段白名单。未知字段拒绝，避免静默吞掉业务数据。
- 旧裸数组仍可进入兼容预览，但明确标记为 `legacy-array`、无版本、无声明 checksum；后续 UI 必须要求用户确认这个低信任来源。
- `functionName → function`、`fatherFunctionName → fatherFunction` 会列为映射；首尾空白和数字字符串会列为归一化。
- `adoptedEvaluator` 是旧前端缓存字段，丢弃；非零 `adoptedEvaluationId` 因 v1 不迁移评估表而重置为 `0`；`deletedAt` 软删除历史也丢弃。每一行都在预览中记录原因。
- 重复 ID、按中文大小写归一的重复功能名称、缺失必填文本、无效类型、年份不在 1900–2200、负人月/外包费用都会拒绝。

## `.6` 插件接入边界

`0.2.1-admin.7` 将该领域包接到数据管理页和两个独立 Node action：`POST /admin/phoenix-function-develop/function/backup/preview` 与 `POST /admin/phoenix-function-develop/function/backup/restore`。它们分别要求 `phoenix-function-develop:function:backup:preview` 与 `phoenix-function-develop:function:backup:restore`，不复用或伪造用户/角色状态。

当前 `0.2.1-admin.20` 提供 `GET /admin/phoenix-function-develop/function/backup/export`，受 `phoenix-function-develop:function:backup:export` 保护。服务端仅从可见 `phoenix_function` 资料生成稳定序列化的 v1 `functions-only` 包；浏览器只下载服务端返回的字节，不在前端复制 checksum 或字段规范化算法。该包明确不包含计划、配置、评估、操作历史、用户、权限或 Host 字典。

浏览器只读取用户选择的 JSON，再把对象交给服务端领域校验；预览显示来源、schema、UTF-8 payload SHA-256、字节长度及逐行修正。恢复会在单一 TypeORM transaction 内再次断言 `phoenix_function=0`，保留源 ID 并调整 sequence。不得从浏览器直连旧库或复制用户、角色、权限；计划/配置需要单独数据集版本，评估已拥有独立 `0003`/`evaluation:*` 契约但仍不属于 functions-only v1，历史也需单独数据集。

仍待受控验收：旧 PostgreSQL 只读导出器 → v1 JSON → 空库 transaction → PostgreSQL 可信备份/恢复演练 → 管理员 200、匿名 401、无 capability 403、授权非管理员 200，以及真实浏览器旅程。该节点不新增 DDL，不改变 `0001`/`0002` checksum。

## 旧站裸 JSON 的 source-only 转换 CLI

`scripts/PfdConvertLegacyFunctionsToV1.mjs` 是总控后续隔离 PostgreSQL 导入的唯一 **输入生成器**。它只接受旧站的 UTF-8 裸 functions 数组，不访问数据库、Host、页面或插件生命周期；其输出仍只包含 functions 数据集。

```bash
node scripts/PfdConvertLegacyFunctionsToV1.mjs \
  --input legacy-functions.json \
  --output functions-backup-v1.json \
  --producer-version 0.2.1 \
  --created-at 2026-08-03T12:00:00.000Z
```

- `--input`、`--output`、`--producer-version`、`--created-at` 都必须显式提供；输入输出同路径、非 UTF-8 / 非 JSON / 非数组、无效版本或时间戳、以及已存在输出都会失败。
- CLI 用一次性 esbuild source bundle **直接调用** `PfdLegacyFunctionBackup` 的 canonical 校验、兼容修正、稳定序列化和 payload integrity，绝不复制这些领域算法。
- 成功时只输出不含本机绝对路径的 JSON 摘要：`rows`、`corrections`、`payloadSha256`、`payloadByteLength`。输出先写入目标目录的临时文件，再用同文件系统原子 no-replace `link` 发布；目标在发布窗口出现时保留其原内容并失败，CLI 默认不覆盖既有目标。
- 该 CLI 与其测试位于仓库 `scripts/`，不属于 `packages/admin-plugin` 的 `files` 白名单；`npm pack --dry-run` 必须继续证明 scripts、tests、fixtures 与 `node_modules` 均不进入插件制品。
