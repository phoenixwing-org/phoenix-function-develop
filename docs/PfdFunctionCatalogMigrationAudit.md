# Function 插件迁移审计：功能列表与基础资料编辑

## 快照

| 对象 | commit / 版本 | worktree | 状态 |
| --- | --- | --- | --- |
| Legacy | `446eba3791a5be4031a98f610be80514ec640c36` | `phoenix-function-develop-legacy` | 用户指定的旧站演示与只读对照样板 |
| Function 迁移 | `6903218a9c1b10f0825f285beea4c72f57e14b02` | `phoenix-function-develop-pah-migration` | 基础资料、浏览器与清理证据均已形成阶段提交；本审计修正提交另列 |
| Phoenix Admin Vue | `1a0d5ae24b55d9c02e9fa853b8557a0ab54f2e98` | 隔离临时 worktree | 隐藏深链/稳定 404/v2 轻校验基线；主工作树未修改 |
| Phoenix Admin Node | `e2d45998d8a2d41d5bf4ac2242c67265289d4816` | `phoenix-admin-node` | 通用 Pah DDL/制品自动装配基线；未修改 |
| Phoenix Wing | Registry `phoenix-wing@0.6.4`（内部 `code-core` / `db-node@0.6.3`） | Function 插件自身 lockfile | 复用公开 Drawer、`PnwPageLayout`、`PnwPrimaryPanel`、`PnwPrimarySection` 与统一 Editor Header 开关；0.6.4 的 Section 折叠箭头由 Wing 默认置于标题左侧，Function 不复制位置 CSS |

### 当前产品快照（`0.2.2` 本地候选，待 Host 受控物化）

- 当前阶段基线：`fdaf70ebe3ec6885b1e7129934a03454ff08d2f5`（归档后的 Function 产品快照）。`0.2.2` 候选将插件 lockfile 受控解析到 Registry `phoenix-wing@0.6.4`，并以 `PfdWing064PrimaryContract` 验证 Primary contribution 仍由 Pah 提供、消费者不复制左侧 caret 样式；Node/Vue fixture typecheck、manifest、图标、Pah descriptor、source pack 与不可变模块聚焦测试均通过。它只代表 product-owned 门禁通过，不代表 Host 已重新装配或发布。
- `0.2.2` 同时将产品业务模块输出统一为当前 Host/Open Issue 的 `.phoenix.cool` 契约：根目录包含 `manifest.json`、`plugin.json`、`integrity.json` 与 `metadata/source-package.json`，运行制品固定映射为 `payload/node/<moduleId>` 和 `payload/vue/<moduleId>`。`PfdReleaseBusinessModule` 强制 runtime build → 完整产品 verify → Registry evidence → 不可变包；`plugin.json` 记录 Function 正式仓库、40 位 source commit 与 dirty 状态，独立验包默认拒绝 dirty 包、旧 `.pah.cool` 后缀和 no-replace 竞争输出。
- 功能详情的评估记录已从 Legacy 迁入：读取、创建、编辑、归档、删除、平均值创建与采纳均有真实产品 API；采纳改为单一数据库事务，同时回写功能的人月/外包费用和 `adoptedEvaluationId`、归档来源评估。
- 新增不可变 DDL `0003-pfd-function-evaluation.sql`，拥有 `phoenix_function_evaluation`；评估人仅保存稳定 `evaluatorUserId`，暂时显示确定性 `用户 #ID`。不复制 username/realName，未来由 Host adapter 批量解析显示名。
- 版本 `0.2.2` 尚未经过 clean Host install/upgrade/disable/uninstall-reinstall、DDL 备份恢复、401/403/授权 200 或当前浏览器；因此只读覆盖仍为 **4/8**、全功能页面仍为 **1/8**、发布就绪度仍为 **30/100**，本段不能作为发布或页面分子提升证据。
- 下文“评估未迁入/展示壳”均为历史快照；以本段为当前事实。操作历史、卡片/全景图批量评估、用户显示名 adapter 与服务端结构化导出仍未完成。

## 文件与物理行数

统计口径：`packages/admin-plugin` 内 `.ts`、`.vue`、`.json`、`.md`，排除 `node_modules`、构建产物和本机链接。

| 层/类型 | Legacy 文件 | Legacy 行 | 目标文件 | 目标行 | 说明 |
| --- | ---: | ---: | ---: | ---: | --- |
| 功能列表 View | 1 | 390 | 1 | 当前实测 | 业务 template/算法保真；Primary 外壳是用户批准的 Wing 结构归一 |
| 功能列表 CSS | 1 | 301 | 1 | 当前实测 | 保留业务控件内距；移除旧 aside/caret，改用 Host/Wing 语义 token |
| 查询算法 | 1 | 248 | 1 | 248 | 严格一致 |
| 查询单测 | 1 | 229 | 1 | 229 | 原样迁入，仅路径调整 |
| 编辑状态机 | 1 | 378 | 1 | 378 | 原样迁入 |
| 编辑单测 | 1 | 443 | 1 | 443 | 原样迁入，仅 import 路径变化 |
| 变更集 | 1 | 114 | 1 | 114 | 原样迁入 |
| 变更集单测 | 1 | 387 | 1 | 387 | 原样迁入，仅 import 路径变化 |
| Host API / Node adapter / manifest / fixture | 0 | 0 | 20 | 633 | 显式边界成本，不属于重复业务实现 |

当前插件物理行数：3557（42 个 `.ts`/`.vue`/`.json`/`.md` 文件）。`FunctionList` 现在以 Wing `PnwPageLayout` 默认 MainBlock 承载 Editor 正文；筛选、统计、列显示配置拆入可由 Workbench 承载的 `PfdFunctionListPrimary`，另以薄 `PfdPahPrimaryAdapter` / `PfdPrimaryContributions` 贡献给 Pah。Function 相关已分离 JS 包含 `FunctionList`、`PfdFunctionListController`；本纵切后的 Vue Host 全量 bundle 受 `phoenix-bom-studio` 测试文件阻断，不能把旧包体积观测值作为本版发布承诺。

## 功能地图

### 全产品页面分母（冻结）

本审计此前的 **88% 仅表示“功能列表 + 基础资料编辑”纵切的证据完成度**，不表示整个 Function 产品已完成迁移。业务 Ribbon 保留 9 个入口；其中**工时分析按产品决定保留现状、候选由其他插件替代，不纳入 Function 迁移分母**，因此当前迁移页面分母为 8。`UserList` 与 `PermissionManagementView` 不作为业务页迁入，分别复用 Cool Admin 用户/部门与 Pah capability/role 管理。

### 统一计分口径

- **只读可用纵切覆盖：4/8（50%）**：功能列表、功能卡片、人员需求分析、全景图均有真实插件 View、只读 `function/read` 数据、领域算法与非空浏览器验收。
- **全功能页面完成：1/8（12.5%）**：仅功能列表已完成现阶段读写 capability/API/按钮与权限纵切。功能卡片、人员需求分析、全景图仍为 `planned`，只读验收不把它们虚报为完整写能力页面；年度计划与项目排期虽已建立只读数据契约，页面仍为 `planned`，不计任何分子。
- 其余四页仍为导航原型或页面壳，后续按 Legacy 的 template/style/工具栏/按钮/算法 1:1 迁入，并接通真实 Host API；工时分析另列为“保留现状”。

| 页面或 Host 复用项 | 迁移分母 | 当前状态 | 后续能力簇 |
| --- | ---: | --- | --- |
| 功能列表 | 只读/全功能均 1/8 | 已物化并完成当前纵切验收 | 功能数据 + 评估 |
| 功能卡片、全景图、人员需求分析 | 只读 3/8；全功能 0/3 | 真实只读 View、算法、非空 fixture 与浏览器验收通过；页面/动作仍保持 `planned`，不宣称写能力已收口 | 功能数据 + 评估 |
| 年度计划、项目排期管理 | 0/2 | 年度计划已恢复只读页面壳并迁入 5 个计划算法；项目排期已恢复甘特页面壳、Primary 筛选/统计/图例和年月切换，并复用日期轴/区间算法。二者已准备 `plan/read`/`0002`，待 Host 受控安装、真实数据绑定和完整 View 收口 | 计划 + PMS |
| 工时分析 | 保留现状（不纳入 Function 迁移分母） | 入口与现有页面继续可用；候选由后续插件替代，不继续补 UI、接口或权限 | 保留现状 |
| 数据管理、配置管理 | 0/2 | 数据管理已恢复安全导入 UI/契约；配置管理仍为导航原型。二者都未完成页面级收口 | 数据 + 配置；数据库初始化/DDL 继续归 Host 受控迁移 |
| 用户列表、权限管理 | 不计入 | 复用 Cool/Pah，尚待真实复用/物化证据 | Host |

`PfdPageCatalog.ts` 是全页目录真源：它冻结 route、Wing 图标、工具栏 action、capability 与真实 Node URL。导航原型阶段允许 `planned` 条目进入 Pah manifest，但只复用已有 read capability，不声明或调用未实现写 action；已形成独立契约的写 action（例如数据导入）可以先激活其 capability，页面仍保持 `planned`，不计入完整页面迁移分子。

功能列表以外 8 个 Legacy 入口的可复现闭包由 `scripts/PfdListLegacyUiClosure.mjs` 输出；脚本直接从用户冻结的 Git 对象 `446eba3791a5be4031a98f610be80514ec640c36:frontend/src` 读取金样本，而非要求当前工作目录停在 legacy HEAD，因此迁移分支也能复现并逐文件记录入口、能力簇和相对 import。当前闭包为 **78 个文件**：views 25（此前误报为 24）、domain 21、stores 10、api 6、utils 6、components 3、composables 3、config 3、types 1。`FunctionDetailView` 的 3 个文件属于功能卡片共享依赖，因此 8 个入口页面本身扩展为 25 个 View/CSS/Controller 文件。

为保持 1:1 的运行时依赖，`packages/admin-plugin/package.json` 与其独立 `pnpm-lock.yaml` 固定 axios 1.13.2、echarts 6.0.0、exceljs 4.4.0、highlight.js 11.11.1、html2canvas 1.4.1、marked 17.0.1；Cool/Pah/Wing/Vue/Pinia/Router 继续是 Host 提供的 peer，不写入 Host core。插件目录执行 `npm --cache /private/tmp/pfd-npm-cache pack --dry-run --json` 的制品为 24 项，`test`/`fixture` 匹配为 0；此前误从仓库根目录执行的 pack 结果作废，不作为证据。

