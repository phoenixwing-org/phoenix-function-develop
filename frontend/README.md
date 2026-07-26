# Phoenix Function Develop Frontend

当前版本：`0.2.0`

Vue 3 + TypeScript 前端。界面工作台基于 `phoenix-wing@0.5.1`：Ribbon 提供功能入口，Workbench 管理打开页签，页面属性进入左侧 Primary，运行记录位于下方，编辑功能使用 Wing 抽屉宿主。

## 开发与验证

请在仓库根目录执行：

```bash
pnpm dev:frontend
pnpm --filter ./frontend test
pnpm --filter ./frontend build
```

完整质量门禁使用根目录 `pnpm check`，会同时检查后端类型、前端类型、全部回归测试和生产构建。

本地联调 Wing 包时可使用：

```bash
pnpm --filter ./frontend dev:local-wing
pnpm --filter ./frontend build:local-wing
```

常规依赖必须保持 `phoenix-wing` 的发布版本；不要写入 `link:`、`file:` 或 package override。

## 环境变量配置

在项目根目录创建 `.env` 文件（或 `.env.local`、`.env.development`、`.env.production`），配置以下环境变量：

### 必需配置

- `VITE_API_BASE_URL`: API 基础URL，默认 `http://localhost:9201`

### 可选配置

- `VITE_FEISHU_APP_ID`: 飞书应用ID（如果使用飞书登录）
- `VITE_FEISHU_REDIRECT_URI`: 飞书登录回调地址（如果使用飞书登录）
- `VITE_TOKEN_CHECK_INTERVAL_MINUTES`: Token 检查间隔（分钟），默认 `5` 分钟

### 示例配置

```env
# API 基础URL
VITE_API_BASE_URL=http://localhost:9201

# 飞书登录配置
VITE_FEISHU_APP_ID=your_feishu_app_id
VITE_FEISHU_REDIRECT_URI=http://localhost:9202/login

# Token 检查间隔配置（分钟）
VITE_TOKEN_CHECK_INTERVAL_MINUTES=5
```

### 说明

- 所有环境变量必须以 `VITE_` 开头才能在客户端代码中使用
- Token 有效期由后端 `AUTH_TOKEN_EXPIRES_IN_HOURS` 决定，前端只读取签名令牌中的 `exp`
- 修改环境变量后需要重启开发服务器才能生效
- 如果不配置这些环境变量，系统会使用默认值

## 相关文档

- [项目根 README](../README.md)
- [Wing 界面改造简要实施计划](../doc/PfdWing界面改造简要实施计划.md)
- [文档目录](../doc/README.md)
