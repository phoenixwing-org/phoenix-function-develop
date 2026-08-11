# Phoenix软件开发评估系统

当前版本：`0.2.1`（2026-07-31）

正式仓库：[Gitee / phoenixwing / phoenix-function-develop](https://gitee.com/phoenixwing/phoenix-function-develop)

## 项目概述

本项目用于管理和展示软件开发评估系统的数据，支持从Excel文件导入数据，前端进行增删改查操作，并以多种视图方式展示。

`0.2.1` 升级至 Phoenix Wing `0.6.0` 的受控工作台 Layout：Ribbon、页签、Primary、下方运行日志和 Footer 由同一外壳编排；Bottom 是全局工作台状态，切换页面不会改变其开闭状态。业务 API、权限、PostgreSQL 表结构和数据格式保持兼容。

> 📖 **详细需求请查看**: [需求文档.md](./docs/需求文档.md)

## 技术栈

- **后端**: NestJS + TypeScript
- **前端**: Vue 3 + TypeScript + Element Plus
- **工作台**: Phoenix Wing `0.6.0`（受控 Workbench Layout、Ribbon、Primary、全局日志 Bottom 与编辑抽屉宿主）
- **状态管理**: Pinia（支持持久化）
- **数据格式**: Excel (xlsx) ↔ JSON
- **数据库**: PostgreSQL（`pg` + TypeORM）

## 快速开始

### 环境要求

- Node.js `22.23.1`（支持范围 `>=22.12.0 <23`）
- pnpm `10.15.1`（由根目录 `packageManager` 固定）

### 安装依赖

```bash
# 在工作区根目录安装全部依赖
pnpm install --frozen-lockfile
```

### 初始配置

以 `backend/config/config.example.json` 为模板准备本地配置 JSON；可按部署环境调整后导入。不要将真实凭据提交到仓库。

### 启动项目

```bash
# 同时启动前后端（推荐）
pnpm dev

# 或者分别启动
pnpm dev:backend  # 后端（端口：9201）
pnpm dev:frontend # 前端（端口：9202）
```

默认启动仅输出后端服务地址、警告和错误，避免 Nest 的模块/路由枚举淹没终端。排障时在 `backend/.env` 设置 `PFD_DEBUG_LOGS=true`，重启后会显示 Nest 详细启动日志及受控业务日志；旧 `BACKEND_LOG` 暂时兼容，但不再建议新增使用。

当前终端必须使用 Node 22；若看到 `Unsupported engine`（例如 Node 20），请先执行 `nvm use 22` 或安装 Node 22 后再运行 `pnpm dev`。

### 提交前质量门禁

```bash
# 依次执行前后端类型检查、回归测试和生产构建
pnpm check
```

工作区只以根目录 `pnpm-lock.yaml` 为依赖锁定依据；本地与 CI 使用相同命令，禁止在 `backend`、`frontend` 单独维护锁文件。

同步到 GitHub 并启用 Actions 时，[Pfd Quality Gate](./.github/workflows/PfdQualityGate.yml) 会在推送和合并请求上执行冻结依赖安装与同一套门禁。当前仓库 remote 为 Gitee，远程必需检查需在实际托管平台另行启用。

## 项目结构

```
phoenix-function-develop/
├── backend/          # NestJS 后端服务
├── frontend/         # Vue3 前端应用
├── docs/              # 文档和数据文件
│   ├── README.md     # 📚 文档目录索引（推荐先看）
│   ├── 需求文档.md   # 主需求文档
│   ├── INIT.md       # 项目初始化指南
│   └── ...           # 其他需求文档
└── README.md         # 本文件
```

## 核心功能

- ✅ Excel数据导入和转换
- ✅ 前端数据增删改查（Pinia持久化）
- ✅ 功能列表和全景图
- ✅ 功能标签颜色渲染（按年份）
- ✅ 数据保存（JSON/Excel格式，带日期）
- ✅ 功能详情页面（支持Markdown）
- ✅ 配置管理页面
- ✅ Action操作记录
- ✅ 评估功能（多人评估、采纳评估）
- ✅ PostgreSQL数据库支持
- ✅ Phoenix Wing Ribbon、工作台页签、Primary、日志下栏与 Footer
- ✅ 功能列表/功能卡片统一编辑抽屉及未保存变更保护

> 更多功能详情请查看 [需求文档.md](./docs/需求文档.md)

## 许可与贡献者

项目当前默认采用 [Apache License 2.0](./LICENSE)。项目自有部分的集合性版权标识为“Copyright © 2024–2026 凤凰之翼（PhoenixWing）贡献者” / `Copyright 2024–2026 PhoenixWing contributors`；该标识不表示著作权及其他依法享有的权利统一归属于某家公司或个人。

历史贡献身份、jzkl 的个人贡献范围、许可切换前的 AGPL-3.0 状态以及第三方权利保留，见 [PfdAUTHORS.md](./PfdAUTHORS.md) 与 [PfdLICENSE-NOTICE.md](./PfdLICENSE-NOTICE.md)。第三方依赖继续适用各自许可证。

## 📚 文档目录

**👉 [查看完整文档目录](./docs/README.md)**

### 快速导航

- 📖 **[文档目录索引](./docs/README.md)** - 所有文档的索引和快速链接
- 🚀 **[项目初始化指南](./docs/INIT.md)** - 新开发者必读
- 📋 **[主需求文档](./docs/需求文档.md)** - 完整的需求规格说明
- 🗄️ **[数据库初始化指南](./docs/INIT.md)** - PostgreSQL 本地配置、初始化与运行说明
- 🧩 **[Wing 界面改造计划](./docs/PfdWing界面改造简要实施计划.md)** - 已完成的工作台改造范围与验收
- 📝 **[变更记录](./docs/CHANGELOG.md)** - 版本发布与文档更新记录

### 功能文档

- [功能详情需求文档](./docs/功能详情需求文档.md) - 功能详情页面设计
- [外包费用需求文档](./docs/外包费用需求文档.md) - 外包费用功能需求
- [配置管理页面需求](./docs/配置管理页面需求.md) - 配置管理功能需求
- [Action记录表功能需求文档](./docs/Action记录表功能需求文档.md) - Action记录和评估功能
- [配置项编辑组件设计](./docs/配置项编辑组件设计.md) - 组件设计文档
