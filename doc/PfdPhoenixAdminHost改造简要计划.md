<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Pfd / Phoenix Admin Host 改造简要计划

日期：2026-07-23
状态：实施中；Function 已完成 Wing Ribbon 外壳、Primary Host、全局日志下栏与 Footer 控制

## 方向

- 建设 Phoenix Admin Host，基于 Cool Admin Vue/NodeJS 的 Phoenix 维护分叉。
- Function 与 Open Issue 作为编译期业务模块接入，不先建设动态插件市场。
- Host 统一登录、用户、部门、系统角色、菜单和系统审计。
- 业务模块保留资源级权限；前端菜单/按钮权限不能替代后端资源校验。
- UI 最终支持 Cool 经典侧栏与 Ribbon 工作台按配置/模块选择。
- Function 先直接接入 Wing 的 Ribbon 与 Workbench 能力，沿用现有页面、权限和页签状态；Primary、Properties 与 Log 分阶段加入。
- Cool Admin / Phoenix Admin Host 属于后续宿主决策，不作为当前 Function 界面改造的前置条件。

完整调查与计划位于：`../phoenix-ai-workspaces/phoenix-admin-host/`。

## Function 当前三阶段

1. Ribbon（已完成）：用 Wing 的 Toolbar、Ribbon 分类/分组和 Workbench 页签替换原左侧导航及手写头部；保留现有权限判断、页面组件和页签状态。
2. Primary（Host 已完成）：`PhoenixPage` 的既有属性槽在工作台内自动进入左侧 Primary，独立路由继续回退到原右侧属性栏；宽度、显隐由统一壳管理。事务型对话框暂时保留；编辑抽屉不迁入 Primary，暂纳入 Wing 共享整合。
3. 下栏与 Footer（日志阶段已完成）：Wing `PnwShellLogPanel` 承载全局 `outputStore` 运行记录，支持清空、收起和高度调节；Footer 提供 Primary/下栏开关、当前页面、日志数量和未保存状态。

`HomeView` 已在第一阶段成为统一外壳，因此所有业务页已共享 Toolbar、Ribbon 和 Workbench。主页内部内容不单独推翻重做；在第二、三阶段随各页面迁移自然收敛到同一架构。

## 编辑抽屉 TODO（Wing 共享整合）

- [x] Function 未重写 `FunctionDetailView`、业务表单、DTO、API、权限和校验，只替换两处抽屉宿主。
- [x] Wing 已提炼 `PnwEditorDrawerHost`、编辑身份与关闭守卫契约，完成构建、类型检查和单元测试。
- [x] Wing 只共享容器、生命周期、dirty 关闭保护、响应式样式和工作台身份；`FunctionDetailView`、业务 DTO、API、权限与校验继续留在 Function。
- [x] Wing 0.5.1 本地候选已由 Function 受控本地模式消费；`FunctionList` / `FunctionCards` 两处 `el-drawer` 已替换为 `PfdEditorDrawerHost`，完成宽窄屏、编辑身份和 dirty 关闭保护浏览器验收。
- [x] 普通 Registry 0.4.3 模式保留兼容回退并通过 Vite 构建；未写入 `link:`、`file:`、override 或修改 `node_modules`。
- [ ] 待用户另行决定发布 Wing 0.5.1 后，再把 Function manifest / lockfile 从 Registry 0.4.3 精确升级并移除兼容回退。
- [ ] Open Issue 作为第二消费者完成 fixture 与行为验收后，再宣布该公共 API 稳定。
- [x] 该事项不属于 Cool Admin / Phoenix Admin Host 改造，不阻塞当前 Function 的其他 Wing 低风险整合。

## 顺序

1. 记录历史贡献范围，完成 Apache-2.0 默认许可切换，并形成接口、权限和数据基线。
2. 完成 Wing 低风险共享改造，不涉及复杂界面架构。
3. 分叉 Cool Admin 前后端，建立 Phoenix Admin Host，先加固认证和 PostgreSQL 支持。
4. 用 Open Issue 验证模块机制、身份映射和双层权限。
5. 按 catalog、evaluation、planning/PMS、work-hours、data、config 顺序迁移 Function。
6. 组合发行稳定后，再决定是否需要动态插件 SDK。