| Legacy 能力 | 本批状态 | 证据/边界 |
| --- | --- | --- |
| 功能列表、筛选、排序、分页 | 已迁入 | View/template/style 与查询算法、12 个原单测保持一致 |
| 功能基础资料详情 | 基础资料读写与单条评估已迁入；历史 UI 壳保留 | 可读取核心字段、键值扩展属性；评估 `evaluation:*` 与 `0003` 已在产品侧定义，待 Host 受控物化；操作记录仍不调用未定义 API。 |
| 功能基础资料新增、编辑 | 已迁入 | `PfdFunctionEditor`、`PfdFunctionChangeSet` 原算法和 30 个原单测；创建、更新由独立 capability 保护 |
| 功能卡片 | 详情读写已接；全功能待收口 | 卡片、读取筛选、分页、详情 Drawer 和 Markdown 预览已通过非空验收；共享详情已接 `function:update` 与 `evaluation:*`。仍待真实权限 403/授权 200、批量评估，以及服务端 `excel:export`（当前本地 Markdown 导出可用）。 |
| 全景图 | 可读写分组；全功能待收口 | 分组工具栏、屋顶表头、二维网格、年份色块与只读刷新已通过非空验收；截图已恢复为浏览器本地下载；拖放卡片以最小补丁复用 `function:update` 即时保存分组字段。评估 `evaluation:create` API/权限、批量评估与统一撤销仍待接入 |
| 人员需求分析 | 只读可用；全功能待收口 | `PfdFunctionAnalysisStatistics`、四个分析区域、Legacy 工具栏与只读 `function/read` adapter 已通过非空验收；待补专用统计 capability/API（目录中的 `evaluation:stats`）、相关 403/授权 200 与 Legacy 的导出/保存类按钮边界 |
| 年度计划 | UI/算法与读写契约迁入中 | 年份工具栏、状态筛选、时间轴/列表、表头与空态已迁入；自动排列可保存最小名称/日期补丁，单条新增/编辑/软删除、从同年份功能资料导入和保持原时长/年度边界的时间轴拖放日期即时保存均已接入，均拒绝全量快照删除。待 Host 物化、真实数据与权限验收；历史记录仍未接通 |
| 项目排期管理 | UI/算法与只读契约迁入中 | 甘特日期轴和日期区间 2 个域文件及 32 个原始黄金测试已迁入；已恢复甘特表头、年月切换、筛选工具栏、Primary 与空态，`plan/read`/`0002` 已备妥；Excel 甘特表可使用当前已读取数据在浏览器本地下载。待受控安装、真实数据绑定和保存能力 |
| 工时分析 | 保留现状（不迁移） | 保持三段导航、导入预览、记录表及主/单人图表壳；不再为 Function 接通读写、文件导入或权限 |
| 数据管理 | 导入与 functions-only 备份恢复待 Host 通用制品装配 | 已恢复 JSON/XLSX 文件预览、空库确认导入、旧库运维迁移边界和按 `function:read` 当前资料/列配置生成的浏览器本地 Excel；XLSX 解析改为产品随包 Node CJS runtime artifact。functions-only v1 版本化备份包已接入预览/空库恢复 API 与页面；待 Host 通用装配器验证、受控重物化、真实 401/403/200、空/非空库与浏览器验收，页面保持 `planned` |
| 配置管理、用户/权限 | 配置读写边界已接通；用户/权限复用 Host | 配置仅允许四个插件自有键；字典、用户、权限与 Host 设置不进入配置 JSON，待 Host 权限与浏览器验收 |
| 评估、变更历史、导出 | 评估已在产品侧迁入；历史/服务端导出未迁入 | `0003` 与 `evaluation:*` 待 Host 受控物化；功能资料的单条与选中批量软归档已迁入 `function:delete`，其余能力仍不显示为已完成 |

### 计划数据契约（`0.2.1-admin.4` 待 Host 受控安装）

- Legacy 年度计划和 PMS 都读取 `phoenix_plan`、`planSchedule` 配置与计划变更历史，接口为 `GET /api/plan/load`；保存、导入和变更另用 `plan.save` / `plan.saveChanges`。当前插件的受控 `0001` 仅拥有 `phoenix_function`、`phoenix_config`，没有计划表、`plan/read` controller、plan capability 或 fixture。
- 因此禁止将旧 localStorage/Pinia store、`function/read` 或前端空数组伪装成计划数据。本批新增不可改写的 `0002-pfd-plan-readonly.sql`：仅 `CREATE TABLE IF NOT EXISTS phoenix_plan` 与六项幂等索引；没有 transaction、数据修正、用户/角色或写入口。其 schema 逐列保留 Legacy `planId`、起止日期、关联功能、年度、开发组、状态、进度、备注、颜色及审计时间。
- `PfdPlanScheduleController` 的 `GET /admin/phoenix-function-develop/plan/read` 与 `phoenix-function-develop:plan:read` 精确对应；年度计划和项目排期两条 manifest route 都改为该 read capability。`PfdPlanScheduleService` 仅返回 Legacy `/api/plan/load` 的 `plans` 与 `planSchedule` 配置字段及原默认值；不暴露 save/import/export/auto-arrange/change-log。
- v1 的 `0001` checksum 固定为 `sha256:44aa661a97d1525c18af460e064d1074d64156fa8370dfc60709480f3dcc5184`，静态制品门禁禁止改写。v2 checksum 为 `sha256:c0aebde197487aad851324a8f7f5587a143866b890f604ef33e2cd560488bf5f`，`manifest.json`、`pah-plugin.artifacts.json` 与插件包版本同步递增为 `0.2.1-admin.4`。
- 这仍不是页面完成：待 Node 在专用库执行 disable → register → dry-run → 备份/恢复演练 → installCompiled → enable，随后用真实只读数据完成年度计划/PMS 的页面绑定、浏览器和 401/403/授权 200 验收。保存、导入、自动排列、导出和变更历史均继续禁用。

### 数据管理安全导入契约（`0.2.1-admin.5` 待 Host 受控安装）

- 恢复 Legacy 的空库初始化边界：`POST /admin/phoenix-function-develop/function/import` 以 `mode=preview` 只读解析、以 `mode=commit` 提交；`phoenix-function-develop:function:import` 是唯一 write capability，页面状态仍为 `planned`。
- 仅支持不超过 5 MB 的 JSON 或 XLSX。解析器在写库前验证源 `id` 为正整数且唯一，并校验 `function`、`competitor`、`targetYear`、`clientGroup`、`tag`、`developGroup`。JSON 与 XLSX 都保留各自源值和 ID；两份 `example/functions_CAD_example.*` 样例均为 30 条，XLSX 第一条人月 `9`、JSON 为 `8`，不互相覆盖。
- commit 在单一 TypeORM transaction 内再次断言 `phoenix_function` 为 0，批量插入后才调整 PostgreSQL sequence 到最大 ID。非空库、覆盖、合并、清空和部分成功均被拒绝；本批未新增或改写任何 DDL，`0001` / `0002` checksum 不变。
- 旧 PostgreSQL 的表复制不进入浏览器或插件 API。它必须作为另一个受控运维任务，明确源/目标、表映射、备份、恢复演练和唯一写入窗口后再导出 JSON/XLSX，或执行独立脚本。详见 `docs/PfdFunctionImport.md`。
- ExcelJS 不由 Host 安装：产品通过锁定 `esbuild` 把解析器和依赖封入 `runtime/PfdFunctionImportExcelRuntime.cjs`，descriptor 的 `runtimeArtifacts` 精确记录其 Node/CommonJS 格式、相对路径、原始体积和 SHA-256；meta 同时记录 gzip 体积。待 Host 的通用 descriptor 装配器复制并校验该制品后，再在专用开发库完成版本重登记、空/非空库 API、匿名 401、无 capability 403、授权 200、备份/恢复和浏览器验收。数据管理页面本身仍不增加 1/9 全功能分子。
- 当前 bundle 为 2,006,827 原始字节、350,183 gzip 字节、442 个构建输入且 external imports 为零；同机完整 ExcelJS 安装目录为约 23,035,904 字节、520 文件。产品已在“仅 CJS 制品 + 两份 30 条样例”的空临时消费者中验证 JSON/XLSX；本机只有 Node 23（超出项目 `>=22.12 <23` 约束），Node 22 隔离消费者/Host production build 继续作为 Node 受控验收门禁，不能由此本地结果替代。

### 版本化 functions-only 备份恢复契约（`0.2.1-admin.6` 候选）

- 数据管理的 JSON 路径新增 `function/backup/preview` 与 `function/backup/restore`；它们分别绑定 `function:backup:preview`（read）和 `function:backup:restore`（write），与既有 JSON/XLSX `function:import` 保持独立。数据管理页不维护第二套身份状态，按 Host capability 显示可选文件和可提交动作。
- 预览调用产品已有 `PfdLegacyFunctionBackup`：只允许 v1 `functions`，校验稳定 UTF-8 payload SHA-256/长度、来源和 schema，显示逐行兼容修正；Legacy 裸数组仍可低信任预览。`plan/config/evaluation/action/user/permission`、未知字段、重复 ID/名称及无效数值均在写库前拒绝。
- 恢复复用既有空库单事务、源 ID 和 sequence 对齐实现；数据库内再次检查空表，不提供合并、覆盖、浏览器直连旧库或全站恢复。无新 DDL，`0001`/`0002` 的字节 checksum 不变。
- **历史快照（现已解除）：**本地产品门禁当时为版本化备份领域测试 4/4、Node fixture typecheck、manifest、Controller/capability 路径契约和数据管理静态 UI 均通过；Vue fixture 当时仍解析旧 Wing 0.6.1，所有页面的 `PnwPageLayout`/Primary 导出先失败。该 registry 依赖状态不能作为当前结论；当前仍需以 clean Host resolver/production build 验证，且尚未执行当前 tip 的 Host 重物化、数据库写入、备份/恢复、401/403/授权 200 或浏览器恢复旅程。

### Legacy 裸 JSON → v1 source-only CLI（待受控导入的唯一输入生成器）

