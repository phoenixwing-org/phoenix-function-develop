# Phoenix Function Develop Admin Plugin

本目录是 Function Develop 的跨前后端业务插件源码包，不是第二套应用。

- `vue/phoenix-function-develop` 对应 Phoenix Admin Vue 的 `src/modules/phoenix-function-develop`。
- `midway/phoenix-function-develop` 对应 Phoenix Admin Node 的 `src/modules/phoenix-function-develop`。
- `manifest.json` 是路由、能力、数据归属与 Host 复用边界的唯一声明。

已迁入“功能列表”及“功能基础资料详情、新增、编辑、单条/选中批量软归档”纵切。功能列表的模板、样式、筛选、排序、分页算法及原单测均从 Legacy 金样本 `eeb1fdece00a0bc43127b0834ef516ccf2c40a75` 原样取得；基础资料编辑状态机和后端变更集也保留原算法与单测。评估记录的读取、创建、编辑、归档、删除与原子采纳已在产品侧接入，评估人只保存 Host 用户 ID；变更历史、结构化服务端导出和其他页面仍待独立能力收口，不能将其误认为已迁移。

生产环境保持 `synchronize=false`。现有 `0001` DDL 制品、ID、版本和 SHA-256 均未改变；本纵切不执行 DDL 或数据导入。`phoenix_function` 与 `phoenix_config` 继续作为 Legacy 兼容来源，基础资料的创建和更新须经 Host 的 `function:create`、`function:update` 能力校验后才可调用。

Pah v2 的受控发布制品位于 `midway/phoenix-function-develop`：Host 固定要求的 `pah-plugin.artifacts.json` 与小写安全 `migrations/` 路径是该协议的文件名例外；其余新增业务适配文件继续使用 `Pfd` 前缀。SQL 仅在通过 dry-run、可信备份证明和隔离恢复演练后由 Host 编译期发布编排执行；插件与 Vue 页面都不提供 DDL 执行入口。

## 不可变业务模块与发布门禁

`pnpm admin-plugin:release-package -- --registry-evidence <受控证据.json>` 从干净 Git 工作树生成 `pah-business-module`，默认写入 `dist/admin-plugin/phoenix-function-develop-<版本>.phoenix.cool`；可用 `--output` 显式改到工作树外。它强制执行 runtime 构建、完整插件验证、Registry 依赖校验和不可变包验包，再把 Node/Vue payload、`plugin.json` 和逐文件 SHA-256 写入固定时间戳的 ZIP。发布采用硬链接 no-replace，已存在输出或发布窗口内新出现的同名输出都会失败，不会覆盖文件；旧 `.pah.cool` 后缀会被拒绝。`pnpm admin-plugin:verify-production-package` 默认校验同一 `dist` 制品。

模块默认卸载保留 `phoenix_function`、`phoenix_config`、`phoenix_plan`、`phoenix_function_evaluation`、migration/repair ledger 与管理员 assignment；重装必须保留这些已保留数据。`pnpm admin-plugin:assemble:business-module` 仅接受干净的 Node/Vue Host Git 快照、已校验模块和受控 registry evidence，生成独立装配目录；它不复制产品源码进 Host。

本插件正式要求 `phoenix-wing >=0.7.1 <0.8.0`，当前受控消费者锁定根 UI 包 `0.7.1`（其未变化的 `@phoenix-wing/db-node` 为 `0.6.3`）。仍须通过 `pnpm admin-plugin:verify:release-availability -- --registry-evidence <受控证据.json>` 记录 Registry 证据。不得以本地源码、`file:`、`link:`、`workspace:` 或 override 代替正式依赖链、clean Host 装配和生命周期验证。

`pnpm admin-plugin:verify:catalog` 是插件自有门禁：使用已安装的正式 Wing 依赖运行 UI、领域、包完整性与双端 fixture 类型检查。`pnpm admin-plugin:verify:host-wing-candidate` 仅用于冻结 Admin/Wing 候选的联调；它会故意拒绝移动中的本地 Wing HEAD，不能替代也不阻断正式依赖链下的产品门禁。

路由同样由已安装并启用的 Pah manifest 物化。`config.ts` 只负责 COOL 编译期发现和父级重定向；不能为了在 `verified` 状态显示页面而再写一份静态业务路由或菜单。
