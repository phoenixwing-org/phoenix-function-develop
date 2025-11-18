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

# 环境配置
NODE_ENV=development

# 后端服务端口
PORT=9201
```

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
- ✅ 看到 `⚠️ 数据库连接失败，使用 JSON 文件存储` 表示数据库未连接，会回退到 JSON 文件模式
- ✅ 看到 `后端服务运行在 http://localhost:9201` 表示服务启动成功

#### 4.2 启动前端服务（另一个终端）

```bash
cd frontend
npm run dev
```

### 5. 导入初始数据（可选）

如果数据库表已创建但还没有数据，可以从 JSON 文件导入：

#### 方式一：使用 API 接口（推荐）

```bash
# 导入默认的 functions.json
curl -X POST http://localhost:9201/api/data/import \
  -H "Content-Type: application/json" \
  -d '{}'
```

#### 方式二：使用 REST Client

打开 `api.http` 文件，找到 "导入数据到数据库" 部分，点击 "Send Request" 按钮。

### 6. 验证初始化

#### 6.1 检查数据库状态

```bash
curl http://localhost:9201/api/data/db-status
```

或者使用 REST Client：打开 `api.http`，点击 "检查数据库状态" 请求。

#### 6.2 检查数据

```bash
curl http://localhost:9201/api/data/json | head -20
```

或者使用 REST Client：打开 `api.http`，点击 "拉取所有 JSON 数据" 请求。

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

4. 如果连接失败，系统会自动回退到 JSON 文件存储模式，不影响基本功能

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