- 新增 `scripts/PfdConvertLegacyFunctionsToV1.mjs`：显式要求 input/output/producer version/createdAt，只接受 UTF-8 Legacy 裸 functions 数组；输入/输出同路径与已存在输出都拒绝。它先在目标目录 `wx` 写临时文件，再用同文件系统 `link` 原子 no-replace 发布；目标在发布窗口出现时明确失败且原内容不变，最后清理临时文件。成功摘要只含行数、修正数、payload SHA-256 与字节数，不泄露本机绝对路径。
- CLI 以一次性 esbuild source bundle 直接调用 `PfdLegacyFunctionBackup` 的 canonical 预览、修正、稳定序列化和完整性逻辑，没有复制领域算法；脚本与测试均在仓库 `scripts/`，不在插件 `files` 白名单中。
- 合成数据门禁覆盖成功转换、坏 JSON、已有输出、同路径与确定性发布窗口竞争；测试钩子只在 `NODE_ENV=test` 时占用目标，断言既有内容保留且无临时文件。实际命令 `pnpm admin-plugin:test:legacy-function-backup-cli`。
- Node `22.23.1` 下重跑既有 4 个 canonical 领域测试与 CLI 测试均通过；`packages/admin-plugin` 的 `npm pack --dry-run --json --workspaces=false` 为 59 项，`scripts/`、测试、fixture 与 `node_modules` 均为 0。
- 本机只读实证：`backend/data/functions_20260803160346.json` 与 `functions_20260803160352.json` 均为 31 条、14,860 字节、SHA-256 `c1cf9b675a7431593e44b569024f697b934a6b2e971e61c58aa9300f5d56706a` 的字节完全一致 Legacy 数组。固定 `createdAt=2026-08-03T12:00:00.000Z` 输出到 `/private/tmp` 后，v1 包 SHA-256 为 `0c22fa6fcd05eec478f38706303a11df576a0be007d7b5942d317bf8c68b4e8d`，payload SHA-256 为 `844deb8084effeefcadad74bf78e3a27494a148b4bcff5f89cedda874885ad7a`、9,086 字节、31 行、10 项兼容修正。no-replace 修复后以 Node 22.23.1 重生成，两个 SHA 完全不变。临时目录已删除，未读取以外修改旧站数据，更未访问任何数据库。
- 本节点只交付可审计输入生成器；`.6` 的 Host 生命周期、数据库空库恢复、capability/API 与页面验收仍由总控串行安排，页面完成度不变。

## 复用收益

| 能力 | 目标复用层 | 证据 |
| --- | --- | --- |
| 登录、用户、角色 | Cool / Pah | 插件没有 auth store、login View 或用户表 |
| 菜单、能力、路由 | Pah manifest | `manifest.json` 声明唯一 moduleId、route、capability |
| Drawer / 工作台 | Phoenix Wing | `PfdEditorDrawerHost` 调用 `PnwEditorDrawerHost` |
| 查询/排序/筛选/分页 | 业务插件 | `PfdFunctionQuery` 与 Legacy 逐字一致 |
| 基础资料保存状态与字段比较 | 业务插件 | `PfdFunctionEditor`、`PfdFunctionChangeSet` 与 Legacy 原样迁入，仅测试 import 路径变化 |

## 已通过证据

- Node 22.23.1：`pnpm admin-plugin:verify:catalog` 通过。
- UI：功能列表为 **0 个严格一致、1 个用户批准的 Wing Primary 结构归一**：筛选、统计、列配置以及查询/排序/分页/详情交互保留；仅把旧 `PfdPhoenixPage` `el-aside`、手写 header/caret 与通用 20px 外壳替换为公开 `PnwPrimaryPanel` / `PnwPrimarySection`。此项不增加页面完成分子，功能列表仍是已完成的 1/9。
- 算法：`PfdFunctionQuery` 原单测 **12/12** 通过。
- 插件前端与 Node fixture 类型检查通过。
- Manifest 与静态 Host contract 测试通过；`function:read` 对应 `/admin/phoenix-function-develop/function/read`。
- 本机编译期挂载后，Phoenix Admin Vue 浏览器模块树显示 `phoenixFunctionDevelop`，证明 Vue Host 已发现插件模块。
- Pah v2：manifest 已升级；`pah-plugin.artifacts.json`、`migrations/0001-pfd-catalog-bootstrap.sql`、原始字节 SHA-256 与声明路径通过静态验证。
- 隔离 PostgreSQL 恢复：16.10 临时库执行自身 SQL、写入 2 条虚构功能和 1 条虚构配置后完成 dump/restore；列、12 个索引、行数与两组黄金 JSON 哈希逐项一致。`transaction_timeout` 会话参数过滤 1 行，临时库和 dump 已清理。
- 历史只读纵切生产构建：在迁移提交 `945588d` 对应的只读范围内，临时、脱离的 Vue `1a0d5ae` 与 Node `e2d45998` worktree 分别执行 `pnpm build` 通过；Node `dist/modules/phoenix-function-develop` 含 controller、entity、service、SQL 和 descriptor，SQL 与 descriptor 均与插件源逐字一致。此证据不覆盖后续 `0.2.1-admin.2` 的基础资料编辑 UI。
- 真实 Host 接口：独立临时数据库 `pfd_pah_host_verify` 的生产进程保持 `synchronize=false`、`initDB=false`。匿名 `function/read` 和 `pah/plugin/register` 均返回 HTTP 401；管理员令牌下 `function/read` 返回 1 条虚构黄金功能，manifest 登记返回 `verified`，`migration-plan` 返回 `dryRun=true`、`artifactsVerified=true`、`backupRequired=true`。
- DDL 普通安装拒绝：管理员调用公开 `pah/plugin/install` 时返回“包含 DDL 的插件必须经受控发布流程 dry-run、备份并安装”；没有执行 SQL、没有创建生命周期安装记录，也没有新增 DDL 执行 UI。
- 浏览器：受控 Vue 开发实例的模块树含 `phoenixFunctionDevelop`，打包包含 `FunctionList` 和 `PfdFunctionListController` chunk。已登记但尚未受控安装的插件维持 `verified`，`/function-develop/catalog` 深链不会被物化为菜单路由，工作台保持当前页面；这符合 Host `1a0d5ae` 的冷隐藏路由与生命周期门禁，不以静态重复路由绕过它。

## 2026-08-02 开发 Host 可见性接入

- 使用 `scripts/PfdMountAdminPluginDev.mjs` 的 `status → mount → status` 安全流程。Vue、Node 的 `src/modules/phoenix-function-develop` 在挂载前均为 `missing`，挂载后均为指向本迁移 worktree 的符号链接；脚本只在各 Host 本机 `.git/info/exclude` 写入自身标记块，不覆盖 `phoenix-open-issue` 或其他模块。
- 挂载前保护状态：Vue 主工作树已有 `.gitignore`、`build/cool/eps.d.ts`、`build/cool/eps.json`、`pnpm-lock.yaml`、`src/pah/PahWorkbenchShell.vue` 的他人改动；Node 主工作树干净。Vue 构建后上述五项状态不变；Node 构建临时生成的 `src/entities.ts` 已精确恢复，因此 Node 主工作树重新保持干净。
- 在 Node 22.23.1 下，Function `admin-plugin:verify:manifest`、`admin-plugin:verify:pah-v2` 均通过；只读纵切时期的 Vue build 产出 FunctionList / PfdFunctionListController chunk，Node `pnpm build` 自动装配 Function controller、entities、service、`migrations/0001-pfd-catalog-bootstrap.sql` 与 descriptor。当前基础资料编辑版仅有 Node production build；Function-only Vue `1a0d5ae` production build 仍为未完成门禁。
- Node 编译产物 SQL 与插件源 SQL 的原始字节 SHA-256 一致：`44aa661a97d1525c18af460e064d1074d64156fa8370dfc60709480f3dcc5184`；descriptor 逐字一致。此轮没有启动数据库、执行 DDL、登记、安装或启用插件。
- 已向 Admin Node 受控安装任务交接 manifest、descriptor、SHA、挂载状态与阻断；该任务须在专用多插件开发数据库执行 dry-run、可信备份、恢复演练和 `install/enable`。完成后才向 Admin Vue 验收 `/pah/plugins`、业务 Ribbon 和 `/function-develop/catalog`，不以静态路由绕过 Pah 生命周期。

## 开发链接与工具扫描边界

- plugin-owned 门禁在迁移 worktree 的 `packages/admin-plugin` 源码范围执行：`pnpm admin-plugin:verify:catalog` 覆盖 manifest、图标、Pah 制品、UI 指纹、46 个领域/契约测试以及 Vue/Node fixture typecheck；它不把 `.git/info/exclude` 当作工具排除，也不将 Host link 外的产品混入结果。
- Host-owned production build 在一次性受控装配目录执行，验证 Node 的完整自动发现、编译和制品复制；该结果与插件自身门禁分开报告。当前基础资料版的 Function-only Vue `1a0d5ae` production build 尚未执行，不能由旧只读 Vue build 或三插件 Node build 替代。
- 共享 Host 的 `pnpm verify` 扫描 `src/modules` 并跟随 Function/BOM/Open Issue symlink；因此 lint 汇总的 653 errors / 603 warnings 属于被穿透的产品源码格式问题，不是 `.git/info/exclude` 失效或 Host-owned lint 通过。没有从 Host 侧运行 `--fix`；产品格式问题仍留在产品仓单独处理。

## 未通过门禁与停止点

- 不得用 `synchronize=true` 或普通 install 替代 Pah 受控安装；本次只接受专用库的 dry-run、备份、`installCompiled`、ledger 与 enable 证据。
- 非管理员 403 与仅授予 create/update 后的非管理员 200 仍待可清理验证身份；本轮不启用、创建账号或伪造 token。匿名 401 已真实通过。
- Function 的菜单、详情、新增/编辑、响应式与脏关闭浏览器旅程已通过。独立 Function-only Vue production build 仍待在精确 Vue `1a0d5ae`、仅装配 Function 的受控 worktree/目录完成；不以共享 Vue Host 上的 BOM 构建故障代替该证据。
- Function Vue/Node fixture 类型检查与 Node production build 均通过。共享 Vue Host 曾因 BOM `KtPartDetail.test.ts` 的 `vitest` 未解析导入阻断 Rollup；此问题不计入 Function 成败。
- 完整三插件 `pnpm verify` 的 lint 会检查挂载产品源码，因三份产品既有 mwts/prettier 风格累计 653 errors / 603 warnings 停止；未运行 `--fix`。这不影响本纵切的 runtime build/tsc/API 证据，但 Host 全量 lint 仍不可报通过。
- Host 已在 Vue `1a0d5ae` 与 Node `e2d45998` 固定 `manifest v2`、`pah-plugin.artifacts.json` 与 `migrations/` 自动装配契约；后续仅在隔离发布环境使用受控编排安装。

## 2026-08-02 Node 受控安装与真实 API 验收

