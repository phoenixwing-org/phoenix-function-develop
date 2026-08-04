# Phoenix Function Develop 迁移整改 TODO

> 基线：`515e1fba32cebb5e30465db7330f2a5cdc89937b`。Legacy 金样本：`446eba3791a5be4031a98f610be80514ec640c36`。
>
> 原则：右侧属性、筛选、统计可以迁入 Wing/Pah Primary；它们的业务语义、默认值、显示状态和交互不能被删除或用静态占位替代。用户、权限、全局对话框和 Output 由 Cool/Pah 复用；插件只贡献业务内容与操作摘要。

## P0：全景图保真补齐

| 项 | Legacy 来源 | 目标落点 | 完成条件 |
| --- | --- | --- | --- |
| 年份颜色图例与可见性 | `PanoramaView.vue` 的 `yearColorConfig` / `visibleYears` | 图例留在 Editor 表格下；年份可见性迁入 Primary“显示设置” | **本轮已恢复 Legacy fallback**：显示 `2024年及以前`、2025–2029、`2030年及以后`；勾选变化立即过滤二维网格且不改变原数据。配置 read port 接通后替换 fallback。 |
| 标签图标说明 | `PanoramaView.vue` 的 `tagIcons` | Editor 图例区 | **本轮已恢复 Legacy fallback**：逐项显示“图标 + 标签”，单元格按第一个匹配标签展示图标。字典 read port 接通后替换 fallback。 |
| 外包/人月/图例显示 | `showOnlyOutsource`、`showPersonMonths`、`showAllPersonMonths`、`showLegend` | Primary“显示设置” | **本轮已恢复**：仅外包、人月、全部人月、图例开关均保留；外包标识 `¥` 与金额显示沿用 Legacy 条件。 |
| 颜色、标题与对比度 | `defaultConfig.ts`、`year-color.config.ts`、`configStore.ts` | 薄 `PfdConfig` Host adapter；只读 fallback 仍归产品 | 先读 Host/插件业务配置，缺失时才用冻结的默认颜色；标题、副标题、宽度、对比度随配置变化。不能把当前静态色组伪称为已保存配置。 |
| 写动作边界 | 拖放、截图、批量评估 | 原工具栏/对话框 | 未接通前明确 disabled “迁移中”；接通后逐个建立 `action → capability → Controller`，不以只读页假成功。 |

## P1：配置与数据管理

| 项 | 当前状态 | 整改与验收 |
| --- | --- | --- |
| 数据管理 Primary | 已迁入真实操作、统计和受控导入状态；Editor 只保留文件预览、样例和结果明细 | `选择数据文件`、空库 `确认导入/恢复` 使用同一权限和处理函数；导出/保存 JSON 继续明确禁用，不能伪造成功。 |
| 配置管理真实读取 | 页面壳与静态示例已存在 | 建立业务配置 read port，返回公司、全景图、标签图标、标签/分组/阶段、年份颜色、列显示；页面替换“配置读取迁移中”，无配置时显示明确 fallback。 |
| 配置保存与初始化 | 全部禁用 | 先确定配置表/键范围与 migration，再启用保存；用户、权限、Host 设置不可随 Function 配置 JSON 导入。保存后刷新全景图、卡片和功能列表的相关显示。 |
| Import / restore Output 摘要 | 页面当前以 toast 告知预检与提交结果 | 调用 Host Output：预检/提交只输出文件名、类型、记录数、空库状态、结果与错误摘要；不得输出文件内容、临时路径、凭据或完整业务 JSON。 |
| 导入回归 | JSON/XLSX 预检和空库导入已验证；当前 31 条数据已在开发库 | 保留空库、非空锁定、重复 ID、非法 JSON、XLSX、版本化 functions-only 包、401/403/授权 200 的自动与浏览器回归。页面内不增加合并/覆盖导入。 |
| 受控重置 | `PfdResetFunctionData.mjs` 已完成 | 每次测试前仅对明确开发库运行；脚本必须先 `pg_dump`、记录表行数、无 `CASCADE`、只清 `phoenix_function`。恢复备份保持独立运维流程。 |

