# Vue 3 + TypeScript + Vite

This template should help get you started developing with Vue 3 and TypeScript in Vite. The template uses Vue 3 `<script setup>` SFCs, check out the [script setup docs](https://v3.vuejs.org/api/sfc-script-setup.html#sfc-script-setup) to learn more.

Learn more about the recommended Project Setup and IDE Support in the [Vue Docs TypeScript Guide](https://vuejs.org/guide/typescript/overview.html#project-setup).

## 环境变量配置

在项目根目录创建 `.env` 文件（或 `.env.local`、`.env.development`、`.env.production`），配置以下环境变量：

### 必需配置

- `VITE_API_BASE_URL`: API 基础URL，默认 `http://localhost:9201`

### 可选配置

- `VITE_FEISHU_APP_ID`: 飞书应用ID（如果使用飞书登录）
- `VITE_FEISHU_REDIRECT_URI`: 飞书登录回调地址（如果使用飞书登录）
- `VITE_TOKEN_EXPIRE_HOURS`: Token 过期时间（小时），默认 `24` 小时
- `VITE_TOKEN_CHECK_INTERVAL_MINUTES`: Token 检查间隔（分钟），默认 `5` 分钟

### 示例配置

```env
# API 基础URL
VITE_API_BASE_URL=http://localhost:9201

# 飞书登录配置
VITE_FEISHU_APP_ID=your_feishu_app_id
VITE_FEISHU_REDIRECT_URI=http://localhost:9202/login

# Token 过期时间配置（小时）
VITE_TOKEN_EXPIRE_HOURS=24

# Token 检查间隔配置（分钟）
VITE_TOKEN_CHECK_INTERVAL_MINUTES=5
```

### 说明

- 所有环境变量必须以 `VITE_` 开头才能在客户端代码中使用
- 修改环境变量后需要重启开发服务器才能生效
- 如果不配置这些环境变量，系统会使用默认值