- 受控 Host `3825255531994841140cf76f5609aec71d88ad45` 在专用 PostgreSQL `phoenix_admin_multi_plugin_clean_dev_20260802` 上完成升级：`0.2.1-admin.1 enabled → disable → register 0.2.1-admin.2 verified → dry-run → installCompiled → enable`。生产运行明确为 `synchronize=false`、`initialize=false`。
- dry-run 显示 `artifactsVerified=true`、`transaction=required`、`backupRequired=false`；唯一 `0001` 的状态仍是 `applied`，SHA-256 为 `44aa661a97d1525c18af460e064d1074d64156fa8370dfc60709480f3dcc5184`，无 pending。普通 install 被正确拒绝，内部 `installCompiled` 没有重执行 DDL，ledger 仍为唯一 1 条 applied。
- 真实 API：未登录 create/update 均返回 HTTP 401 / code 1001；管理员经 captcha/password 的真实登录链路创建返回 200，更新返回 200（`remark=verified-update`、`personMonths=2.5`）。验收合成记录在精确数据库/ID/functionName 守卫下删除，表为空时复位 sequence，最终 `phoenix_function=0`。
- Hub 启动的 8101 显示 `Found 0 errors`、`index.html` 200；Function、BOM、Open Issue 均为 enabled。Function runtime build/tsc/API、Host production build 与 Host 2 suites/32 tests 均通过。
- 非管理员 capability 403 和授权后的非管理员 200 尚未验证：专用库只有 `admin` 启用，`zhangsan`、`lisi`、`sam` 均停用；为保持验收数据不被伪造，未创建/启用账号或伪造 token。须由用户授权建立可清理专用验证身份后补测。

## 2026-08-02 Vue 浏览器真实旅程

- `/pah/plugins` 显示 Function `0.2.1-admin.2` enabled；业务 Ribbon 可进入 `/function-develop/catalog`。空名称保存不写入、Drawer 保持打开；新增与编辑均成功回读：年度 `2028`、人月 `3.5`、备注“已完成联合浏览器验收”在列表与详情一致可见。
- 响应式实测：1440px 详情 read-grid 为两列；600px 为一列；768px 仍为两列，符合组件 `max-width: 720px` 的明确断点。
- 脏关闭缺陷已修复并复验：新建 ID 3、名称 `Codex 脏关闭验收 20260802-A` 后修改备注但不保存，点击“关闭”出现“放弃修改 / 当前修改尚未保存，确定关闭吗？”确认。取消后 Drawer 和草稿都保留；再次关闭并确认后 Drawer 关闭，记录仍在且未保存草稿没有落库。该浏览器证据对应 `35aaa14b299c53c093c03454c075c412fb5a1211`。Node 随后按 ID+名称双重守卫删除该记录，`deleted_count=1`、`phoenix_function=0`，按浏览器要求未复位 sequence（`last_value=3`、`is_called=true`）；9000 刷新后真实显示共 0 条且 `dialogCount=0`，三插件保持 enabled、8101 未重启。

## 2026-08-02 基础资料详情、新增、编辑纵切

- 版本升级为 `0.2.1-admin.2`；`manifest.json`、`pah-plugin.artifacts.json` 与插件包版本严格一致。新增 `phoenix-function-develop:function:create`、`phoenix-function-develop:function:update` 两个 `write` capability，路径分别固定为 `/admin/phoenix-function-develop/function/create`、`/admin/phoenix-function-develop/function/update`。
- **历史快照（现已解除）：**图标门禁当时直接加载 Phoenix Admin Vue 已安装的冻结 Phoenix Wing `0.6.1` resolver/catalog：manifest 里的 `pnw:document`、`pnw:folder` 均被 `pnwIsIconName` 语义确认；不以 `unknown` fallback 掩盖无效 ID。该 `0.6.1` tag commit 为 `51ce6c24623552a4555f6ba77b608e42d0ed40f9`，不再代表当前 registry 依赖结论；当前版本需在正式 `0.6.2` 链上重验。
- `npm pack --dry-run` 首次发现默认包会包含 `test/**/*.test.*` 与 fixture；已通过插件 `files` 白名单仅保留 manifest、README、`midway/phoenix-function-develop` 与 `vue/phoenix-function-develop`，重新清单检查必须为零测试文件。已删除被基础资料编辑器替代的 `PfdFunctionDetailReadonly.vue` 占位组件。
- 原 `PfdFunctionEditor`（18 个单测）和 `PfdFunctionChangeSet`（12 个单测）原样迁入；仅测试 import 路径改变。基础资料表单复用原默认值、字段清洗、脏状态、无变更拒绝与创建/更新决策，不自行扩展评估或导入导出规则。
- `PfdFunctionDetailEditor` 已恢复 Legacy 的采纳评估、评估记录、键值扩展属性和操作记录展示入口；评估明细与变更历史仍无 API/capability，按钮保持禁用且不发起未定义请求。这是一项登记的行为范围差异，不计入评估或历史能力完成分子。
- 浏览器复验发现详情内的“关闭”按钮曾直接写入 `drawerVisible=false`，绕开 Wing Drawer 的 `guardClose`；现改为复用同一 `handleDrawerCloseGuard`，未保存草稿必须先经确认再关闭。该修复不改变 Host 或 Wing 代码。
- 插件静态门禁、46 个单元/契约测试和 Vue/Node fixture typecheck 均已通过；Node `pnpm build` 已验证自动装配 controller、service、entity、SQL 和 descriptor。真实 200/401/403、受控安装/启用和浏览器验收仍由 Host 专用环境完成。

### 用户点检表（Host 受控安装并启用后）

1. 以具备 `function:read` 的账号打开 `/function-develop/catalog`：列表列、筛选、排序与分页和 Legacy 对照。
2. 点击一条记录的详情：核心基础字段、备注、需求明细及属性 JSON 可读；不应声称评估或变更历史已迁入。
3. 以具备 `function:create` 的账号点击“新增”：空名称保存被阻止；填写名称与年度后成功创建并回到列表。
4. 以具备 `function:update` 的账号编辑记录：未改字段保存不产生写入；改动一个基础字段后刷新列表可见更新。
5. 未登录调用三个 API，分别确认真实 HTTP 401；不借助页面缓存下结论。
6. 非管理员、未授予 create/update capability 时，创建/更新请求分别为真实 HTTP 403；只授予相应 capability 并重新登录后验证 200。
7. 在宽屏和窄屏检查详情表单的两列/一列响应式布局、Drawer 关闭提示和浏览器控制台无错误。

## 2026-08-03 导航原型（A/B 阶段）

- `manifest.json` 与 `pah-plugin.artifacts.json` 同步升级至 `0.2.1-admin.3`，以满足 Pah 对已启用插件版本递增的重登记要求；没有新增 DDL、Controller 或写 capability。
- 业务 Ribbon 按 Legacy 可见入口的分组与顺序物化为：**功能与评估**（功能列表、功能卡片、全景图、人员需求分析）、**计划与分析**（年度计划、项目排期管理、工时分析）、**管理**（数据管理、配置管理）。用户列表、权限管理继续由 Cool/Pah 提供，不进入 Function 业务按钮。
- 功能列表、功能卡片、全景图、人员需求分析均为真实插件 View；其余五个 viewPath 指向独立、Pfd 前缀的最小迁移页。五页仅显示标题、冻结 Legacy 来源和“迁移中”，不调用业务 API、不显示写入按钮、不返回假成功。
- `PfdNavigationPrototype.test.mjs` 锁定 9 个 route、viewPath、Ribbon 顺序和 manifest/descriptor 版本一致性；**历史快照（现已解除）：**当时图标校验调用冻结 Phoenix Wing 0.6.1 resolver，所有 `pnw:*` 均为真实 catalog 项。当前正式 `0.6.2` 依赖链仍须在 clean Host 装配时重验。
- 本阶段通过 `pnpm admin-plugin:verify:catalog`（Node 22.23.1）：manifest、图标、Pah v2、既有列表 UI 指纹、52 个领域/契约测试、导航原型测试、Legacy 闭包测试与 Vue/Node fixture typecheck 全部通过。插件目录 `npm pack --dry-run --workspaces=false` 产出 `@phoenix-function-develop/admin-plugin@0.2.1-admin.3` 的 33 项清单，`test`/`fixture` 为 0；真实 Host 重物化/浏览器点击仍待下一受控阶段。
- 未经 Pah disable → register → dry-run → installCompiled → enable 的受控生命周期前，`0.2.1-admin.3` 不得声称在 Host 已可见；完整页面迁移仍是 **1/9**。

### 导航原型用户点检（受控重物化后）

1. 打开业务 Ribbon 的 Phoenix Function Develop，确认三组和九个按钮顺序为“功能与评估 / 计划与分析 / 管理”。
2. 逐个点击九个按钮；每个 URL 应为 `/function-develop/<page>`，当前按钮高亮，页面标题匹配；五个原型页显示“迁移中”，三页只读页不显示未实现写操作的假成功。
3. 在任意两个按钮之间切换、浏览器刷新、后退/前进，再直接在新标签冷打开九个 URL；均不得出现空白、404、Vue Router/Pinia 错误或未处理异常。
4. 未完成页不得发出业务写请求，也不得显示“保存成功”等假成功反馈；浏览器控制台可无日志，但不得有 `console.error` 或 Vue warn。

## 2026-08-03 Wing Primary 0.6.2 候选消费

- 仅以 Phoenix Admin Vue 的 `pahResolveLocalWing` 合规开发 resolver 消费候选 Wing `0.6.2` / `e21f47275060d297c44d35c3d8bd8be034b1cc8d`；没有加入 `link:`、`file:`、`workspace:`、`override`，也没有修改任何 `node_modules`。`4446a316` 是该候选的祖先；最终页面壳提供 Header/body=0，默认 `bodyInset=true` 时仅在默认插槽生成 provider-free `PnwPageMainBlock` 的 10px 内容内距。Function 不复制这些 Wing CSS 或逻辑，也不保留自制整体开关、定位或主题补丁。
- `FunctionList` 使用 `PnwPageLayout` 的默认 MainBlock；它删除自己的外层 20px/临时 10px 内距，保留表格、分页与业务控件内距。按最新“先统一外观”决策，尚未回填业务内容的 planned 页面也统一使用同一 `PnwPageLayout`，但不贡献 Primary、不调用业务 API，仍不计入完整页面迁移分子。
- `FunctionList` 的 Editor 只保留列表正文；产品 `PfdPahPrimaryAdapter` 通过 `usePahViewContributions('/function-develop/catalog', …)` 向 Workbench 贡献 `PfdFunctionListPrimary`。后者用一个 `PnwPrimaryPanel` 承载 **筛选条件 / 数据统计 / 列显示配置** 三个 `PnwPrimarySection`；因此 Primary 的位置、宽度、整体显示开关和窄屏行为全部由 `PnwWorkbenchShell` 管理，不在 Editor 内复制。Section 均为受控 `v-model:expanded`，状态由 `PfdFunctionListController` 以 `phoenix-function-develop-catalog` 产品 route ID 持有，切换到其他页面不会串用状态。
- 业务字段、筛选、排序、分页、详情/新增/编辑算法和原有 8px 控件内距保留；页面仅用 Element Plus / Wing 语义 token，移除了旧 Primary 的硬编码 hover/边界色。其余五个 `planned` 迁移页没有为演示框架添加无意义 Primary Section，仍不计入全功能 1/9。
- `PfdVerifyWingPrimaryCandidate.mjs` 同时锁定候选版本、精确 SHA 和 `PnwPrimaryPanel` / `PnwPrimarySection` 导出；静态契约额外锁定 Function View 不再内嵌 Panel、adapter 调用 Pah contribution、模块 bootstrap 安装 adapter。候选 fixture `vue-tsc`、Node fixture typecheck、插件静态门禁和 `npm pack --dry-run` 均通过。生产 Host candidate build、亮暗模式/宽窄屏/九页切换和控制台浏览器复验仍需在仅挂载 Function 的受控 Host 环境完成。

