<!-- SPDX-FileCopyrightText: 2026 The Phoenix Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# Pfd Wing 界面改造简要实施计划

首次制定：2026-07-23

最近点检：2026-07-26

状态：Function `0.2.0` 当前阶段已完成

## 目标

在尽量不重写业务页面的前提下，使用 Phoenix Wing 统一 Function 的 Ribbon、工作台、Primary、日志下栏、Footer 和编辑抽屉宿主。既有业务组件、DTO、API、权限与校验继续由 Function 维护。

## 已完成

1. Ribbon 与工作台：使用 Wing 的 Ribbon 分类、工具组和 Workbench 页签替换原左侧导航及手写头部，保留既有页面和权限判断。
2. Primary：`PhoenixPage` 的属性内容在工作台内进入左侧 Primary；独立路由仍可回退到页面原有属性区域。
3. 日志下栏与 Footer：使用 `PnwShellLogPanel` 承载全局运行记录，支持清空、收起和高度调节；Footer 统一控制 Primary 与下栏，并显示页面、日志及未保存状态。
4. 页面适配：主页纳入统一外壳；工时分析、PMS 等页面完成重复 Header、窄屏布局和图表首次进入尺寸适配。
5. 编辑抽屉：`FunctionList` 与 `FunctionCards` 通过 `PfdEditorDrawerHost` 使用 Wing 0.5.1 的 `PnwEditorDrawerHost`，保留编辑身份、dirty 关闭保护及宽窄屏样式，不再维护旧版兼容回退。
6. 依赖与许可：`phoenix-wing` manifest 与 lockfile 已精确升级到 0.5.1；项目默认许可已统一为 Apache-2.0，历史贡献与许可说明保存在 `PfdAUTHORS.md` 和 `PfdLICENSE-NOTICE.md`。
7. Primary 排版：筛选类面板统一为固定标题列与弹性控件列；工时分析、功能列表/卡片、PMS、数据管理和配置管理在 240 / 293 / 480px Primary 宽度下完成浏览器点检，无横向溢出。

## 实施约束

- Function 新增文件、组件和类型使用 `Pfd` 前缀并保持该大小写。
- 优先复用 Wing 公共能力；Function 只保留必要的业务语义适配层。
- 不重写既有业务表单、接口、权限、计算和导入导出流程。
- 其他宿主或跨仓架构规划在独立工作区维护，不纳入本文和本阶段完成条件。

## 当前验收

- [x] 前端 TypeScript / Vue 类型检查零错误。
- [x] 前端 Registry 依赖模式生产构建通过。
- [x] 前端受控本地 Wing 模式生产构建通过。
- [x] 后端 TypeScript 构建通过。
- [x] 关键页面和两处编辑抽屉完成浏览器回归。
- [x] Primary 两列排版、数据操作区和配置操作网格完成窄宽度回归。
- [x] 未写入 `link:`、`file:`、override，也未修改 `node_modules`。

以上验收完成后，本计划归档；后续仅在发现 Function 自身回归时重新开启。
