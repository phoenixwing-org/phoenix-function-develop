<!-- SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Function 插件化收口与 Phoenix Wing 0.6.4 适配计划

日期：2026-08-11
状态：待确认；本文件是实施计划，不代表已通过发布门禁。

## 1. 结论与冻结范围

Function 已不是“未插件化”：它已有 Pah v2 manifest、三份业务 migration、`runtimeArtifacts`、业务模块构建/验包/装配脚本和 9 个可见 Ribbon 路由。下一步不重做页面或 Host，而是把已有能力收口为和近期 Open Issue 相同的**可验证声明式业务模块**，并完成 Phoenix Wing 0.6.4 的真实消费者适配。

冻结输入：

| 对象 | 当前事实 | 本计划中的处理 |
| --- | --- | --- |
| 产品仓 | `develop` @ `fdaf70ebe3ec6885b1e7129934a03454ff08d2f5`，当前 clean | 在同一仓按小阶段中文本地提交；不 push |
| Legacy 金样本 | `446eba3791a5be4031a98f610be80514ec640c36` | 继续作为 UI/算法唯一基线 |
| Function 插件 | `0.2.2` 本地候选 | manifest、descriptor、服务常量三处已同步；待 clean Host 生命周期验收 |
| Wing | npm `phoenix-wing@0.6.4`；根包依赖 `code-core`/`db-node@0.6.3` | Function 只精确升级根 UI 包到 0.6.4；不误把未变 scoped 包升到 0.6.4 |
| Host 包格式 | 当前 Phoenix Admin 只接受 `.phoenix.cool` | Function 现有 `.pah.cool` 构建/测试/文档必须迁移，旧后缀应 fail-closed |
| 用户、部门、权限 | Cool Admin / Pah 所有 | 不再迁入 Function；业务记录只保存稳定 Host ID，显示名走批量 Host adapter |
| 工时分析 | 保留现状、候选由其他插件替代 | 保持 Ribbon 路由可用，但标为 `excluded`，不进入 Function 8 页完成分母 |

## 2. 已发现的缺口

| 类别 | 已有基础 | 缺口/风险 | 优先级 |
| --- | --- | --- | --- |
| Wing 消费 | `PnwPageLayout`、`PnwPrimaryPanel`、`PnwPrimarySection` 与 Pah Primary contribution 已接入 | 已以插件自身 lockfile 精确解析 `phoenix-wing@0.6.4`，并补左侧折叠箭头/无消费者 caret 覆盖的静态契约；仍待 clean Host 浏览器联合样式证据 | P0 |
| 业务模块包 | `PfdBuildBusinessModule`、完整性清单、runtime artifact、no-replace 已存在 | 已统一为 `.phoenix.cool` 并拒绝旧后缀；待 clean Host 安装/升级/卸载保留数据演练 | P0 |
| 发布编排 | 有 `build`、`verify`、`assemble` 的组成部分 | 已补唯一 `release-package`：强制“runtime 重建 → 完整验证 → Registry evidence → 最终不可变包”；仍待干净产品快照的实际 release 运行 | P0 |
| 制品身份 | manifest/descriptor 版本已同步 | 已补 `PhoenixWing contributors`、Apache-2.0、Function 仓库、source commit/dirty 身份；待 clean Host 端 integrity/assemble 复验 | P1 |
| 当前产品门禁 | 大量页面/领域/fixture test、pack、Node/Vue fixture typecheck 已存在 | 审计引用旧 0.6.2/旧 commit，也混有 `1/9` 和 `1/8` 历史口径；当前 HEAD 尚无一次完整 release 复算 | P1 |
| Host 生命周期 | 历史受控安装、fixture、备份恢复有证据 | 当前 `.21` / 新包尚未在 clean Host + 隔离 PG 执行 install → upgrade → disable → uninstall 保留 → reinstall | P0 |
| 真实权限与数据 | Function 导入、配置、计划、评估等接口已在产品层出现 | 当前版本缺非管理员 `403 → 授权后 200`、字典物化保留、空/非空导入和备份恢复的完整 Host 证据 | P1 |

### 页面口径（先纠正，不因本计划加分）

| 页面 | 当前产品状态 | 计入 |
| --- | --- | --- |
| 功能列表 | 读写、详情/编辑和评估产品能力最完整 | 全功能 `1/8` |
| 功能卡片、全景图、人员需求分析 | UI/Primary、真实只读和部分动作已迁入 | 只读 `3/8`；全功能仍 partial |
| 年度计划、项目排期 | UI/算法及部分产品契约已迁入 | partial，待 Host/权限/真实数据收口 |
| 数据管理、配置管理 | 导入/备份与配置白名单已有产品实现 | partial，待 package/Host/权限/生命周期收口 |
| 工时分析 | 保留现状 | `excluded` |
| 用户列表、权限管理 | Cool/Pah 复用 | Host-owned，不入 Function 分母 |