### Primary 候选用户点检（受控 Host candidate build 后）

1. 打开 `/function-develop/catalog`：Workbench 右上整体 Primary 开关可用；打开后右侧 Primary 的三段标题连续、无卡片 gap，筛选条件、数据统计、列显示配置均默认展开。
2. 逐段点击标题：caret 与内容同步收起/展开；切换到任意另外一个 Function 页再回来，三段状态不影响其他页面。
3. 在 1440px、960px、720px 以下分别检查：宽屏为主区 + 右侧 Primary；窄屏 Primary 落到主区下方，不产生横向溢出或遮挡表格。
4. 分别切换 Host 白天、黑天、跟随系统：边界、文字、hover、输入控件、统计和分页都应使用 Host/Wing 主题，无固定白底或不可读文字。
5. 依次点击九个 Ribbon、浏览器刷新和冷深链；无 `console.error`、Vue warn、Router/Pinia 错误、未处理 Promise 或未实现业务 API 请求。

## 2026-08-03 最小只读 Fixture 门禁

- 产品自有 `fixtures/PfdFunctionReadOnlyFixture.sql` 与 `fixtures/PfdFunctionReadOnlyFixtureCleanup.sql` 只含两条**合成开发验收记录**，数据字段来自冻结 Legacy 的领域测试和插件既有 `0001` schema；不含个人、客户、项目或生产导出数据，也不属于插件包运行时制品。
- apply/cleanup 都硬性限制 validation `pfd_function_fixture_validation_20260803` 与权威多插件开发库 `phoenix_admin_multi_plugin_clean_dev_20260802`，不包含 DDL、Pah registry、用户/角色或 API 调用。apply 在单事务内先断言 `phoenix_function=0`，插入固定业务键 A/B；重试策略为先完成精确 cleanup 再重新 apply，而不是覆盖非 fixture 数据。
- validation 演练实际结果：既有 `0001` 后，A/B 返回 ID `1/2`；Cards=2 行且 Markdown=1 行；Analysis 年份 `{2026,2027}`、开发类型 2 个、人月 `30.00`、外包费用 `120000.00`；Panorama 自定义分组/竞争方/标签各 2 个，有外包与无外包各 1 条。cleanup 按 marker + 固定 `functionName` 双重守卫精确删除 2 条，最终 `phoenix_function=0`、sequence `2:true`；未调用 `setval` 或回退 sequence，临时 validation 库随后删除。
- 静态门禁 `scripts/PfdVerifyFunctionReadOnlyFixture.mjs` 验证 DB 白名单、单事务、无 DDL、两条固定业务键、Cards Markdown、Analysis/全景图字段覆盖以及 cleanup 精确删除/不回退 sequence。完整 SQL 使用方式、数据脱敏说明和黄金查询见 `docs/PfdFunctionReadOnlyFixture.md`。
- Node 已按产品提交 `d86ecd78f1f38510e4c1e4ffb111c0e470da8cd1` 在权威库 `phoenix_admin_multi_plugin_clean_dev_20260802` 单事务装入 fixture（apply SHA-256 `129d86957709ad41615b7e4117b281cfd613512a562b4c02aca65f5f9cb6195e`）。可信备份 SHA-256 为 `048a5b75f16b6744436242c16cc7563f28415c275a324ff10ee90887aca6f084`，恢复演练通过；未变更 DDL、插件生命周期、用户/角色或 sequence。
- 非空浏览器验收：Cards 显示 ID 4/5 两条记录；打开 A 的只读详情，核心字段、fixture 属性和 Markdown 都正确。人员需求分析显示两个开发组（`18.0/1.5/1/60%`、`12.0/1.0/1/40%`）及 2026/2027 两年明细（人月 12/18、费用 12.0/0.0 万元）。全景图显示两个客户组的屋顶表头、2026/2027 二维网格、A/B 年份色块及共 2 条/行 2/列 2 统计。当前验收标签的浏览器 console error/warn 为 0，未编辑 fixture 记录。
- 浏览器验收后，Node 在同一会话先锁表并精确断言 ID `4→A`、`5→B`，随后原字节执行 cleanup SHA-256 `0130065adc220e8106e5daacfab9ae3d1b4387590f831b716578335fc4dcb669`：精确删除 2 条、`phoenix_function=0`、sequence `5:true`。与装入前恢复库相比，唯一预期差异是 sequence 从 `3:true` 前进到 `5:true`；三插件贡献、Function ledger、BOM/Open Issue 数据与 assignment digest 均一致。

## 2026-08-03 工时分析领域算法候选

- 以 Legacy `frontend/src/domain/PfdWorkHoursAnalysis.ts`、`PfdWorkHoursChartStatistics.ts`、`PfdWorkHoursImportParsing.ts` 为金样本，产品侧原样迁入月份聚合、图表统计和 Excel 行解析三组纯领域算法；仅把生产源码的相对 import 改为无扩展名，使其符合 Host TypeScript 的 bundler 解析契约。
- `scripts/PfdRunWorkHoursDomainTests.mjs` 用锁定的 `esbuild@0.25.12` 将三个 TypeScript 测试入口临时 bundle 后交由 Node test 执行；Legacy 黄金测试 **28/28** 通过。该测试运行器和测试源码不属于插件运行时制品。
- 三个领域文件经过严格 TypeScript 检查（`target=ES2022`、`moduleResolution=Bundler`、`strict`）通过。`npm pack --dry-run --json` 的 `@phoenix-function-develop/admin-plugin@0.2.1-admin.4` 共 57 项，只包含三个运行时 domain 文件，不包含 `test`、fixture 或 `node_modules`。
- `PfdWorkHoursMigration.vue` 现已按 Legacy 的三段导航、导入说明/预览区、记录表、主图和单人图表壳恢复到 `PnwPageLayout`。它直接复用三个已迁领域模块来计算空态、月份范围与图表统计，不引入 Pinia store、Legacy `localStorage`、Excel 文件读取、后端 Controller、DDL、API、capability 或生命周期变更。导入、删除、清空和用户选择均明确禁用为“迁移中”；`read` / `import` action 及页面继续 `planned`，不增加只读可用或全功能页面分子。
- 本节点的 UI 静态保真门禁为 `admin-plugin:verify:work-hours-ui`，验证三段工具栏、导入/列表/图表/单人详情结构和五种主图类型，同时断言不回退到 `useWorkHoursStore`、`ExcelJS` 或未定义 API。它与 28 项算法黄金测试均为产品内证据；fixture 不入包，真实浏览器/Host 验证仍待后续数据契约。
- `PfdTsconfig.work-hours-candidate.json` 仅覆盖本页和其两项图表/聚合依赖，使用冻结的 `phoenix-wing` declaration 与 Admin Vue Element Plus 类型运行 `admin-plugin:typecheck:work-hours-ui`。候选类型检查通过；全插件候选检查目前仍由既有人员需求分析的 `echarts`、功能卡片的 `marked` Host 依赖闭包缺失阻断，不能把该历史阻断误报为本页失败或全部绿色。
- 本分支从 `a909cc8` 独立演进，故暂不合并 `.5` Excel runtime 或 `.6` 版本化备份恢复候选。未来整合应以当前迁移总线为基线 cherry-pick 本节点的页面、UI 门禁和审计段；预期冲突面仅根 `package.json` scripts 与本审计文档，严禁拿 `.5` 的运行时制品或 `.6` manifest/lifecycle 改动替代工时数据契约。
- 后续页面 1:1 接入前必须先由产品和 Host 明确工时数据的归属、PostgreSQL 模型、导入事务和权限契约；不得把旧 localStorage 当作 Admin 产品数据源。

## 2026-08-03 PMS 页面壳候选

- 金样本固定为 `develop@eeb1fdece00a0bc43127b0834ef516ccf2c40a75` 的 `PMSView.vue` / `PMSView.ts` / `PMSView.css`。目标分支从插件 `.4` 基线 `2ba7fdc15da4ba82ddaee9316c502d882aae541d` 独立建立，避免混入 `.5` Excel runtime、`.6` 备份恢复及工时页面候选。
- `PfdProjectScheduleMigration.vue` 以 `PnwPageLayout` 恢复筛选工具栏、月/年视图、可滚动甘特表头、年份展开、任务空态和受控 Primary contribution；`PfdProjectSchedulePrimary.vue` 提供筛选条件、数据统计和图例三个 `PnwPrimarySection`。位置、宽度和整体开关仍归 Pah/Wing，产品不复制全局壳。
- 页面仅使用迁入的 `PfdPmsGanttDateAxis` 与 `PfdPmsGanttDateRange` 计算头部日期/任务区间。Legacy `useFunctionStore`、`usePlanScheduleStore`、ExcelJS、导出、读写 API、DDL、capability、manifest/lifecycle 均未迁入；读取、刷新、导出、保存和任务编辑明确为“迁移中”，不返回假成功。
- 产品门禁：`admin-plugin:verify:project-schedule-ui` 2/2；`admin-plugin:test:project-schedule-domain` 32/32；冻结 Wing declaration 的 `admin-plugin:typecheck:project-schedule-ui` 通过。全插件候选类型检查仍会被既有人员需求分析 `echarts` 和功能卡片 `marked` 依赖闭包缺失阻断，不能归因本页或误报为全绿。
- 后续整合以当前迁移总线为基线 cherry-pick 本页、Primary、候选 tsconfig 与 UI 测试。预期冲突面为根 `package.json` scripts 和本审计文档；待计划 read 数据稳定后才连接 `plan/read`、再依次验证真实数据、权限、保存/导出契约与 Host 浏览器旅程。本节点不增加只读可用 `4/9` 或全功能 `1/9` 分子。
## 完成度与回滚

