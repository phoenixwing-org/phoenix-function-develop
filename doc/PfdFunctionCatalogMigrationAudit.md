# Function 插件迁移审计：功能列表与基础资料编辑

## 快照

| 对象 | commit / 版本 | worktree | 状态 |
| --- | --- | --- | --- |
| Legacy | `eeb1fdece00a0bc43127b0834ef516ccf2c40a75` | `phoenix-function-develop` | 干净，只读保护 |
| Function 迁移 | `6903218a9c1b10f0825f285beea4c72f57e14b02` | `phoenix-function-develop-pah-migration` | 基础资料、浏览器与清理证据均已形成阶段提交；本审计修正提交另列 |
| Phoenix Admin Vue | `1a0d5ae24b55d9c02e9fa853b8557a0ab54f2e98` | 隔离临时 worktree | 隐藏深链/稳定 404/v2 轻校验基线；主工作树未修改 |
| Phoenix Admin Node | `e2d45998d8a2d41d5bf4ac2242c67265289d4816` | `phoenix-admin-node` | 通用 Pah DDL/制品自动装配基线；未修改 |
| Phoenix Wing | `0.6.2` candidate `e21f47275060d297c44d35c3d8bd8be034b1cc8d` | Admin 合规本地 resolver | 复用公开 Drawer、`PnwPageLayout`、`PnwPrimaryPanel`、`PnwPrimarySection` 与统一 Editor Header 开关；未修改 Wing |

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

本审计此前的 **88% 仅表示“功能列表 + 基础资料编辑”纵切的证据完成度**，不表示整个 Function 产品已完成迁移。全产品业务页面固定为 9 个；`UserList` 与 `PermissionManagementView` 不作为第十、十一业务页迁入，分别复用 Cool Admin 用户/部门与 Pah capability/role 管理。

### 统一计分口径

- **只读可用纵切覆盖：4/9**：功能列表、功能卡片、人员需求分析、全景图均有真实插件 View、只读 `function/read` 数据、领域算法与非空浏览器验收。
- **全功能页面完成：1/9**：仅功能列表已完成现阶段读写 capability/API/按钮与权限纵切。功能卡片、人员需求分析、全景图仍为 `planned`，只读验收不把它们虚报为完整写能力页面；年度计划与项目排期虽已建立只读数据契约，页面仍为 `planned`，不计任何分子。
- 其余五页仍为导航原型或页面壳，后续按 Legacy 的 template/style/工具栏/按钮/算法 1:1 迁入，并接通真实 Host API。

| 页面或 Host 复用项 | 迁移分母 | 当前状态 | 后续能力簇 |
| --- | ---: | --- | --- |
| 功能列表 | 只读/全功能均 1/9 | 已物化并完成当前纵切验收 | 功能数据 + 评估 |
| 功能卡片、全景图、人员需求分析 | 只读 3/9；全功能 0/3 | 真实只读 View、算法、非空 fixture 与浏览器验收通过；页面/动作仍保持 `planned`，不宣称写能力已收口 | 功能数据 + 评估 |
| 年度计划、项目排期管理 | 0/2 | 年度计划已恢复只读页面壳并迁入 5 个计划算法；项目排期仍为导航原型，但已迁入甘特日期轴/区间算法。二者已准备 `plan/read`/`0002`，待 Host 受控安装、真实数据绑定和完整 View 收口 | 计划 + PMS |
| 工时分析 | 0/1 | 导航原型已物化；待 1:1 原样迁入 | 工时 |
| 数据管理、配置管理 | 0/2 | 数据管理已恢复安全导入 UI/契约；配置管理仍为导航原型。二者都未完成页面级收口 | 数据 + 配置；数据库初始化/DDL 继续归 Host 受控迁移 |
| 用户列表、权限管理 | 不计入 | 复用 Cool/Pah，尚待真实复用/物化证据 | Host |

`PfdPageCatalog.ts` 是全页目录真源：它冻结 route、Wing 图标、工具栏 action、capability 与真实 Node URL。导航原型阶段允许 `planned` 条目进入 Pah manifest，但只复用已有 read capability，不声明或调用未实现写 action；已形成独立契约的写 action（例如数据导入）可以先激活其 capability，页面仍保持 `planned`，不计入完整页面迁移分子。