### 配置中的数据字典候选（待开发者确定 Host 契约）

配置管理当前的静态“迁移中”分组不能继续作为业务真源。Host 已有 `/admin/dict/info/data` 与 `useDict().dict.refresh(types)`：全局字典模块会在登录后刷新。Function 必须复用该全局 store（`dict.get(typeKey)`），不能另建产品 Pinia 或直接查询 `dict_*` 表。以下候选应进入 **Function 业务数据字典**，由前端按 Host 登录/启动刷新后提供下拉、卡片和全景图显示；缓存只优化显示，不能替代服务端校验。

| Legacy 配置分组 | 建议字典键 | 字典项的显示元数据 | 消费页面 | 备注 |
| --- | --- | --- | --- | --- |
| 标签 | `pfd.tag` | `label`、排序、启用状态 | 功能列表、功能卡片、全景图、详情编辑 | 业务枚举，不从用户资料推导。 |
| 标签图标 | `pfd.tag` 的扩展元数据 | `icon`、可访问名称 | 卡片、全景图 | 不另建前端图标表；图标 ID 必须过 Wing resolver。 |
| 对标软件 | `pfd.competitor` | `label`、排序、启用状态 | 功能列表、卡片、详情编辑 | 允许数据中保留历史未知值，并以确定性回退显示。 |
| 自定义分组 | `pfd.client-group` | `label`、排序、启用状态 | 列表、卡片、全景图 | 业务分组，不等同 Cool 组织部门。 |
| 开发分组 | `pfd.develop-group` | `label`、排序、启用状态 | 列表、卡片、全景图、PMS | 不复制 Host 用户/部门；仅存业务枚举。 |
| 阶段 | `pfd.phase` | `label`、排序、启用状态 | 列表、卡片、详情编辑 | 与项目计划状态分开建模。 |

以下保留为 **插件业务配置** 而非通用数据字典：公司信息；全景图标题、副标题、宽度与对比度；年份颜色/年份段；列显示、宽度与固定列。用户、权限、菜单和 Host 设置完全复用 Cool/Pah，不导入到 Function 配置 JSON。

### 字典接入的可执行批次（先 Host 物化，后页面读取）

1. 以冻结 Legacy 配置为输入，确定上述 6 个 typeKey 的稳定 value、中文 name、顺序、启用状态和标签图标元数据；未知历史值必须作为非核心项保留策略单列，不能在前端静默删除。
2. 在下一次插件版本递增时，把 `dictionaryContributions` 写入 manifest；每个 key 必须以 `phoenix-function-develop.` 开头、`retainOnUninstall=true`。先在隔离库做 Pah 字典 dry-run，检查重复 key/value、其他 owner 和 core 降级冲突，再由 Host 管理员执行 reconcile；不在 Function 页面提供“初始化字典”按钮。
3. 物化后，插件只增加薄 `PfdBusinessDictionary` adapter：从 Host `useDict()` 读取这些 typeKey，缺项采用已登记的 Legacy fallback，并在未知值时按原 value 显示。调用 `dict.refresh(仅 Function typeKeys)` 时必须复用 Host 401/权限处理，不能吞掉错误或轮询。
4. 若决定“前端持久化”，只扩展 Host 全局字典 store 的统一策略（版本/登录用户/tenant 失效条件、刷新失败回退和隐私边界）；Function 不写第二套 localStorage。验收覆盖冷登录刷新、字典变更后刷新、无字典项、历史未知值和无字典读取权限。

## UI/Primary 点检与推进顺序（2026-08-04）

先完成信息层级和现有交互的保真，再接接口、权限和持久化。Primary 可以承载原右侧属性、筛选、统计和操作，但 Editor、Primary 与对话框合起来必须覆盖 Legacy 语义。