- 冻结总权重：100；已通过 88（列表 UI/算法 35、基础资料状态/字段比较与契约 8、静态/fixture/制品 15、隔离 PostgreSQL 恢复 10、受控安装/启用与真实管理员/匿名 API 20）。
- 基础资料纵切质量：**88%**；这不是全产品完成度。全产品为**只读可用 4/9、全功能 1/9**；真实非管理员 403/授权后 200、独立 Function-only Vue production build 和产品/Host 分层 lint 仍未通过或未完成，禁止生产切换。
- 回滚入口：在专用库经 Pah 禁用 Function `0.2.1-admin.2`、撤销菜单/路由/能力贡献并保留业务表；必要时从可信快照恢复。Legacy `develop@eeb1fde` 仍是完整旧系统金样本。本轮执行了受控 Host disable/register/installCompiled/enable，但没有重执行插件 DDL、没有数据导入，所有 API/浏览器合成记录均已清理。

## 2026-08-04 当前目录恢复与产品门禁

- 按“只使用现有 Git 工作目录”的约束，迁移分支 `codex/function-migration-resume` 从干净的 `279f6d99a5a78f3a80f38563540858a0f7f2ad29` 接续；不创建新 worktree，不触碰旧备份恢复 worktree 中未提交的 source-ID 修复现场。
- 已将工时页面壳 `575e67f`、PMS 页面壳 `e3b56c2` 和工时纯领域算法 `9c1d62f` 收拢到该分支。工时保留三段工具栏、导入预览、记录表与主/单人图表壳，PMS 保留筛选工具栏、年月甘特表头、空态和 Pah/Wing Primary contribution；两页的未接通读写、文件、导出、保存动作继续禁用为“迁移中”，不增加只读可用 `4/9` 或全功能 `1/9` 分子。
- `PfdListLegacyUiClosure` 不再错误要求迁移 HEAD 等于 legacy HEAD，而是直接以 Git 对象 `eeb1fdece00a0bc43127b0834ef516ccf2c40a75:frontend/src` 读取金样本；在迁移分支复现 8 个入口、78 个文件及固定分类。这是无新 worktree 条件下的金样本保护，不改变 Legacy 业务源码。
- 产品门禁：`pnpm admin-plugin:verify:catalog` 通过；工时领域黄金测试 `28/28`、工时 UI `2/2`、PMS 算法 `32/32`、PMS UI `3/3` 及两页候选 `vue-tsc` 通过。插件 `npm --cache /private/tmp/pfd-npm-cache pack --dry-run --json` 为 63 项，测试与 fixture 均为 0。Excel runtime 原始制品保持 `2006827` bytes、SHA-256 `a31a134312516076413f6db956af13a87faa8176642d0bbbe165afce9f3e70c5`，JSON/XLSX 各 30 条独立消费者解析通过。
- 边界：当前 Wing resolver 门禁锁定 `dbdd70d4a95a2771b41fbec9ae17f979715ff076`；Admin Vue `52d25f4` 与 Node `958d983` 主目录均有他人 dirty，故本阶段没有挂载产品、没有执行共享 Host production build、浏览器点检、Pah 生命周期、DDL 或数据库写入。Host 清理并提供独立受控装配输入后，下一步才是现有 9 路由浏览器矩阵、真实 401/403/授权 200，以及计划/工时/数据写契约分簇收口。

## 2026-08-04 工时身份与制品闭包基线

- 工时纵切仍以 `eeb1fdece00a0bc43127b0834ef516ccf2c40a75` 的 `WorkHoursAnalysis.vue`、`WorkHoursAnalysisController.ts`、`workHoursStore.ts` 和三项 `PfdWorkHours*` 领域模块为金样本；当前分支 `4cf43cc04e82d761142724582ef6eef405084cad` 为开始点，目录干净。Legacy 记录只保存姓名，不能成为 Phoenix Admin 的身份模型。
- 新增产品领域边界 `PfdWorkHoursIdentity`：未来 `phoenix_work_hours` 只保存稳定 Host `userId`、日期、工时和功能 ID；所有显示名由 Host adapter 按去重 ID 单次批量解析。非当前 owner、删除用户和未知用户分别保留其原 ID 并显示确定占位，不复制 `sys_user` 字段，也不把当前 actor 名称写到他人的记录上。
- Legacy Excel 姓名导入在进入写事务前必须由 Host 提供精确姓名→ID 映射；缺失或同名多 ID 生成逐行问题并拒绝写入计划，绝不猜测登录用户。产品领域测试覆盖首见去重、非当前 owner、未知/删除身份、单次批量调用与歧义拒绝；工时黄金测试现为 **32/32**。
- 本轮同时把 Excel runtime 交付顺序收紧为 `build → descriptor 更新 → integrity → pack → Host assemble`：构建脚本从原始 CJS 字节同步写入 descriptor 的 `size/SHA-256`，Pah integrity 再校验；当前源码包为 **64 项**，门禁拒绝 `test`、fixture、`runtime-src` 与 `node_modules`，并要求 runtime 与 descriptor 同时随包。Host assemble、不可变模块包、安装后占用和 lifecycle 仍未在 clean Host/隔离库执行，不能报告发布就绪。
- 当前 C 阶段阻断明确为 Host 尚未冻结可供插件消费的身份批量解析/姓名映射 adapter，以及 `phoenix_work_hours` 的受控 DDL/权限设计；因此本提交不会伪造 Controller、capability、manifest 版本或数据库写入。工时页面仍 `planned`，完整页面迁移覆盖保持 **1/9**，主体迁移和发布就绪度分别审计、不得平均。

## 2026-08-04 不可变业务模块与正式依赖门禁

- 产品版本提升为 `0.2.1-admin.7`，仅收口发布制品与正式依赖链：`manifest.json`、插件 `package.json`、`pah-plugin.artifacts.json` 版本一致；Wing compatibility 与 peerDependency 均为 `>=0.6.2 <0.7.0`。**历史快照：**本段最初记录时，独立插件锁文件仍解析到 `phoenix-wing` / `@phoenix-wing/db-node` `0.6.1`；该 registry 阻断已于 2026-08-04 在两个 `0.6.2` 包正式发布后解除，不能再作为当前发布结论。
- 新增产品自有的 `PfdBuildBusinessModule` / `PfdVerifyBusinessModule` / `PfdAssembleBusinessModule`。build 顺序固定为 runtime 构建 → descriptor 字节/SHA 同步 → Pah integrity → npm source pack → 固定时间戳 ZIP；输出是 `pah-business-module`，根 `manifest.json` 与 Open Issue/Host 安装契约一致，Node/Vue payload 分别位于 `payload/node`、`payload/vue`，并由逐文件 SHA-256 `integrity.json` 保护。校验拒绝符号链接、路径穿越、测试/fixture/node_modules/runtime-src/scripts、任意 `file:`/`link:`/`workspace:` 生产依赖、runtime 或迁移 SHA 不一致。
- 包发布使用同文件系统 `link` 的 no-replace；模块包已存在、或检查后发布窗口内被并发创建，都会失败且保留既有字节。自身测试在 Node 22.23.1 实测两次模块 archive 逐字相同，且窗口占位文件保持不变。测试/fixture/CLI 均不进入插件 npm 包或模块 payload。
- 卸载/重装数据模型已写入模块元数据并由 verifier 强制：普通卸载默认保留 Function 业务表、字典、migration/repair ledger 与管理员 assignment；重装必须保留已保留数据。该声明不替代后续固定 clean Admin + 隔离库的 install → upgrade → disable → uninstall retain → reinstall 实测。
- `PfdVerifyProductionReleaseAvailability` 只接受受控 registry evidence，且要求 `phoenix-wing` 与 `@phoenix-wing/db-node` 的 `latest` 都达到 `0.6.2`。**历史快照：**该检查首次建立时 registry 仍为 `0.6.1`，因此当时故意 fail-closed；两包现已发布 `0.6.2`，依赖可用性门禁已解除。仍不得用本地 Wing worktree、`file:`、override 或手工 `node_modules` 替代 clean Host 的实际安装、装配和生命周期证据。
- 本节点未写 Host、数据库、symlink、DDL 或 Pah 生命周期；主体迁移仍为 **只读可用 4/9、全功能 1/9**。发布就绪度单列为阻断，不能与主体迁移完成度平均。

## 2026-08-04 代码与 UI 点检（`580cae652b5b600406dff87e89158eb5c235fc85`）

### 输入、范围与证据边界

- Legacy 金样本仍为 `446eba3791a5be4031a98f610be80514ec640c36`；`PfdListLegacyUiClosure.mjs` 从该 Git 对象复现 **8 个入口、78 个闭包文件**（views 25、domain 21、stores 10、api 6、utils 6、components 3、composables 3、config 3、types 1）。
- 本轮只审计产品源码和产品门禁；未启动、重启或挂载共享 Host，也未写数据库。`http://127.0.0.1:9202/` 在点检时无监听，故本轮没有把静态对照冒充为旧站实时浏览器验收。
- 用户未跟踪的 `example/functions_20260804183100.json` 被明确排除；当前工作树除该文件外无产品源码改动。

### 覆盖口径（不得平均）

| 指标 | 分子 / 分母 | 结论与证据 |
| --- | --- | --- |
| 可见按钮覆盖 | 9 / 9 | `manifest.json` 的九条可见 Function 业务 route、顺序、viewPath 和 capability 均存在；用户/权限继续复用 Cool/Pah，不计入产品分母。 |
| 可点击路由覆盖（可见） | 9 / 9（既有受控 Host 浏览器证据） | 历史受控 Host 已验点击、切换、刷新和冷深链；本轮因不挂载/不启动共享 Host 未重跑。当前静态 manifest 仍为同九条路径。 |
| 可点击路由覆盖（隐藏） | 0 / 0 | 当前 Function manifest 没有隐藏详情 route；详情由业务页 Drawer 承载，不伪造独立隐藏路由分母。 |
| 完整页面迁移覆盖 | 1 / 9 | 仅功能列表具备当前范围内的读写、capability/API 和编辑闭环。Primary 恢复、页面壳、只读图表或 URL 200 均不增加分子。 |
| 主体迁移完成度 | 4 / 9 只读可用（44%）；1 / 9 全功能（11%） | 功能列表、卡片、人员需求分析、全景图已有真实只读数据/算法证据；其余页面仍有明确尾项。两种口径并列，不合并成单一百分比。 |
| 发布就绪度 | 30 / 100，未就绪 | registry 依赖、产品 runtime/pack 与 Node/Vue fixture 门禁有证据；clean Host 冻结装配、生命周期、数据安全、非管理员权限和当前浏览器均未在本 tip 闭环。下表列出零分项，不能用产品门禁替代。 |

