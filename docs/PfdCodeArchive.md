# Function 代码归档与目录边界

最后整理：2026-08-05。本文不移动、不删除功能代码；用于明确当前真源、旧站样本和本地运行数据的边界，避免迁移期误把其中之一当作可清理目录。

## 当前目录角色

| 目录 / 文件 | 角色 | 是否当前业务真源 | 处理规则 |
| --- | --- | --- | --- |
| `packages/admin-plugin/` | Phoenix Admin 的双端 Function 插件 | 是 | 新业务 View、领域、Controller、DDL、manifest、制品与插件测试只在这里演进。 |
| `frontend/`、`backend/` | 旧站运行与 Legacy 金样本 | 否 | 保持可运行，供 `9201/9202` 演示、UI/算法对照和迁移闭包读取；不再把新插件能力回写到此处。 |
| `example/` | 可提交的人工导入样例 | 是（样例） | 只放脱敏、稳定的小样例；不存环境数据、备份或用户数据。 |
| `fixtures/` | 可重复的数据库验证夹具 | 是（验证） | 只用于明确命名的验证库；不属于生产 DDL，也不随模块包发布。 |
| `scripts/` | 构建、验证、装配、转换和受控重置脚本 | 是（工具） | 新脚本使用 `Pfd` 前缀；脚本必须声明输入、输出和数据库安全边界。 |
| `docs/` | 产品、迁移、导入与审计文档 | 是（说明） | 当前迁移事实以 `PfdFunctionCatalogMigrationAudit.md` 为准；历史需求文档保留为 Legacy 语义参考。 |
| `backend/data/` | 本机导入、导出与调试数据 | 否 | Git 忽略；仅保留已提交的 `functions_CAD_example.*` 与 `.gitkeep` 样例。 |
| `*/dist/`、`*/node_modules/`、`.pnpm-store/` | 构建或依赖缓存 | 否 | Git 忽略、可由受控安装或构建重建；不作为代码归档或发布证据。 |

## 当前受控检出

| 工作目录 | 作用 | 状态 |
| --- | --- | --- |
| `phoenix-function-develop` | 当前插件迁移与产品开发 | 唯一可写产品检出。 |
| `phoenix-function-develop-legacy` | 用户指定旧站演示与只读对照 | 金样本检出；只在需要修复旧站演示时改动。 |

不新增同用途 worktree。阶段结束后用提交 SHA 保留恢复点；不以复制目录、`node_modules` 或 `dist` 当作归档。

## 入口与验证

- 旧站联合演示：`pnpm dev`，前端 `9202`、后端 `9201`。
- 插件产品门禁：`pnpm admin-plugin:verify:catalog`。
- 不可变业务模块：`pnpm admin-plugin:release-package -- --registry-evidence <受控证据.json>`，默认输出到 `dist/admin-plugin/`；`pnpm admin-plugin:verify-production-package` 校验该默认制品。
- 受控开发 Host 挂载状态：`pnpm admin-plugin:status-dev-host`。

插件包、Host `dist`、安装后占用和本机源码是四类不同制品；任何发布或生命周期结论必须分别提供其文件清单、SHA 与对应门禁，不能相互替代。

## 不清理清单

以下内容目前有明确价值，不能为了“目录干净”直接删除：

1. Legacy View、Store、领域算法与历史需求文档：仍是 UI/算法保真依据。
2. `example/` 的 JSON/XLSX：用于用户手工导入预检与浏览器回归。
3. `fixtures/`：用于独立 PostgreSQL 验证和精确清理演练。
4. `PfdLegacyFunctionBackup*` 领域代码与转换 CLI：functions-only 版本化迁移包的兼容入口。
5. 已忽略的 `backend/data/` 运行数据：由开发者按环境保留或删除，不进入 Git 提交。

## 后续收口条件

只有在插件完成完整读写、权限、clean Host 生命周期、备份恢复与浏览器验收后，才评估将旧站演示拆到独立归档仓或停止旧站运行入口。届时先冻结 Legacy commit、复核样例和夹具仍可复现，再做单独的、可回滚的删除/搬迁提交。
