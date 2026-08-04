# Phoenix Function Develop Admin Plugin

本目录是 Function Develop 的跨前后端业务插件源码包，不是第二套应用。

- `vue/phoenix-function-develop` 对应 Phoenix Admin Vue 的 `src/modules/phoenix-function-develop`。
- `midway/phoenix-function-develop` 对应 Phoenix Admin Node 的 `src/modules/phoenix-function-develop`。
- `manifest.json` 是路由、能力、数据归属与 Host 复用边界的唯一声明。

已迁入“功能列表”及“功能基础资料详情、新增、编辑”纵切。功能列表的模板、样式、筛选、排序、分页算法及原单测均从 Legacy 金样本 `eeb1fdece00a0bc43127b0834ef516ccf2c40a75` 原样取得；基础资料编辑状态机和后端变更集也保留原算法与单测。评估、变更历史、删除、批量删除、导入导出和其他页面仍不属于此批次，不能将其误认为已迁移。

生产环境保持 `synchronize=false`。现有 `0001` DDL 制品、ID、版本和 SHA-256 均未改变；本纵切不执行 DDL 或数据导入。`phoenix_function` 与 `phoenix_config` 继续作为 Legacy 兼容来源，基础资料的创建和更新须经 Host 的 `function:create`、`function:update` 能力校验后才可调用。

Pah v2 的受控发布制品位于 `midway/phoenix-function-develop`：Host 固定要求的 `pah-plugin.artifacts.json` 与小写安全 `migrations/` 路径是该协议的文件名例外；其余新增业务适配文件继续使用 `Pfd` 前缀。SQL 仅在通过 dry-run、可信备份证明和隔离恢复演练后由 Host 编译期发布编排执行；插件与 Vue 页面都不提供 DDL 执行入口。

## 不可变业务模块与发布门禁

`pnpm admin-plugin:build:business-module -- --output /private/tmp/function.pah.cool` 从干净 Git 工作树生成 `pah-business-module`：先构建 runtime、同步 descriptor、校验 Pah 制品与源码包，再把 Node/Vue payload、`plugin.json` 和逐文件 SHA-256 写入固定时间戳的 ZIP。发布采用硬链接 no-replace，已存在输出或发布窗口内新出现的同名输出都会失败，不会覆盖文件。

模块默认卸载保留 `phoenix_function`、`phoenix_config`、`phoenix_plan`、migration/repair ledger 与管理员 assignment；重装必须保留这些已保留数据。`pnpm admin-plugin:assemble:business-module` 仅接受干净的 Node/Vue Host Git 快照、已校验模块和受控 registry evidence，生成独立装配目录；它不复制产品源码进 Host。

本插件正式要求 `phoenix-wing >=0.6.2 <0.7.0`。2026-08-04 registry 的 `phoenix-wing` 和 `@phoenix-wing/db-node` 的 `latest` 仍为 `0.6.1`，因此当前只能生成候选模块，不能宣称正式兼容或执行生产装配。`pnpm admin-plugin:verify:release-availability -- --registry-evidence <受控证据.json>` 会在两个已发布 `latest` 都达到 0.6.2 前 fail-closed；本地源码、`file:`、`link:`、`workspace:` 与 override 均不能替代该证据。

路由同样由已安装并启用的 Pah manifest 物化。`config.ts` 只负责 COOL 编译期发现和父级重定向；不能为了在 `verified` 状态显示页面而再写一份静态业务路由或菜单。