### 页面级 UI / 算法台账

| 页面 | 已恢复（Editor / Primary / dialog） | 当前真实能力 | 不能遗漏的 Legacy 尾项 |
| --- | --- | --- | --- |
| 功能列表 | Editor 表格；Primary 的筛选、统计、列配置；详情/编辑 Drawer | 读、新增、编辑、单条与选中批量软归档 | 评估、历史和导出仍未迁入。 |
| 功能卡片 | 卡片、分页/筛选、详情 Drawer、Markdown；Primary 筛选/统计/视图 | 只读 `function/read` | 卡片编辑、评估回填、导出和对应权限闭环。 |
| 人员需求分析 | 四个分析区、图表/表格、Primary 筛选/统计 | 只读统计 | 专用统计契约、导出/保存类动作及权限闭环。 |
| 全景图 | 工具栏、屋顶表头、二维网格、年份色块；Primary 分组/显示/统计 | 只读网格与刷新 | **该 `580cae` 历史快照时**年份可见性、标签图例、外包标识和显示开关尚未完整恢复。后续 `3dd3251` 已用 Legacy fallback 补齐这些 UI/算法语义；当前仍待配置/字典 read port 提供持久化颜色、图标、标题和副标题。拖放、截图、批量评估继续按 capability 禁用。 |
| 年度计划 | 年份工具栏、时间轴、列表/空态；Primary | UI 壳与纯算法 | `plan/read` 真实数据、保存、导入、自动排列、变更历史。 |
| 项目排期管理 | 筛选工具栏、年月甘特表头、Primary | UI 壳与纯算法 | `plan/read` 真实数据、保存、导出和任务编辑。 |
| 工时分析 | 三段工具栏、导入/列表/图表壳 | 纯领域算法 | 按用户决定保留现状，不纳入 Function 迁移；候选由其他插件替代。 |
| 数据管理 | JSON/XLSX 预览、空库确认提示、Primary 的数据操作/状态 | 文件预检；非空库正确禁用提交 | 空库实际导入、备份恢复及真实 401/403/授权 200 仍需受控环境验收。 |
| 配置管理 | 配置分组、表格/校验、Primary 操作与状态 | `config:read` / `config:update` 已接通四个插件自有配置键；本地 JSON 备份/导入已恢复，仅载入四键草稿 | Host 安装、401/403/授权 200、当前浏览器、跨页刷新；字典初始化/物化仍由 Host 受控。 |

### 本轮产品门禁

- 通过：runtime 构建（`2006827` bytes，SHA-256 `a31a134312516076413f6db956af13a87faa8176642d0bbbe165afce9f3e70c5`）、Function 导入 2/2、Host contract 8/8、Wing Primary 3/3、Node/Vue fixture typecheck、数据管理 UI、插件 pack（70 项，test/fixture/runtime-src/node_modules 均未收入）。
- 通过：卡片、人员需求分析、全景图、年度计划、配置、工时的页面静态门禁；人员需求分析 3 项、全景图 2 项、年度计划 32 项、PMS 32 项、工时 32 项领域回归均通过。
- 静态全景图门禁目前只覆盖工具栏、屋顶、二维网格、年份色块和只读刷新；它**没有**证明上表列出的图例/年份可见性/外包标识已恢复。本轮把这项缺口显式登记，后续应先从 Legacy `PanoramaView.vue`、`PanoramaView.ts`、`defaultConfig.ts`、`year-color.config.ts` 与 `configStore.ts` 原样迁入，再接 Host 配置真源。

### 当前发布就绪度明细（只计可复现证据）

| 分项 | 权重 | 当前得分 | 证据或阻断 |
| --- | ---: | ---: | --- |
| 正式依赖可用性 | 10 | 10 | `phoenix-wing@0.6.2` 与 `@phoenix-wing/db-node@0.6.2` 已正式发布；旧的 `0.6.1` 结论仅是历史快照。 |
| 产品制品完整性 | 10 | 10 | runtime 构建、descriptor/integrity、源码 pack 排除与模块包校验已有产品门禁；本轮 pack 为 70 项。 |
| 当前源码类型与契约 | 10 | 10 | Node/Vue fixture typecheck、Host contract 8/8、导入 2/2、Wing Primary 3/3 通过。 |
| clean Host 冻结装配与生产构建 | 15 | 0 | 当前 `12b5c95` 尚未在 clean Host 精确 commit 进行正式依赖安装、assemble 与 production build。 |
| 安装、升级、停用、卸载保留、重装 | 20 | 0 | 当前 tip 尚无同一隔离库的完整 Pah 生命周期演练；历史版本证据不能代替。 |
| 数据安全与恢复 | 15 | 0 | 当前 tip 未完成可信备份、恢复演练、导入空/非空库与清理的受控验证。 |
| 非管理员权限矩阵 | 10 | 0 | 缺真实无能力 403 → 授权后 200；管理员或匿名证据不能替代。 |
| 当前浏览器矩阵 | 10 | 0 | 当前 tip 尚未在冻结 Host 运行九路由、导入、Primary、1440/720 与明暗主题回归。 |
| **合计** | **100** | **30** | **未就绪；不得发布。** |

## 2026-08-04 Primary 信息层级点检与补齐（`776db65` → `a1a6006`）

### 本批输入与范围

- Legacy 金样本仍固定为 `446eba3791a5be4031a98f610be80514ec640c36`。当前产品分支只补产品 Vue、产品领域 adapter、产品测试和产品审计；没有启动或改动共享 Host、Pah 生命周期或数据库。
- 三个可回退本地提交按 UI 优先顺序落地：`776db65f40174aefbe97efeb99aac8188e22f128`（数据管理 Primary）、`3dd32512413f4889af301d6a137f1892e8e7bb17`（功能卡片与全景图属性）、`a1a6006bf6d20e29f06177d466b754150abdf304`（PMS 筛选）。均未 push。
- 右侧属性允许迁入 Pah/Wing Primary；判断“已恢复”必须以 **Editor + Primary + dialog** 合起来覆盖 Legacy 信息与交互为准，不能仅因页面存在 Primary 而计入完整页面分子。

### 逐页 Primary 点检结论

| 页面 | Legacy 属性/操作的最终落点 | 本批结论 | 仍未迁入或必须等待契约 |
| --- | --- | --- | --- |
| 功能列表 | Primary：筛选、统计、列显示；Editor：表格/Drawer | 单条与选中批量软归档使用 `function:delete`，均有确认与失败提示 | 评估、历史、导出。 |
| 功能卡片 | Primary：关键词、分组、对标、年份、标签、阶段、开发分组、外包/评估/需求、评估人、统计、排序；Editor：卡片/Markdown/Drawer | 已补回此前遗漏的三类布尔筛选、评估人与排序；复用 `PfdFunctionQuery` 原有算法 | 编辑、评估回填、导出及权限闭环。 |
| 人员需求分析 | Primary：筛选、图表显示和统计；Editor：四区图表/表格 | 本批未改，原有 Primary 保留 | 专用统计、导出、保存。 |
| 全景图 | Primary：行列分组、宽度、人月/外包/全部人月/图例开关、统计；Editor：屋顶、二维网格、年份/标签/外包图例 | 年份可见性、标签图标、外包 `¥` 和显示开关已恢复为 Legacy fallback；勾选影响既有网格算法 | 配置/字典 read port 接通后用持久化值替换 fallback；拖放、截图、批量评估仍禁用。 |
| 年度计划 | Primary：年份、状态、视图和统计；Editor：时间轴/列表及禁用写操作 | UI 壳已点检，无本批改动 | `plan/read`、保存、导入、自动排列、变更历史。 |
| 项目排期管理 | Primary：关键词、开发分组、年份、状态、日期范围、激活状态、统计和含周末的图例；Editor：月/年甘特与滚动 | 本批去除 Editor 重复筛选，补回日期范围、激活筛选提示和周末图例 | read、保存、导出、任务编辑；当前筛选只保持 UI 状态，不伪造查询。 |
| 工时分析 | Editor：三段工具栏/导入/图表壳 | 保留现状，不以“缺 Primary”记为缺陷，也不计 Function 完成分子 | 等待替代产品决策。 |
| 数据管理 | Primary：选择文件、空库确认导入/恢复、导出/保存占位、统计、边界；Editor：文件/包预览和结果 | 本批移除 Editor 重复操作块；Primary 与页面使用同一 capability/处理函数 | 导出、保存 JSON、Host Output 摘要、完整权限矩阵。 |
| 配置管理 | Editor：Legacy 配置分组/表格壳；Primary：状态说明 | 静态“迁移中”不作为配置真源 | 业务字典 read/cache、配置 read/save/备份/导入和数据库初始化边界。 |

### 配置分类结论

| 分类 | 项目 | 归属 |
| --- | --- | --- |
| Function 业务数据字典候选 | 标签（含图标元数据）、对标软件、自定义分组、开发分组、阶段 | 后续由 Host 字典 API 按登录/启动刷新，前端可缓存显示；缓存不能代替服务端校验。 |
| Function 业务配置 | 公司信息、全景图标题/副标题/宽度/对比度、年份颜色/年份段、列宽/显示/固定 | 独立业务配置 read/save 契约；未接通前仅可使用明确的 Legacy fallback。 |
| Host 复用 | 用户、部门、角色、权限、菜单、全局对话框/Output | Cool/Pah；Function 不复制 UI 或数据。 |

Host 已提供受控字典读取：`POST /admin/dict/info/data` 接收 typeKey 数组，Admin Vue 的 `useDict().dict.refresh(types)` 在登录后刷新全局 Pinia store。Function 后续仅消费这个 store；产品字典先通过 manifest `dictionaryContributions` 与 Pah dry-run/reconcile 物化。当前 Host store 未声明持久化，若要跨刷新缓存应由 Host 统一实现，不能在 Function 单独维护 localStorage/Pinia 真源。

### 本批门禁与不计分事项

- 通过：数据管理 UI/Primary、功能卡片 UI、全景图 UI、PMS SFC/UI、12 项功能筛选排序领域测试、2 项全景图领域测试、32 项 PMS 甘特领域测试、Wing Primary 3/3、Vue fixture typecheck、插件 pack（测试/fixture/runtime-src/node_modules 均未收入）、`git diff --check`。
- 覆盖性复验：页面目录 3/3、导航原型 2/2、Legacy UI 闭包（8 入口/78 文件）、年度计划壳、配置管理壳、工时壳均通过。
- 本批没有当前 Host 浏览器、亮暗/宽窄矩阵、非管理员 403→授权 200、clean Host assemble/lifecycle 或数据库导入/恢复新证据。因此**完整页面迁移仍为 1/9，主体只读可用仍为 4/9，发布就绪度仍为 30/100**；三项不得平均，也不得因 UI 补齐提高分子。