| 页面 | 已恢复位置 | 当前缺口 / 下一动作 | 优先级 |
| --- | --- | --- | --- |
| 功能列表 | Editor 列表；Primary 筛选、统计、列显示 | 评估、历史、批量、导出需单独接口/权限纵切 | P1 |
| 功能卡片 | Editor 卡片/详情；Primary 完整筛选、统计、视图与排序 | **本轮恢复** `有外包/已评估/有需求/评估人` 与排序；后续再接编辑/评估/导出 | P1 |
| 人员需求分析 | Editor 图表/表格；Primary 图表显示设置与统计 | 统计来源、导出和保存未接通 | P1 |
| 全景图 | Editor 网格/工具栏；Primary 分组、宽度、统计 | 年份图例/可见性、标签图例、外包/人月/图例开关和配置读取按上方 P0 收口 | P0 |
| 年度计划 | Editor 时间轴/列表壳；Primary 年份、状态、视图、统计 | 功能筛选、变更历史及 read/save/import/自动排列仍未接通 | P1 |
| 项目排期管理 | Editor 甘特壳、年月切换与滚动；Primary 搜索、分组、年份、状态、日期范围、统计与周末图例 | **本轮迁入**原右侧筛选和图例；真实计划数据/编辑/导出待接 | P1 |
| 工时分析 | 保留当前 Editor | 用户要求保持不动；本轮不补 Primary、不改 UI | 保持 |
| 数据管理 | Editor 文件预览、备份元数据与迁移边界；Primary 实际选择/确认/统计/状态 | 导出、保存 JSON、Host Output 摘要和完整导入权限矩阵待接 | 已完成本轮 UI |
| 配置管理 | Editor 配置分组、颜色/列壳；Primary 状态说明 | 先按“数据字典候选”建立只读字典/缓存；再接业务配置 read/save/备份/导入，所有现有禁用按钮保持禁用 | P0（只读字典） |

## P2：已具备只读能力页面的完整闭环

| 页面 | 缺失能力 | 完成条件 |
| --- | --- | --- |
| 功能卡片 | 编辑、评估回填、导出 | 编辑接 `function:update`；评估/导出有独立 capability/API；管理员 200、匿名 401、无能力 403、授权非管理员 200。 |
| 人员需求分析 | 统计接口、导出/保存动作 | 统计来源、图表刷新和导出语义与 Legacy 对齐；不通过前端合并请求伪造服务端分页/权限。 |
| 全景图 | 保存布局、拖放、截图、批量评估 | 先完成 P0 保真；再逐项接写权限与错误/取消状态，保留二维网格算法。 |
| 功能列表 | 评估、历史、批量操作、导出 | 每项单独定义数据归属、Controller 和权限，不复用当前基础资料写接口冒充完成。 |

## P3：页面壳与后续能力簇

| 页面 | 当前边界 | 后续顺序 |
| --- | --- | --- |
| 年度计划 | UI/算法壳，`plan/read` 数据与写入未收口 | 真实只读数据 → 浏览器矩阵 → 保存/导入/自动排列/变更历史。 |
| 项目排期管理 | UI/甘特算法壳 | 真实计划数据 → 导出/保存/任务编辑。 |
| 工时分析 | 按当前用户决定保持不动 | 等待单独指令；不借本轮配置/全景图整改改动工时。 |
| 用户、权限 | 不属于 Function 页面分母 | 复用 Cool/Pah；只补产品需要的 capability 物化、真实权限验证，不复制用户/角色 UI。 |

## 每一项的共同门禁

1. 以 Legacy template/style/算法为金样本，记录允许的 Wing Primary 结构归一，不重新设计业务 UI。
2. Primary 由 Pah View contribution 承载；Editor 不嵌自建全局侧栏。窄屏、明暗主题、刷新/切换均不串状态。
3. 先跑 plugin-owned 类型、算法/UI 测试、runtime → descriptor → integrity → pack；再在 clean Host 完成 assemble、生命周期、权限与浏览器证据。
4. 发布就绪度与主体迁移完成度分开记录；任何未验证项为 0，不平均、不提前计入完整页面分子。