因此当前唯一可对外使用的页面口径应为：**可见按钮 9/9、可点击路由 9/9（需按当前版本复验）、真实只读 4/8、完整读写 1/8**。主体迁移完成度与发布就绪度分开计算，禁止平均。

## 3. 实施顺序

### 阶段 A：Wing 0.6.4 消费与 View/Primary 联合点检（先做）

1. 仅通过 Registry 将 `packages/admin-plugin` 的 `phoenix-wing` 锁定到 **0.6.4**，更新该插件 lockfile；不使用 `file:`、`link:`、`workspace:`、override 或手改 `node_modules`。
2. 保持兼容范围 `>=0.6.2 <0.7.0`，因为 0.6.4 是兼容 UI patch；受控 Registry evidence 改为精确记录根包 0.6.4，而 `@phoenix-wing/db-node` 正确保持 0.6.3。
3. 用 Wing 公共组件而非复制 CSS，逐页检查 `Editor + Primary`：
   - Primary 的贡献必须由 `PfdPahPrimaryAdapter` / `usePahViewContributions` 提供，不能嵌回 Editor DOM；无 Primary 的 View 不产生空槽。
   - 所有已贡献的 `PnwPrimarySection` 使用 0.6.4 默认的**标题左侧**折叠箭头；不写消费者位置补丁。
   - 检查 `PnwPageLayout`、Primary 开关、Section 折叠状态按 View 隔离、1440/720、light/dark、抽屉/对话框 token，以及切换/刷新不串状态。
4. 将此轮作为 Wing 0.6.4 的真实 Admin 消费者证据：静态/类型门禁后，在 clean Host 浏览器做 9 路由矩阵；不以本地 Wing checkout 代替 Registry 结论。

**通过标准：**当前源与 `phoenix-wing@0.6.4` 类型兼容；无产品自制 caret、Primary 定位或第二套主题状态；所有已有 Primary 页面在两种主题、两个视口下无 console error/warn。

### 阶段 B：按当前 Host 契约收口不可变业务模块

1. 将 Function 的 build、verify、assemble、测试、README、审计和示例输出从 `.pah.cool` 统一为 `.phoenix.cool`；新增旧后缀拒绝回归。不得修改 Host 来兼容旧后缀。
2. 把现有脚本收成与 Open Issue 一致的单入口：

   `runtime build → descriptor 同步/完整性校验 → 完整 plugin-owned verify → 生成不可变 .phoenix.cool → 独立验包`

   `release-package` 必须从 clean 产品快照运行；不允许“之前手工跑过测试”替代该顺序。
3. 保留 Function 特有的 Node/CJS Excel runtime artifact，增加/保留以下 fail-closed 回归：descriptor stale SHA、runtime 未入包、`test/fixture/scripts/node_modules` 入包、`file/link/workspace` 依赖、路径逃逸/symlink、同名输出、发布窗口竞争和 dirty 包。
4. 将插件身份补齐为自己的正式 repository、PhoenixWing publisher/版权表述、40 位 source commit、dirty 标记和版本一致性；不改历史第三方/上游来源。
5. 每次用相同输入构建两次：逐文件 integrity 与包 SHA 必须一致；报告源码包、不可变模块包、Host dist 和安装后占用四种口径，不能互相代替。

**通过标准：**Function 包能被当前 Host 的包校验器接受；任何旧后缀、stale runtime、dirty 不可变包或重复输出均 fail-closed。

### 阶段 C：clean Host + 隔离 PostgreSQL 生命周期

由 Function 产品提供不可变包、fixture、预期表/行数/黄金查询；由 Host 在**独立 clean 装配目录和隔离数据库**执行。禁止把产品源码复制进 Host 主工作树，禁止写生产数据库。

1. 从未安装状态验证 `.phoenix.cool` 验包与装配；确认 manifest、descriptor、三份 migration、runtime artifact 的字节/SHA 一致。
2. 受控执行 install → 当前包升级 → disable → uninstall（保留）→ reinstall；普通卸载必须保留：
   - `phoenix_function`、`phoenix_config`、`phoenix_plan`、`phoenix_function_evaluation`；
   - Function 字典贡献、migration/repair ledger 与管理员 assignment。
