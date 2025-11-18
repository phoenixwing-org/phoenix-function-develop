# 数据库使用说明

## 1. 数据库初始化

### 1.1 创建数据库和用户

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

### 1.2 执行初始化脚本

```bash
# 连接到数据库
psql -U phoenix-function-develop -d phoenix-function-develop

# 执行初始化脚本
\i backend/database/init.sql

# 或者直接执行
psql -U phoenix-function-develop -d phoenix-function-develop -f backend/database/init.sql
```

### 1.3 如果表已存在，删除并重建（推荐）

如果数据库表已经创建并使用旧命名，建议删除并重建：

```bash
# 连接到数据库
psql -U phoenix-function-develop -d phoenix-function-develop

# 删除旧表（谨慎操作！会删除所有数据）
DROP TABLE IF EXISTS functions CASCADE;

# 重新执行初始化脚本
\i backend/database/init.sql
```

**注意：** 
- 删除表会丢失所有数据，请先备份
- 重建后使用小驼峰命名，与 TypeScript Entity 字段名完全一致
- 如果已有数据，可以先导出，重建后再导入

### 1.4 如果表已存在，删除外键约束（必须）

如果数据库表已经创建了外键约束，**必须**先删除约束以允许非严格数据：

```bash
# 删除外键约束
psql -U phoenix-function-develop -d phoenix-function-develop -f backend/database/remove-foreign-key.sql
```

或者在 psql 中直接执行：

```sql
-- 删除 functions 表上的所有外键约束
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'functions'::regclass
        AND contype = 'f'
    ) LOOP
        EXECUTE format('ALTER TABLE functions DROP CONSTRAINT IF EXISTS %I', r.conname);
        RAISE NOTICE '已删除外键约束: %', r.conname;
    END LOOP;
END $$;
```

或者直接删除已知的约束名：

```sql
-- 删除 TypeORM 自动生成的外键约束
ALTER TABLE functions DROP CONSTRAINT IF EXISTS FK_aa59bf038ddac20f383f3594725;
```

**注意：** 
- 新创建的表不会包含外键约束
- 如果遇到外键约束错误，必须执行此操作
- 删除约束不会影响数据，只是移除了数据完整性检查

## 2. 配置环境变量

### 2.1 创建 .env 文件

复制 `.env.example` 文件并重命名为 `.env`：

```bash
cd backend
cp .env.example .env
```

### 2.2 编辑 .env 文件

编辑 `backend/.env` 文件，填入实际的数据库配置：

```env
# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=phoenix-function-develop
DB_PASSWORD=your_secure_password_here  # ⚠️ 请修改为实际密码
DB_NAME=phoenix-function-develop

# 环境配置
NODE_ENV=development

# 服务器配置（如果需要）
PORT=9201
```

**重要提示：**
- ⚠️ `.env` 文件包含敏感信息，**不要提交到 Git**
- ✅ `.env.example` 是模板文件，可以提交到 Git
- 🔒 确保 `.gitignore` 中包含 `.env`

## 3. 数据导入

### 3.1 通过 API 导入（推荐）

使用后端提供的 `/api/data/import` 接口：

**导入默认的 functions.json：**
```bash
curl -X POST http://localhost:9201/api/data/import \
  -H "Content-Type: application/json" \
  -d '{}'
```

**导入指定的备份文件：**
```bash
curl -X POST http://localhost:9201/api/data/import \
  -H "Content-Type: application/json" \
  -d '{"filename": "functions_20250113110323.json"}'
```

**响应示例：**
```json
{
  "code": 200,
  "message": "导入成功: 总计 100 条，新增 50 条，更新 50 条",
  "data": {
    "total": 100,
    "inserted": 50,
    "updated": 50,
    "errors": []
  }
}
```

### 3.2 导入逻辑说明

- **以 `id` 为基准进行 upsert**：
  - 如果记录存在（根据 `id`），则更新该记录
  - 如果记录不存在，则插入新记录
  - 如果没有 `id`，则插入新记录（数据库自动生成 `id`）

- **批量处理**：自动分批处理，每批 100 条，提高性能

- **错误处理**：记录导入过程中的错误，不影响其他记录的导入

## 4. 兼容模式

系统支持**数据库优先，JSON 文件回退**的兼容模式：

- ✅ 如果数据库连接成功，优先使用数据库
- ✅ 如果数据库连接失败，自动回退到 JSON 文件存储
- ✅ 无需修改前端代码，后端自动适配

## 5. 数据格式转换

### 前端格式 → 数据库格式（使用小驼峰命名）

| 前端字段 | 数据库字段 | TypeScript 字段 | 说明 |
|---------|-----------|----------------|------|
| `function` | `functionName` | `functionName` | 功能名称 |
| `competitor` | `competitor` | `competitor` | 对标软件 |
| `competitorMore` | `competitorMore` | `competitorMore` | 多个竞争方 |
| `targetYear` | `targetYear` | `targetYear` | 目标年份 |
| `personMonths` | `personMonths` | `personMonths` | 人月数 |
| `outsourceCost` | `outsourceCost` | `outsourceCost` | 外包费用 |
| `clientGroup` | `clientGroup` | `clientGroup` | 自定义分组 |
| `tag` | `tag` | `tag` | 标签 |
| `developGroup` | `developGroup` | `developGroup` | 开发分组 |
| `fatherFunctionId` | `fatherFunctionId` | `fatherFunctionId` | 父功能ID |
| `fatherFunction` | `fatherFunctionName` | `fatherFunctionName` | 父功能名称 |
| `attributes` | `attributes` | `attributes` | 扩展属性（JSONB） |
| `remark` | `remark` | `remark` | 备注 |
| `requirementDetail` | `requirementDetail` | `requirementDetail` | 需求详情（Markdown） |

**注意：** 数据库字段名和 TypeScript Entity 字段名完全一致，都使用小驼峰命名（camelCase）。

## 6. 注意事项

1. **数据库连接**：确保 PostgreSQL 服务正在运行
2. **权限配置**：确保数据库用户有足够的权限
3. **数据备份**：导入前建议备份现有数据
4. **ID 冲突**：如果导入的数据包含已存在的 `id`，会更新该记录
5. **软删除**：系统支持软删除（`deleted_at` 字段），删除的记录不会出现在查询结果中

## 7. 故障排查

### 问题：数据库连接失败

**检查项：**
1. PostgreSQL 服务是否运行：`pg_isready`
2. 数据库配置是否正确（`.env` 文件）
3. 用户权限是否足够
4. 防火墙是否允许连接

**日志：**
- 连接成功：`✅ 数据库连接成功，使用数据库存储`
- 连接失败：`⚠️ 数据库连接失败，使用 JSON 文件存储`

### 问题：导入失败

**检查项：**
1. JSON 文件格式是否正确
2. 数据字段是否完整
3. 数据库表结构是否正确
4. 查看后端日志中的错误信息

## 8. 后续优化

- [ ] 添加数据验证和清洗
- [ ] 支持增量导入（只导入变更的数据）
- [ ] 添加导入进度显示
- [ ] 支持 Excel 文件导入
- [ ] 添加数据导出功能

