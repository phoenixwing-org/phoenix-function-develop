# Phoenix软件开发评估系统

## 项目概述

本项目用于管理和展示软件开发评估系统的数据，支持从Excel文件导入数据，前端进行增删改查操作，并以多种视图方式展示。

> 📖 **详细需求请查看**: [需求文档.md](./doc/需求文档.md)

## 技术栈

- **后端**: NestJS + TypeScript
- **前端**: Vue 3 + TypeScript + Element Plus
- **状态管理**: Pinia（支持持久化）
- **数据格式**: Excel (xlsx) ↔ JSON

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- pnpm >= 8.0.0

### 安装依赖

```bash
# 安装所有依赖（包括根目录、后端、前端）
pnpm install:all

# 或者分别安装
pnpm install              # 根目录依赖
cd backend && pnpm install # 后端依赖
cd frontend && pnpm install # 前端依赖
```

### config.json
把 backend/config/config.example.json复制为 config.json
修改为自定义内容。
就可以适配个性需求。

### 启动项目

```bash
# 同时启动前后端（推荐）
pnpm dev

# 或者分别启动
pnpm dev:backend  # 后端（端口：9201）
pnpm dev:frontend # 前端（端口：9202）
```

## 项目结构

```
phoenix-function-develop/
├── backend/          # NestJS 后端服务
├── frontend/         # Vue3 前端应用
├── doc/              # 文档和数据文件
│   └── 需求文档.md   # 详细需求文档
└── README.md         # 本文件
```

## 核心功能

- ✅ Excel数据导入和转换
- ✅ 前端数据增删改查（Pinia持久化）
- ✅ 功能列表和全景图
- ✅ 功能标签颜色渲染（按年份）
- ✅ 数据保存（JSON/Excel格式，带日期）

> 更多功能详情请查看 [需求文档.md](./doc/需求文档.md)

## 相关文档

- [需求文档.md](./doc/需求文档.md) - 完整的需求规格说明、API设计、页面设计等