## 2026-08-05 Function 业务字典产品声明（`0.2.1-admin.8`）

- `manifest.json`、插件 `package.json` 与 `pah-plugin.artifacts.json` 同步提升至 `0.2.1-admin.8`；本次没有新增 DDL、Controller 或配置写接口。新增 `hostReuse: ["dictionary"]` 和五项 `dictionaryContributions`：`phoenix-function-develop.tag`、`competitor`、`client-group`、`develop-group`、`phase`。它们均 `retainOnUninstall=true`，稳定 value 直接保留 Legacy 已存业务值，避免修改既有 `phoenix_function` 数据。
- 标签图标不另建孤立字典类型：`pfd.tag` 的 `pfd-icon-fire/gift/clock/close` tags 是唯一图标元数据；前端以 `PfdBusinessDictionaryCatalog` 统一把这些元数据映射为已验证的 Legacy 图例。对标软件、分组和阶段使用可定制 default 项；当前未声明任何用户、角色、部门、菜单或 Host 设置项。
- 配置页新增薄 `PfdBusinessDictionary` adapter：只调用 Cool `useDict().dict.get/refresh` 的全局 store，启动/登录由 Host 全局机制刷新，页面的“刷新预览”仅补刷 Function 的五个 typeKey。没有新增 Pinia、localStorage、直查 `dict_*` 表或前端字典初始化；Host 尚未物化时明确显示 Legacy fallback，并保留当前功能资料的未知历史 value。
- 产品证据：字典 catalog/manifest 对齐测试、manifest 静态门禁、Vue fixture typecheck、配置管理 UI 门禁和 `git diff --check` 通过。**未执行** Host dictionary dry-run/reconcile、重登记或任何数据库写入；因此本节不增加完整页面 `1/9`、只读可用 `4/9` 或发布就绪 `30/100` 的分子。下一步必须由 clean Host/隔离数据库执行冲突检查、管理员 reconcile、冷登录刷新与卸载保留/重装验收。

## 2026-08-05 年度计划 Primary 信息闭包（待计划接口）

- 对照 Legacy `PlanSchedule.vue` 的原右侧属性，`PfdAnnualPlanPrimary` 补回“关联功能”选择、待保存变更和历史变更记录三个 Section；它们由 Pah View contribution 渲染，Editor 继续只保留年份工具栏、时间轴/列表及其空态。
- 关联功能选项只复用已存在的 `function:read`，用作 Legacy 筛选条件的 UI 状态；它不查询或伪造 `phoenix_plan` 结果。关联功能读取失败会在 Primary 显式提示，计划页面仍保持可用。
- 待保存变更与历史变更均明确显示为空/迁移中；保存、放弃、刷新历史、导入计划、自动排列和添加计划继续禁用，未生成前端草稿、更未返回假成功。
- 产品门禁：年度计划 UI 锚点、Wing Primary 合同和 Vue fixture typecheck 通过；本节没有新增 Host、DDL、数据库、capability 或生命周期证据，主体仍为**只读可用 4/9、全功能 1/9、发布就绪 30/100**。

## 2026-08-05 计划只读端口的产品绑定

- 复核确认产品已拥有 `phoenix-function-develop:plan:read`、`GET /admin/phoenix-function-develop/plan/read`、`PfdPlanScheduleService` 和受控 `0002` 的只读表映射；此前年度计划/PMS 页面把这个现成端口误标为“未接通”。本批只补产品 Vue 消费，不变更 manifest、DDL、Controller、capability 或生命周期。
- 年度计划以 `pfdFetchPlanSchedule()` 提供真实计划表、Legacy 年份/状态/关联功能筛选、时间轴旬条、列表及真实统计；初次读取恢复服务端返回的年份、视图、表宽与左列宽。PMS 用同一端口恢复真实甘特任务、关键词/分组/年份/状态筛选、统计与刷新；状态仅将 Legacy 中英文稳定值映射到既有四种甘特颜色。
- 两页均保留清晰的读取失败和空态；计划保存、导入、自动排列、导出、编辑、删除、待保存变更与历史写入仍不可用或禁用，不把 `plan:read` 外推为完整计划功能。
- 产品证据：年度计划 UI/32 项领域回归、PMS UI/32 项甘特领域回归与 Vue fixture typecheck 通过。当前没有 clean Host 装配、计划 fixture、浏览器、匿名 401、非管理员 403→授权 200 或数据库写入证据，故主体仍为**只读可用 4/9、全功能 1/9、发布就绪 30/100**，待受控验收后再评估页面分子。

## 2026-08-05 配置只读端口的产品绑定

- 配置页不再把已存在的 `phoenix_config` 只读能力停留在静态外壳：新增 `phoenix-function-develop:config:read` 与 `GET /admin/phoenix-function-develop/config/read`，仅投影公司信息、全景图、年份颜色和功能列表列显示四类 Function 自有配置。该接口不增加 DDL，不读取/写入用户、角色、部门、菜单、Host 设置或业务字典。
- `PfdFunctionConfigRead` 对旧值做白名单、类型、范围和 fallback 归一；前端配置页并发读取 `function:read`、`config:read` 与 Host 字典。单一路径失败只回退该部分，并清楚提示，不把 fallback 声称为已保存配置。
- 标签、标签图标、对标软件、客户分组、开发分组和阶段仍只消费 Host 字典全局 store；备份、导入和字典初始化保持禁用。
- 产品门禁通过：配置快照 2 项领域测试、配置 UI、Host contract、manifest/Pah v2、Node/Vue fixture typecheck。尚无 clean Host 安装/升级、数据库/权限、当前浏览器或字典物化证据，故主体仍是**只读可用 4/9、全功能 1/9、发布就绪 30/100**，不提前增分。

## 2026-08-05 配置保存白名单纵切

- `config:update` 只接受并事务性 upsert `company`、`panorama`、`yearColors`、`functionListColumns` 四个配置行；请求缺键、类型不匹配或夹带 `tags`、用户、权限、字典、`planSchedule` 等字段会 fail-closed。既有 `phoenix_config` 的非白名单键不读写、不删除，未新增 DDL。
- 配置页保留 Legacy 的公司、全景图、年份颜色和列显示编辑；Primary 提供编辑、保存、取消和刷新。取消基于读取快照恢复，保存成功后以服务端归一化快照更新基线。所有 Host 字典分组保持只读，避免把字典真源退回插件 JSON。
- 产品侧通过配置领域 3 项、配置 UI、Host contract、manifest、Node/Vue fixture typecheck；尚未进行 clean Host 重物化、真实权限 401/403/授权 200、PostgreSQL 写入或浏览器验收。因此完整页面分子仍为 **1/9**，只读可用仍为 **4/9**，发布就绪仍为 **30/100**。

## 2026-08-05 全景图配置与字典消费

- 全景图不再固定使用页面常量作为已保存配置：每次初始加载/刷新并发读取 `function:read`、`config:read` 与 Host 全局业务字典。配置成功时同步标题、副标题、宽度、年份色组和文字对比度；配置失败时才维持冻结 Legacy fallback，并在页面脚注明确来源。
- 年份图例可见性仍是页面显示状态，重新映射到新色组时保留相同年份段的用户选择；标签图例改为 `PfdBusinessDictionary` 的 `pfd.tag` tags 元数据，页面不再维护第二张标签→图标表。未知历史标签继续按原值显示。
- 产品侧通过全景图保真、业务字典与 Vue fixture typecheck；尚无当前 Host 浏览器、字典物化、配置写权限或真实数据验收。故完成度维持 **只读可用 4/9、全功能 1/9、发布就绪 30/100**，不提前加分。

## 2026-08-05 项目排期开发分组字典消费

- PMS 的“开发分组”筛选不再只从当前 `plan:read` 返回的任务集合去重：它复用 `PfdBusinessDictionary` 的 `phoenix-function-develop.develop-group` 全局字典，并在加载排期时请求同一 Host store 刷新。这样空计划/当前无任务的已定义业务分组仍可出现在筛选器中。
- Host 尚未物化或读取失败时，adapter 使用冻结 Legacy 组与当前计划内未知历史值，既不丢失旧数据，也不为页面建立第二份 Pinia/localStorage 真源。计划读接口失败仍按原错误态处理；保存、导出和任务编辑继续禁用。
- 产品侧通过 PMS SFC/UI、业务字典和 Vue fixture typecheck；无新的 Host、数据库、权限或浏览器证据，完成度仍为 **只读可用 4/9、全功能 1/9、发布就绪 30/100**。

## 2026-08-05 项目排期 Legacy 动作范围校正

- 重新对照冻结 Legacy `PMSView.vue` / `PMSView.ts`：该页只提供排期读取、关键词/分组/年份/状态/日期筛选、月/年甘特展开、横向滚动和本地 Excel 导出；没有新增、编辑、删除或保存任务的 UI、调用或领域动作。
- 因此迁移页的 `plan:read`、上述交互和浏览器本地 Excel 导出是其正确的产品动作范围；不再把“任务编辑/保存”列为缺失能力。仍待 clean Host 的非空计划数据、401/403/授权 200 和浏览器验收，这不会提前增加只读或全功能页面分子。

## 2026-08-05 年度计划时间轴拖放恢复

- 冻结 Legacy `PlanSchedule.vue` / `PlanSchedule.ts` 的时间轴计划条支持拖动、旬级坐标换算、保持原持续时长并在年首/年末收敛。迁移页此前只保留静态条；本批恢复拖拽、鼠标样式和双击编辑入口。
- 插件不重建 Legacy Pinia 的未保存变更队列，也不伪造 action 历史：单次 drop 通过既有 `plan:update` 最小计划对象即时保存，只有服务端返回成功后才替换当前条目；没有 `plan:update` 时计划条不可拖动。
- 新增纯领域 `pfdMovePlanTimelineDateRange()`，复用既有 36 旬位置计算；测试固定了浮点三分之一宽度仍映射 4 月下旬的 Legacy 行为，并覆盖年末回推保持时长。产品门禁：计划领域 33/33、年度计划 UI 壳、Vue fixture typecheck、源码包以及临时不可变业务模块 integrity/pack 均通过；临时模块已删除。
- 本批未运行 Host、数据库或浏览器写入验证，历史记录仍由 Host 审计 adapter 提供。因此主体指标不变：只读可用 **4/8**、全功能 **1/8**、发布就绪 **30/100**。
