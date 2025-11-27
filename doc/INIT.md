# 项目初始化指南

## 初始化步骤

### 1. 数据库初始化（如果还未完成）

#### 1.1 创建数据库和用户

```bash
# 以 postgres 用户登录 PostgreSQL
psql -U postgres

# 创建数据库
CREATE DATABASE "phoenix-function-develop";

# 创建用户
CREATE USER "phoenix-function-develop" WITH PASSWORD 'your_secure_password';

# 授予权限
GRANT ALL PRIVILEGES ON DATABASE "phoenix-function-develop" TO "phoenix-function-develop";

# 退出
\q
```

#### 1.2 执行初始化 SQL 脚本

```bash
# 连接到数据库并执行初始化脚本
psql -U phoenix-function-develop -d phoenix-function-develop -f backend/database/init.sql
```

或者手动执行：

```bash
psql -U phoenix-function-develop -d phoenix-function-develop
```

然后在 psql 中执行：

```sql
\i backend/database/init.sql
```

### 2. 配置环境变量

#### 2.1 检查 .env 文件

确保 `backend/.env` 文件存在并配置正确：

```bash
cd backend
cat .env
```

应该包含以下配置：

```env
# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=phoenix-function-develop
DB_PASSWORD=your_secure_password_here  # ⚠️ 请修改为实际密码
DB_NAME=phoenix-function-develop

# 登录密码（必填，为空则不允许登录）
LOGIN_PASSWORD=your_login_password_here

# 数据导入权限控制（可选，仅在安装时需要）
# CAN_IMPORT_DATA=true  # 设置为 true 允许导入数据，安装完成后建议设置为 false 或删除

# DataService 日志控制（可选，用于调试）
# BACKEND_LOG=true  # 设置为 true 启用后端详细日志输出（所有服务），默认 false

# 环境配置
NODE_ENV=development

# 后端服务端口
PORT=9201
```

**重要说明**：
- `LOGIN_PASSWORD`：登录密码，**必填**。如果为空，系统将不允许登录。
- `CAN_IMPORT_DATA`：数据导入权限控制，仅在安装时需要设置为 `true`。安装完成后建议设置为 `false` 或删除该配置项，以禁用数据导入功能。

#### 2.2 如果 .env 不存在，从模板创建

```bash
cd backend
cp .env.example .env
# 然后编辑 .env 文件，填入实际的数据库密码
```

### 3. 安装依赖

#### 3.1 后端依赖

```bash
cd backend
pnpm install
```

#### 3.2 前端依赖

```bash
cd frontend
pnpm install
```

### 4. 启动服务

#### 4.1 启动后端服务

```bash
cd backend
npm run start:dev
```

**检查点：**
- ✅ 看到 `✅ 数据库连接成功，使用数据库存储` 表示数据库连接正常
- ⚠️ 如果看到数据库连接失败的错误，需要检查数据库配置，系统**不再支持** JSON 文件存储模式
- ✅ 看到 `后端服务运行在 http://localhost:9201` 表示服务启动成功

#### 4.2 启动前端服务（另一个终端）

```bash
cd frontend
npm run dev
```

### 5. 导入初始数据（可选）

如果数据库表已创建但还没有数据，可以从 JSON 文件导入：

> **注意**：JSON 文件仅用于数据备份和恢复，系统不再支持 JSON 文件存储模式。所有数据必须存储在数据库中。

#### 前提条件

导入数据需要设置环境变量 `CAN_IMPORT_DATA=true`（在 `backend/.env` 文件中）：

```env
# 数据导入权限控制
CAN_IMPORT_DATA=true  # 设置为 true 允许导入数据，安装完成后建议设置为 false 或删除此行
```

#### 方式一：使用 API 接口（推荐）

```bash
# 导入默认的 functions.json
curl -X POST http://localhost:9201/api/data/import \
  -H "Content-Type: application/json" \
  -d '{}'
```

#### 方式二：使用 REST Client

打开 `api.http` 文件，找到 "导入数据到数据库" 部分，点击 "Send Request" 按钮。

#### 方式三：通过前端界面导入

1. 登录系统后，进入"数据管理"页面
2. 点击"导入 JSON 到数据库"按钮
3. 选择要导入的 JSON 文件
4. 确认导入操作

> **安全提示**：安装完成后，建议将 `CAN_IMPORT_DATA` 设置为 `false` 或删除该配置项，以禁用数据导入功能，防止未授权操作。

### 6. 验证初始化

#### 6.1 检查数据库状态

```bash
curl http://localhost:9201/api/database/status
```

或者使用 REST Client：打开 `api.http`，点击 "检查数据库状态" 请求。

#### 6.2 检查数据

```bash
# 检查数据库中的数据
curl http://localhost:9201/api/data/list?page=1&pageSize=10
```

或者使用 REST Client：打开 `api.http`，点击 "获取列表数据" 请求。

> **注意**：`/api/data/json` 接口返回的是从数据库读取的数据，不是从 JSON 文件读取。JSON 文件仅用于数据备份和恢复。

## 快速检查清单

- [ ] PostgreSQL 数据库已安装并运行
- [ ] 数据库 `phoenix-function-develop` 已创建
- [ ] 用户 `phoenix-function-develop` 已创建并授权
- [ ] SQL 初始化脚本已执行（`backend/database/init.sql`）
- [ ] `backend/.env` 文件已配置数据库连接信息
- [ ] 后端依赖已安装（`cd backend && pnpm install`）
- [ ] 前端依赖已安装（`cd frontend && pnpm install`）
- [ ] 后端服务已启动（`cd backend && npm run start:dev`）
- [ ] 前端服务已启动（`cd frontend && npm run dev`）
- [ ] 数据库连接成功（查看后端日志）
- [ ] 数据已导入（如果需要）

## 常见问题

### Q: 数据库连接失败怎么办？

1. 检查 PostgreSQL 服务是否运行：
   ```bash
   pg_isready
   # 或
   psql -U postgres -c "SELECT version();"
   ```

2. 检查 `.env` 文件中的数据库配置是否正确

3. 检查数据库用户权限：
   ```bash
   psql -U postgres -d phoenix-function-develop -c "\du"
   ```

4. **重要**：系统**不再支持** JSON 文件存储模式，必须确保数据库连接正常才能使用系统功能
5. JSON 文件仅用于数据备份和恢复，不能作为主要存储方式

### Q: 如何确认数据库表已创建？

```bash
psql -U phoenix-function-develop -d phoenix-function-develop -c "\dt"
```

应该看到 `functions` 表。

### Q: 如何查看表结构？

```bash
psql -U phoenix-function-develop -d phoenix-function-develop -c "\d functions"
```

### Q: 如何查看表中的数据数量？

```bash
psql -U phoenix-function-develop -d phoenix-function-develop -c "SELECT COUNT(*) FROM functions;"
```

### Q: 如何重置数据库？

```bash
# 删除表（谨慎操作！）
psql -U phoenix-function-develop -d phoenix-function-develop -c "DROP TABLE IF EXISTS functions CASCADE;"

# 重新执行初始化脚本
psql -U phoenix-function-develop -d phoenix-function-develop -f backend/database/init.sql
```

## 下一步

初始化完成后，可以：

1. **测试 API 接口**：使用 `api.http` 文件进行接口测试
2. **运行自动化测试**：`cd backend && npm run test:api`
3. **访问前端应用**：打开浏览器访问前端地址（通常是 `http://localhost:9202`）
4. **查看文档**：
   - `backend/database/README.md` - 数据库使用说明
   - `test/README.md` - API 测试说明
   - `doc/PostgreSQL数据库迁移需求文档.md` - 数据库迁移文档