3. 每次涉及 migration 的安装先做 dry-run、可信备份和恢复演练；记录 applied ledger，禁止 `synchronize=true`、普通 install 绕过或重放已 applied SQL。
4. 使用最小可清理 fixture 覆盖功能、计划、评估、配置、字典；导入/备份恢复额外验证空库可写、非空库零写拒绝、源 ID/sequence、checksum 和精确清理。
5. 权限按能力簇验证真实管理员 200、匿名 401、非管理员 403、仅授予目标 capability 后 200；不以 admin 200 冒充 403 证据。`data:purge` 只做独立管理员流程，不混入普通导入。

### 阶段 D：逐能力簇补齐页面，而不是重新铺 UI

优先以已恢复 UI 为基础收口真实行为；每簇只在 C 阶段接口、权限和数据证据齐全时提升完整页面分子。

1. **数据 + 配置（优先，接口已较完整）**：JSON/XLSX、functions-only v1 预览/导出/空库恢复、配置四键白名单、字典物化/只读消费、空/非空错误态与权限。
2. **功能 + 评估**：功能卡片 Markdown/详情、全景图拖放与批量评估、人员需求分析统计/导出边界；用户显示名只接 Host 批量 adapter，操作历史由 Host 审计 adapter 提供。
3. **年度计划 + PMS**：按 legacy 真实动作范围验证计划读写、时间轴拖放、自动排列、计划导入；PMS 保持其既有的读取/筛选/本地导出边界，不凭空加 CRUD。
4. **工时**：明确不在本轮迁移；仅保留兼容入口和未来替换记录。

每簇均保留 Legacy template/style/算法，允许的框架差异只限 `PageLayout + Primary + Host dialog`，并写入逐页台账。

### 阶段 E：最终审计与发布决策

1. 将 `PfdFunctionCatalogMigrationAudit.md` 更新为当前精确 HEAD、Wing 0.6.4、8 页分母和两项独立分数；旧 `1/9`、0.6.2 候选、`.pah.cool` 只可作为明确标注的历史快照。
2. 提供可复制用户点检表：9 Ribbon、冷深链/刷新、Primary/Editor、light/dark、720/1440、抽屉/对话框、导入空/非空、关键权限矩阵。
3. 分开出具：
   - **主体迁移完成度**：页面/UI/算法/业务行为/Host adapter/数据兼容；
   - **发布就绪度**：当前 commit 工程门禁、不可变包、clean Host 生命周期、数据安全、当前浏览器与审计。
4. 任一 P0/P1、当前包完整性、生命周期、权限或浏览器门禁未过，结论均为“禁止发布”；不能用高页面覆盖抵消。

## 4. 计划内测试矩阵

| 层 | 必跑内容 | 责任边界 |
| --- | --- | --- |
| Plugin-owned 静态/单元 | manifest/icon/catalog、SFC UI fidelity、领域黄金输入输出、runtime artifact、pack、`.phoenix.cool` integrity/determinism/no-replace | Function |
| Wing 0.6.4 | Registry lock/integrity、`PnwPrimarySection` 左侧 caret、View/Primary contribution、light/dark、720/1440 | Function + clean Vue Host |
| Host build | clean Vue/Node production build、装配后的 descriptor/runtime 二次哈希 | clean Host，不扫描/修复产品 symlink |
| PostgreSQL | dry-run、备份/恢复、install/upgrade/disable/uninstall retain/reinstall、fixture/ledger/sequence | 隔离库；不写生产库 |
| API/浏览器 | 200/401/403/授权后 200、9 路由、深链、Primary、Drawer/dialog、导入和非空数据 | clean Host + 可清理身份/fixture |

## 5. 明确不做

- 不复制 Open Issue 的业务 View、产品 ID、表名或 Host 特例；只复用其发布/验包/生命周期方法。
- 不重新设计 Function UI，不为 Wing 0.6.4 写 CSS 补丁，不重建用户/权限/全局 dialog/菜单真源。
- 不用 `file:`、`link:`、`workspace:`、override、本地 Wing checkout 或手改 `node_modules` 伪造正式兼容。
- 不清理或覆盖现有数据；导入、重置、永久清除仍是独立、显式且可恢复的运维动作。

## 6. 建议提交节点

1. `依赖：适配 Phoenix Wing 0.6.4 并点检 Primary 联合样式`
2. `构建：统一 Function Phoenix 业务模块发布制品`
3. `验收：收口 Function 插件 clean Host 生命周期`
4. `迁移：收口数据与配置能力簇`
5. `审计：更新 Function 插件完成度与发布证据`

每个节点都只暂存本阶段拥有的文件并本地提交；不 push。阶段 B/C 失败时，保持上一可验证制品和 legacy 旧站作为回退入口。