功能列表以外 8 个 Legacy 入口的可复现闭包由 `scripts/PfdListLegacyUiClosure.mjs` 输出；脚本锁定 `develop@eeb1fdece00a0bc43127b0834ef516ccf2c40a75`，并逐文件记录入口、能力簇和相对 import。当前闭包为 **78 个文件**：views 25（此前误报为 24）、domain 21、stores 10、api 6、utils 6、components 3、composables 3、config 3、types 1。`FunctionDetailView` 的 3 个文件属于功能卡片共享依赖，因此 8 个入口页面本身扩展为 25 个 View/CSS/Controller 文件。

为保持 1:1 的运行时依赖，`packages/admin-plugin/package.json` 与其独立 `pnpm-lock.yaml` 固定 axios 1.13.2、echarts 6.0.0、exceljs 4.4.0、highlight.js 11.11.1、html2canvas 1.4.1、marked 17.0.1；Cool/Pah/Wing/Vue/Pinia/Router 继续是 Host 提供的 peer，不写入 Host core。插件目录执行 `npm --cache /private/tmp/pfd-npm-cache pack --dry-run --json` 的制品为 24 项，`test`/`fixture` 匹配为 0；此前误从仓库根目录执行的 pack 结果作废，不作为证据。

| Legacy 能力 | 本批状态 | 证据/边界 |
| --- | --- | --- |
| 功能列表、筛选、排序、分页 | 已迁入 | View/template/style 与查询算法、12 个原单测保持一致 |
| 功能基础资料详情 | 已迁入 | 可读取并展示核心字段和属性 JSON；不包含评估、动作历史 |
| 功能基础资料新增、编辑 | 已迁入 | `PfdFunctionEditor`、`PfdFunctionChangeSet` 原算法和 30 个原单测；创建、更新由独立 capability 保护 |
| 功能卡片 | 只读可用；全功能待收口 | 卡片、读取筛选、分页、详情 Drawer 和 Markdown 预览已通过非空验收；待补卡片专用编辑动作对 `function:update` 的真实权限 403/授权 200、评估人回填 API/按钮、`excel:export` capability/API 与导出按钮 |
| 全景图 | 只读可用；全功能待收口 | 分组工具栏、屋顶表头、二维网格、年份色块与只读刷新已通过非空验收；待补保存布局/拖放到 `function:update` 的能力收口、评估 `evaluation:create` API/权限、截图和批量评估按钮 |
| 人员需求分析 | 只读可用；全功能待收口 | `PfdFunctionAnalysisStatistics`、四个分析区域、Legacy 工具栏与只读 `function/read` adapter 已通过非空验收；待补专用统计 capability/API（目录中的 `evaluation:stats`）、相关 403/授权 200 与 Legacy 的导出/保存类按钮边界 |
| 年度计划 | UI/算法与只读契约迁入中 | 年份工具栏、状态筛选、时间轴/列表、表头与空态已迁入；5 个计划域文件与原始 32 个黄金测试逐字迁入。`plan/read`/`0002` 已备妥，待受控安装和真实数据绑定；保存、导入、自动排列和历史记录仍禁用 |
| 项目排期管理 | 算法与只读契约迁入中 | 甘特日期轴和日期区间 2 个域文件及 32 个原始黄金测试已迁入；`plan/read`/`0002` 已备妥，待受控安装、View/筛选工具栏与真实数据绑定；导出和保存仍禁用 |
| 工时分析 | 未迁入 | 保留 Legacy 金样本 |
| 数据管理 | 导入与 functions-only 备份恢复待 Host 通用制品装配 | 已恢复 JSON/XLSX 文件预览、空库确认导入和旧库运维迁移边界；XLSX 解析改为产品随包 Node CJS runtime artifact。functions-only v1 版本化备份包已接入预览/空库恢复 API 与页面；待 Host 通用装配器验证、受控重物化、真实 401/403/200、空/非空库与浏览器验收，页面保持 `planned` |
| 配置管理、用户/权限 | 未迁入 | 需先明确与 Host 的配置、用户、权限复用边界 |
| 评估、变更历史、删除、批量删除、导出 | 未迁入 | 本批只新增计划只读 `0002` 与数据管理导入契约；这些能力不新增 DDL，也不显示为已完成 |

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
- 旧 PostgreSQL 的表复制不进入浏览器或插件 API。它必须作为另一个受控运维任务，明确源/目标、表映射、备份、恢复演练和唯一写入窗口后再导出 JSON/XLSX，或执行独立脚本。详见 `doc/PfdFunctionImport.md`。
- ExcelJS 不由 Host 安装：产品通过锁定 `esbuild` 把解析器和依赖封入 `runtime/PfdFunctionImportExcelRuntime.cjs`，descriptor 的 `runtimeArtifacts` 精确记录其 Node/CommonJS 格式、相对路径、原始体积和 SHA-256；meta 同时记录 gzip 体积。待 Host 的通用 descriptor 装配器复制并校验该制品后，再在专用开发库完成版本重登记、空/非空库 API、匿名 401、无 capability 403、授权 200、备份/恢复和浏览器验收。数据管理页面本身仍不增加 1/9 全功能分子。
- 当前 bundle 为 2,006,827 原始字节、350,183 gzip 字节、442 个构建输入且 external imports 为零；同机完整 ExcelJS 安装目录为约 23,035,904 字节、520 文件。产品已在“仅 CJS 制品 + 两份 30 条样例”的空临时消费者中验证 JSON/XLSX；本机只有 Node 23（超出项目 `>=22.12 <23` 约束），Node 22 隔离消费者/Host production build 继续作为 Node 受控验收门禁，不能由此本地结果替代。

