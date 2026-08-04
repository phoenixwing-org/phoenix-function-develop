# Function 至 Phoenix Admin 插件迁移

> 阶段：功能列表与功能基础资料详情、新增、编辑纵切已迁入；Pah v2 DDL 制品已准备，等待受控 Host 重登记、安装和启用。

## 金样本

- Legacy 分支与提交：`develop` / `446eba3791a5be4031a98f610be80514ec640c36`
- Legacy worktree：`/Users/kathy/phoenix/phoenix-function-develop-legacy`（旧站演示与只读对照）
- 迁移分支：`codex/pah-function-list-readonly`
- 迁移 worktree：`/Users/kathy/phoenix/phoenix-function-develop-pah-migration`
- Function 金样本当前为唯一写入方；本迁移阶段尚未启用插件。

## 保护清单

- Function Legacy worktree：干净，只读保护。
- Phoenix Admin Vue：存在未提交的 Host 工作，迁移不修改、不暂存、不提交该工作区。
- Phoenix Admin Node：`e2d45998d8a2d41d5bf4ac2242c67265289d4816`，仅作 Host 契约参照；本阶段不修改。

## 已完成纵切

1. “功能列表”：保留原 View、样式、筛选、排序、分页与相关单测；仅在 UI 与算法恢复后才接入 Host 菜单、能力码和 API。
2. “功能基础资料详情、新增、编辑”：保留 Legacy `PfdFunctionEditor` 状态机、默认值/脏状态/保存决策与 `PfdFunctionChangeSet` 字段差异算法及原单测；通过薄 Host API adapter 连接 `function:create`、`function:update`。不复刻 Host 的用户、权限、全局 Drawer、菜单或路由。

评估、变更历史、删除、批量删除、导入导出及其余页面仍不属于本批次。

## 最少 UI 差异

| 差异 | Legacy | 目标 | 原因 | 验证 |
| --- | --- | --- | --- | --- |
| Host Header / Navigation | Function 自有工作台壳 | Phoenix Admin Pah/Wing 壳 | 必须复用 Host 的唯一 Router/Process/导航真源 | 同数据、同角色、同视口浏览器点检 |
| 功能详情抽屉 | 含基础资料、评估、变更历史等完整交互 | 基础资料详情、新增、编辑；评估和变更历史延期 | 先以可验证、无新增 DDL 的功能基础资料形成写入闭环；延期功能不会显示为已支持 | 读写能力分别验收；延期项不产生误导入口 |
| Primary 区域承载 | Function 本地 `PhoenixPage` 壳 | 暂由兼容壳承载，待真实 Pah 启用后改为贡献 | 不在未验证 Host 生命周期前复制或改写 Pah 布局 | Host 路由启用后进行 Pah 浏览器点检 |

除上表外，页面布局、信息层级、列、筛选、图标语义、交互、空态和错误态均按金样本保持一致。

## 命名空间（待实现前复核）

| 项目 | 值 |
| --- | --- |
| pluginId / moduleId | `phoenix-function-develop` |
| route prefix | `/function-develop` |
| API prefix | `/admin/phoenix-function-develop/` |
| capability prefix | `phoenix-function-develop:` |
| CSS 根选择器 | `.pfd-plugin` |
| 图标 | 显式 `pnw:*` 或 `cool:*`，均有 fallback |
| 审计类别 | `phoenix-function-develop.*` |
| 业务表 | 暂用 legacy `phoenix_*` 兼容读写；写入只限功能基础资料并由 capability 授权，表归属决策后续单独迁移 |
| migration ID 域 | `phoenix-function-develop-v*` |

## 数据与回滚

- PostgreSQL；生产保持 `synchronize=false`。
- DDL、数据导入/修正、Host 迁移台账分离。
- 每个数据导入绑定批次 ID 与可恢复备份标识；本批不执行 DDL 或数据导入。基础资料写入仅在 Host 受控安装、启用和 capability 验收后开放。
- 插件禁用时只撤销 Host 菜单、路由和能力贡献，业务数据保留。
- Pah v2 的 `0001-pfd-catalog-bootstrap.sql` 仅作为受控发布制品：需经过 Host dry-run、可信备份证明和隔离恢复演练后才可执行；本地开发不允许以 `synchronize=true` 替代它。

## 验收基线

- Function：`pnpm run test`、`pnpm run typecheck`、`pnpm run build`。
- 首批保留 `PfdFunctionQuery` 单测，并新增插件 View/adapter、能力拒绝和 Host manifest 验证。
- 完成前必须执行 legacy/目标同 fixture、同角色、同视口浏览器对比，以及文件/行数/包体积/复用收益审计。