## Function 必须先解决的问题

- 当前 Base64 令牌不可作为安全认证令牌，新宿主不得复制。
- Action 等接口需要完整认证、系统能力和资源策略检查。
- 角色权限映射不能继续在前端、守卫和认证服务中重复维护。
- 前端类型检查目前有错误，迁移前需建立零错误基线。
- 数据库从手写初始化 SQL 转为版本化 migration，并提供导入校验和回滚。
- 原全局壳、手写页签和宿主 process store 不能并存为多套状态真相。

## 许可切换与历史贡献说明

- [x] 根许可证及根、前端、后端 package manifest 的项目许可统一切换为 `Apache-2.0`。
- [x] 项目集合称谓使用 `The Phoenix Contributors` / “Phoenix 贡献者”，不把全部权利统一写给某家公司或个人。
- [x] 每位个人贡献者继续保留其依法享有的著作权、署名和 Git 历史。
- [x] 原 AGPL-3.0 正文保存在 `LICENSES/PfdAGPL-3.0-only.txt`，作为许可切换前的历史附件。
- [x] `PfdAUTHORS.md` 记录贡献身份、提交数和 jzkl 的历史个人贡献范围。
- [x] `PfdLICENSE-NOTICE.md` 记录当前默认许可、历史状态、第三方许可边界，以及 jzkl 于 2026-07-23 同意历史贡献改按 Apache-2.0 许可的维护记录。
- [x] 不另设 CLA 或签字流程；许可切换不等于著作权转让，继续保留贡献者署名与 Git 历史。
- [x] 第三方源码、依赖和未来 Cool Admin MIT 内容继续保留其原许可证及权利声明，不因 Function 根许可证切换而改变。

## 历史贡献清单

Git 历史识别到：

| Git 身份 | 提交数 | 处理 |
|---|---:|---|
| Phoenix Wing `<3301647@qq.com>` | 95 | 记录为主要历史提交身份 |
| Phoenix `<3301647@qq.com>` | 6 | 与上一身份邮箱相同，合并核实 |
| jzkl `<jzkl1@user.noreply.gitee.com>` | 17 | 历史个人贡献者；保留署名和提交范围 |

jzkl 的 14 个非合并贡献提交：

| 日期 | 提交 | 主题 |
|---|---|---|
| 2025-11-24 | `92ece67` | PMS 项目排期 |
| 2025-11-25 | `cd511bc` | 删除功能排期字段 |
| 2025-11-25 | `d585c88` | PMS 增强 |
| 2025-11-25 | `22b83e1` | 登录修复 |
| 2025-11-25 | `792ef68` | 年计划 JSON 导出/拉取 |
| 2025-11-26 | `d64988b` | 年视图高亮修复 |
| 2025-11-26 | `5d60c11` | 年计划数据库保存 |
| 2025-11-26 | `6986b3f` | 年计划拖动优化 |
| 2025-11-26 | `81c33b4` | 年计划操作日志 |
| 2025-11-27 | `3b73b42` | 年计划日志/配置并表 |
| 2025-12-02 | `acefb69` | 飞书登录认证增强 |
| 2025-12-02 | `c8f3172` | Action 显示 realname |
| 2025-12-02 | `7420f1b` | 评价人显示 realname |
| 2025-12-05 | `146aa6c` | 飞书 token/code 校验与前端登录优化 |

另有 3 个合并提交，不重复计算原创内容，但保留在内部审计记录中。

## Function 迁移验收

- 全部后端路由分类为公开、已认证、系统能力或资源策略，并有自动化覆盖。
- 伪造、过期、撤销和禁用用户令牌被拒绝。
- 前后端类型检查、核心契约和集成测试通过。
- 关键页面、计算、导入导出和 PMS 黄金样例一致。
- PostgreSQL 数据行数、引用、业务 ID 和抽样结果可核对。
- 切换和回滚完成演练，没有不可解释的数据丢失。
- Apache-2.0 默认许可、历史 AGPL 附件、贡献记录和第三方许可边界保持一致。
