# Function 插件迁移审计：功能列表与基础资料编辑

## 快照

| 对象 | commit / 版本 | worktree | 状态 |
| --- | --- | --- | --- |
| Legacy | `eeb1fdece00a0bc43127b0834ef516ccf2c40a75` | `phoenix-function-develop` | 干净，只读保护 |
| Function 迁移 | `6903218a9c1b10f0825f285beea4c72f57e14b02` | `phoenix-function-develop-pah-migration` | 基础资料、浏览器与清理证据均已形成阶段提交；本审计修正提交另列 |
| Phoenix Admin Vue | `1a0d5ae24b55d9c02e9fa853b8557a0ab54f2e98` | 隔离临时 worktree | 隐藏深链/稳定 404/v2 轻校验基线；主工作树未修改 |
| Phoenix Admin Node | `e2d45998d8a2d41d5bf4ac2242c67265289d4816` | `phoenix-admin-node` | 通用 Pah DDL/制品自动装配基线；未修改 |
| Phoenix Wing | Host 依赖 `0.6.1` | Host 安装包 | 仅复用公开 Drawer / Workbench 契约 |

## 文件与物理行数

统计口径：`packages/admin-plugin` 内 `.ts`、`.vue`、`.json`、`.md`，排除 `node_modules`、构建产物和本机链接。

| 层/类型 | Legacy 文件 | Legacy 行 | 目标文件 | 目标行 | 说明 |
| --- | ---: | ---: | ---: | ---: | --- |
| 功能列表 View | 1 | 390 | 1 | 390 | template/style 严格一致；仅 script import 指向适配层 |
| 功能列表 CSS | 1 | 301 | 1 | 301 | 严格一致 |
| 查询算法 | 1 | 248 | 1 | 248 | 严格一致 |
| 查询单测 | 1 | 229 | 1 | 229 | 原样迁入，仅路径调整 |
| 编辑状态机 | 1 | 378 | 1 | 378 | 原样迁入 |
| 编辑单测 | 1 | 443 | 1 | 443 | 原样迁入，仅 import 路径变化 |
| 变更集 | 1 | 114 | 1 | 114 | 原样迁入 |
| 变更集单测 | 1 | 387 | 1 | 387 | 原样迁入，仅 import 路径变化 |
| Host API / Node adapter / manifest / fixture | 0 | 0 | 20 | 633 | 显式边界成本，不属于重复业务实现 |

当前插件物理行数：3262（28 个 `.ts`/`.vue`/`.json`/`.md` 文件）。Function 相关已分离 JS 包含 `FunctionList`、`PfdFunctionListController`；本纵切后的 Vue Host 全量 bundle 受 `phoenix-bom-studio` 测试文件阻断，不能把旧包体积观测值作为本版发布承诺。

## 功能地图

### 全产品页面分母（冻结）

本审计此前的 **88% 仅表示“功能列表 + 基础资料编辑”纵切的证据完成度**，不表示整个 Function 产品已完成迁移。全产品业务页面固定为 9 个：当前已完整迁入 1/9（功能列表），其余 8 个页面须先按 Legacy 的 template/style/工具栏/按钮/算法 1:1 迁入，再按共享能力簇接入真实 Host API。`UserList` 与 `PermissionManagementView` 不作为第十、十一业务页迁入，分别复用 Cool Admin 用户/部门与 Pah capability/role 管理；此项仍需真实物化与浏览器证据。

| 页面或 Host 复用项 | 迁移分母 | 当前状态 | 后续能力簇 |
| --- | ---: | --- | --- |
| 功能列表 | 1/9 | 已物化并完成当前纵切验收 | 功能数据 + 评估 |
| 功能卡片、全景图、人员需求分析 | 0/3 | 待 1:1 原样迁入 | 功能数据 + 评估 |
| 年度计划、项目排期管理 | 0/2 | 待 1:1 原样迁入 | 计划 + PMS |
| 工时分析 | 0/1 | 待 1:1 原样迁入 | 工时 |
| 数据管理、配置管理 | 0/2 | 待 1:1 原样迁入 | 数据 + 配置；数据库初始化/DDL 继续归 Host 受控迁移 |
| 用户列表、权限管理 | 不计入 | 复用 Cool/Pah，尚待真实复用/物化证据 | Host |

`PfdPageCatalog.ts` 是全页目录真源：它在未暴露菜单、未声明未实现 capability 的前提下冻结未来 route、Wing 图标、工具栏 action、capability 与真实 Node URL。只有页面 View、Controller 和 capability 同批原样迁入并通过门禁后，条目才可从 `planned` 变为 `active` 并进入 Pah manifest。

| Legacy 能力 | 本批状态 | 证据/边界 |
| --- | --- | --- |
| 功能列表、筛选、排序、分页 | 已迁入 | View/template/style 与查询算法、12 个原单测保持一致 |
| 功能基础资料详情 | 已迁入 | 可读取并展示核心字段和属性 JSON；不包含评估、动作历史 |
| 功能基础资料新增、编辑 | 已迁入 | `PfdFunctionEditor`、`PfdFunctionChangeSet` 原算法和 30 个原单测；创建、更新由独立 capability 保护 |
| 功能卡片、全景图、人员需求分析 | 未迁入 | 保留 Legacy 金样本 |
| 年度计划、项目排期、工时分析 | 未迁入 | 保留 Legacy 金样本 |
| 配置管理、数据管理、用户/权限 | 未迁入 | 需先明确与 Host 的配置、用户、权限复用边界 |
| 评估、变更历史、删除、批量删除、导入导出 | 未迁入 | 本纵切不新增 DDL，不显示为已完成能力 |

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
- UI：`FunctionList.vue` 的 template/style 为 **1 个严格一致、0 个模板/样式差异**；详情抽屉和 Pah Primary 承载的范围差异已在迁移基线登记，未计入“严格一致”页面数。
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

## 完成度与回滚

- 冻结总权重：100；已通过 88（列表 UI/算法 35、基础资料状态/字段比较与契约 8、静态/fixture/制品 15、隔离 PostgreSQL 恢复 10、受控安装/启用与真实管理员/匿名 API 20）。
- 当前完成度：**88%**；真实非管理员 403/授权后 200、独立 Function-only Vue production build 和产品/Host 分层 lint 仍未通过或未完成，禁止生产切换。
- 回滚入口：在专用库经 Pah 禁用 Function `0.2.1-admin.2`、撤销菜单/路由/能力贡献并保留业务表；必要时从可信快照恢复。Legacy `develop@eeb1fde` 仍是完整旧系统金样本。本轮执行了受控 Host disable/register/installCompiled/enable，但没有重执行插件 DDL、没有数据导入，所有 API/浏览器合成记录均已清理。