### 版本化 functions-only 备份恢复契约（`0.2.1-admin.6` 候选）

- 数据管理的 JSON 路径新增 `function/backup/preview` 与 `function/backup/restore`；它们分别绑定 `function:backup:preview`（read）和 `function:backup:restore`（write），与既有 JSON/XLSX `function:import` 保持独立。数据管理页不维护第二套身份状态，按 Host capability 显示可选文件和可提交动作。
- 预览调用产品已有 `PfdLegacyFunctionBackup`：只允许 v1 `functions`，校验稳定 UTF-8 payload SHA-256/长度、来源和 schema，显示逐行兼容修正；Legacy 裸数组仍可低信任预览。`plan/config/evaluation/action/user/permission`、未知字段、重复 ID/名称及无效数值均在写库前拒绝。
- 恢复复用既有空库单事务、源 ID 和 sequence 对齐实现；数据库内再次检查空表，不提供合并、覆盖、浏览器直连旧库或全站恢复。无新 DDL，`0001`/`0002` 的字节 checksum 不变。
- 本地产品门禁：版本化备份领域测试 4/4、Node fixture typecheck、manifest、Controller/capability 路径契约和数据管理静态 UI 均通过。当前 Vue fixture 仍解析旧 Wing 0.6.1，所有页面的 `PnwPageLayout`/Primary 导出先失败；这不是 `.6` 前端类型结论，需由冻结 Host resolver/production build 重新验证。尚未执行 Host 重物化、数据库写入、备份/恢复、401/403/授权 200 或浏览器恢复旅程，不能计入页面完成分子。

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
- 图标门禁直接加载 Phoenix Admin Vue 已安装的冻结 Phoenix Wing `0.6.1` resolver/catalog：manifest 里的 `pnw:document`、`pnw:folder` 均被 `pnwIsIconName` 语义确认；不以 `unknown` fallback 掩盖无效 ID。对应的 Wing `0.6.1` tag commit 为 `51ce6c24623552a4555f6ba77b608e42d0ed40f9`。本机工作树 `512ecd0ee93bca135be99859ce4944e655ed405c` 是 `0.6.2` 对照，未用作本门禁基线。
- `npm pack --dry-run` 首次发现默认包会包含 `test/**/*.test.*` 与 fixture；已通过插件 `files` 白名单仅保留 manifest、README、`midway/phoenix-function-develop` 与 `vue/phoenix-function-develop`，重新清单检查必须为零测试文件。已删除被基础资料编辑器替代的 `PfdFunctionDetailReadonly.vue` 占位组件。
- 原 `PfdFunctionEditor`（18 个单测）和 `PfdFunctionChangeSet`（12 个单测）原样迁入；仅测试 import 路径改变。基础资料表单复用原默认值、字段清洗、脏状态、无变更拒绝与创建/更新决策，不自行扩展评估或导入导出规则。
- 新的 `PfdFunctionDetailEditor` 只承载基础资料。与 Legacy 完整详情相比，评估、变更历史和关联操作显式延期；这是一项登记的 UI 范围差异，不计入严格一致页面数。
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
- `PfdNavigationPrototype.test.mjs` 锁定 9 个 route、viewPath、Ribbon 顺序和 manifest/descriptor 版本一致性；图标校验直接调用冻结 Phoenix Wing 0.6.1 resolver，所有 `pnw:*` 均为真实 catalog 项。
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
- 静态门禁 `scripts/PfdVerifyFunctionReadOnlyFixture.mjs` 验证 DB 白名单、单事务、无 DDL、两条固定业务键、Cards Markdown、Analysis/全景图字段覆盖以及 cleanup 精确删除/不回退 sequence。完整 SQL 使用方式、数据脱敏说明和黄金查询见 `doc/PfdFunctionReadOnlyFixture.md`。
- Node 已按产品提交 `d86ecd78f1f38510e4c1e4ffb111c0e470da8cd1` 在权威库 `phoenix_admin_multi_plugin_clean_dev_20260802` 单事务装入 fixture（apply SHA-256 `129d86957709ad41615b7e4117b281cfd613512a562b4c02aca65f5f9cb6195e`）。可信备份 SHA-256 为 `048a5b75f16b6744436242c16cc7563f28415c275a324ff10ee90887aca6f084`，恢复演练通过；未变更 DDL、插件生命周期、用户/角色或 sequence。
- 非空浏览器验收：Cards 显示 ID 4/5 两条记录；打开 A 的只读详情，核心字段、fixture 属性和 Markdown 都正确。人员需求分析显示两个开发组（`18.0/1.5/1/60%`、`12.0/1.0/1/40%`）及 2026/2027 两年明细（人月 12/18、费用 12.0/0.0 万元）。全景图显示两个客户组的屋顶表头、2026/2027 二维网格、A/B 年份色块及共 2 条/行 2/列 2 统计。当前验收标签的浏览器 console error/warn 为 0，未编辑 fixture 记录。
- 浏览器验收后，Node 在同一会话先锁表并精确断言 ID `4→A`、`5→B`，随后原字节执行 cleanup SHA-256 `0130065adc220e8106e5daacfab9ae3d1b4387590f831b716578335fc4dcb669`：精确删除 2 条、`phoenix_function=0`、sequence `5:true`。与装入前恢复库相比，唯一预期差异是 sequence 从 `3:true` 前进到 `5:true`；三插件贡献、Function ledger、BOM/Open Issue 数据与 assignment digest 均一致。

## 完成度与回滚

- 冻结总权重：100；已通过 88（列表 UI/算法 35、基础资料状态/字段比较与契约 8、静态/fixture/制品 15、隔离 PostgreSQL 恢复 10、受控安装/启用与真实管理员/匿名 API 20）。
- 基础资料纵切质量：**88%**；这不是全产品完成度。全产品为**只读可用 4/9、全功能 1/9**；真实非管理员 403/授权后 200、独立 Function-only Vue production build 和产品/Host 分层 lint 仍未通过或未完成，禁止生产切换。
- 回滚入口：在专用库经 Pah 禁用 Function `0.2.1-admin.2`、撤销菜单/路由/能力贡献并保留业务表；必要时从可信快照恢复。Legacy `develop@eeb1fde` 仍是完整旧系统金样本。本轮执行了受控 Host disable/register/installCompiled/enable，但没有重执行插件 DDL、没有数据导入，所有 API/浏览器合成记录均已清理。
