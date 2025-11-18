# PostgreSQL 数据库迁移需求文档

## 1. 项目背景

### 1.1 当前架构
- **数据存储方式**: JSON 文件存储（`backend/data/functions.json`）
- **后端框架**: NestJS
- **前端框架**: Vue 3 + TypeScript
- **数据格式**: 内存 + localStorage 缓存

### 1.2 迁移目标
将功能表（Function）从 JSON 文件存储迁移到 PostgreSQL 数据库，提升数据管理能力、查询性能和扩展性。

---

## 2. 当前数据结构分析

### 2.1 FunctionItem 接口定义
```typescript
export interface FunctionItem {
  id?: number;                    // 功能ID（可选）
  function: string;               // 功能名称（必填）
  competitor: string;             // 单个竞争方（必填）
  competitorMore?: string;        // 多个竞争方（逗号分隔）
  targetYear: number;             // 目标年份（必填）
  phase?: string;                  // 阶段（可选）
  personMonths?: number | null;    // 人月数（可选）
  outsourceCost?: number | null;   // 外包费用，单位：元（可选）
  clientGroup: string;            // 自定义分组（必填）
  tag: string;                    // 标签（必填）
  developGroup: string;           // 开发分组（必填）
  fatherFunctionId?: number;       // 父功能ID（可选）
  fatherFunction?: string;         // 父功能名称（可选）
}
```

### 2.2 当前数据操作
- ✅ 增删改查（CRUD）
- ✅ 分页查询
- ✅ 多条件筛选（分组、年份、标签等）
- ✅ 排序
- ✅ Excel 导入导出
- ✅ 数据备份（时间戳文件）

### 2.3 当前痛点
1. **性能问题**: 大量数据时，全量读取 JSON 文件性能较差
2. **并发问题**: 多用户同时操作可能导致数据覆盖
3. **扩展性**: 难以添加复杂查询、关联查询
4. **数据完整性**: 缺少数据库级别的约束和验证
5. **扩展字段**: 需要添加 `attributes`（JSONB）和 `remark`（备注）等字段

---

## 3. 数据库设计方案

### 3.1 数据库信息
- **数据库名**: `phoenix-function-develop`
- **账号名**: `phoenix-function-develop`
- **数据库类型**: PostgreSQL 12+

### 3.2 表结构设计

#### 3.2.1 functions 表（使用小驼峰命名）
```sql
CREATE TABLE functions (
  id SERIAL PRIMARY KEY,                    -- 主键，自增
  "functionName" VARCHAR(500) NOT NULL,     -- 功能名称（避免使用 function 关键字）
  competitor VARCHAR(200) NOT NULL,         -- 单个竞争方
  "competitorMore" TEXT,                     -- 多个竞争方（逗号分隔）
  "targetYear" INTEGER NOT NULL,            -- 目标年份
  phase VARCHAR(100),                       -- 阶段
  "personMonths" NUMERIC(10, 2),           -- 人月数（支持小数）
  "outsourceCost" NUMERIC(15, 2),          -- 外包费用（单位：元，支持大金额）
  "clientGroup" VARCHAR(200) NOT NULL,      -- 自定义分组
  tag VARCHAR(200) NOT NULL,                -- 标签
  "developGroup" VARCHAR(200) NOT NULL,     -- 开发分组
  "fatherFunctionId" INTEGER,               -- 父功能ID（无外键约束，允许非严格数据）
  "fatherFunctionName" VARCHAR(500),        -- 父功能名称（冗余字段，便于查询）
  attributes JSONB,                         -- 扩展属性（JSON格式，灵活存储）
  remark TEXT,                              -- 备注
  "requirementDetail" TEXT,                 -- 需求详情（Markdown格式）
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,  -- 创建时间
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,  -- 更新时间
  "deletedAt" TIMESTAMP                     -- 软删除时间（可选）
  
  -- 注意：不创建外键约束，允许非严格数据
  -- 如果需要外键约束，可以取消下面的注释：
  -- CONSTRAINT fk_father_function FOREIGN KEY ("fatherFunctionId") 
  --   REFERENCES functions(id) ON DELETE SET NULL
);

-- 创建索引（使用小驼峰字段名）
CREATE INDEX idx_functions_competitor ON functions(competitor);
CREATE INDEX idx_functions_targetYear ON functions("targetYear");
CREATE INDEX idx_functions_clientGroup ON functions("clientGroup");
CREATE INDEX idx_functions_tag ON functions(tag);
CREATE INDEX idx_functions_developGroup ON functions("developGroup");
CREATE INDEX idx_functions_fatherFunctionId ON functions("fatherFunctionId");
CREATE INDEX idx_functions_createdAt ON functions("createdAt");
CREATE INDEX idx_functions_attributes ON functions USING GIN(attributes);  -- JSONB GIN索引

-- 更新时间自动更新触发器（使用小驼峰字段名）
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_functions_updated_at 
  BEFORE UPDATE ON functions 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();
```

#### 3.2.2 字段说明（使用小驼峰命名）

| 数据库字段名 | TypeScript 字段名 | 类型 | 说明 | 必填 |
|------------|------------------|------|------|------|
| id | id | SERIAL | 主键，自增 | ✅ |
| functionName | functionName | VARCHAR(500) | 功能名称 | ✅ |
| competitor | competitor | VARCHAR(200) | 单个竞争方 | ✅ |
| competitorMore | competitorMore | TEXT | 多个竞争方（逗号分隔） | ❌ |
| targetYear | targetYear | INTEGER | 目标年份 | ✅ |
| phase | phase | VARCHAR(100) | 阶段 | ❌ |
| personMonths | personMonths | NUMERIC(10, 2) | 人月数 | ❌ |
| outsourceCost | outsourceCost | NUMERIC(15, 2) | 外包费用（元） | ❌ |
| clientGroup | clientGroup | VARCHAR(200) | 自定义分组 | ✅ |
| tag | tag | VARCHAR(200) | 标签 | ✅ |
| developGroup | developGroup | VARCHAR(200) | 开发分组 | ✅ |
| fatherFunctionId | fatherFunctionId | INTEGER | 父功能ID | ❌ |
| fatherFunctionName | fatherFunctionName | VARCHAR(500) | 父功能名称 | ❌ |
| attributes | attributes | JSONB | 扩展属性 | ❌ |
| remark | remark | TEXT | 备注 | ❌ |
| requirementDetail | requirementDetail | TEXT | 需求详情（Markdown格式） | ❌ |
| createdAt | createdAt | TIMESTAMP | 创建时间 | ✅ |
| updatedAt | updatedAt | TIMESTAMP | 更新时间 | ✅ |
| deletedAt | deletedAt | TIMESTAMP | 软删除时间 | ❌ |

**注意：** 数据库字段名和 TypeScript 类字段名完全一致，都使用小驼峰命名（camelCase）。

#### 3.2.3 attributes 字段设计示例
```json
{
  "priority": "high",
  "status": "planning",
  "owner": "张三",
  "estimatedStartDate": "2025-01-01",
  "estimatedEndDate": "2025-06-30",
  "customFields": {
    "field1": "value1",
    "field2": "value2"
  }
}
```

### 3.3 数据库用户权限
```sql
-- 创建用户
CREATE USER "phoenix-function-develop" WITH PASSWORD 'your_secure_password';

-- 授予数据库权限
GRANT ALL PRIVILEGES ON DATABASE "phoenix-function-develop" TO "phoenix-function-develop";

-- 授予表权限
GRANT ALL PRIVILEGES ON TABLE functions TO "phoenix-function-develop";
GRANT USAGE, SELECT ON SEQUENCE functions_id_seq TO "phoenix-function-develop";
```

---

## 4. 技术实现方案

### 4.1 技术栈选择

#### 4.1.1 ORM 选择
**已确定使用 TypeORM**：
- ✅ NestJS 官方推荐，与 NestJS 集成良好
- ✅ 支持装饰器语法，代码简洁
- ✅ 支持 TypeScript，类型安全
- ✅ 支持迁移、事务等高级功能
- ✅ 与 NestJS 依赖注入完美集成

#### 4.1.2 依赖安装
```bash
# TypeORM
npm install @nestjs/typeorm typeorm pg
npm install -D @types/pg

# 或 Prisma
npm install @prisma/client
npm install -D prisma
```

### 4.2 后端改造

#### 4.2.1 模块结构
```
backend/src/
├── database/
│   ├── database.module.ts      # 数据库模块
│   └── entities/
│       └── function.entity.ts   # Function 实体
├── data/
│   ├── data.module.ts
│   ├── data.controller.ts
│   └── data.service.ts          # 改造为使用 TypeORM
└── ...
```

#### 4.2.2 Entity 定义示例（TypeORM，使用小驼峰命名）
```typescript
// backend/src/database/entities/function.entity.ts
import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('functions')
export class FunctionEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 500 })
  functionName: string;

  @Column({ length: 200 })
  @Index()
  competitor: string;

  @Column({ type: 'text', nullable: true })
  competitorMore?: string;

  @Column({ type: 'int' })
  @Index()
  targetYear: number;

  @Column({ length: 100, nullable: true })
  phase?: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  personMonths?: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  outsourceCost?: number;

  @Column({ length: 200 })
  @Index()
  clientGroup: string;

  @Column({ length: 200 })
  @Index()
  tag: string;

  @Column({ length: 200 })
  @Index()
  developGroup: string;

  @Column({ nullable: true })
  @Index()
  fatherFunctionId?: number;

  @ManyToOne(() => FunctionEntity, { nullable: true })
  @JoinColumn({ name: 'fatherFunctionId' })
  fatherFunction?: FunctionEntity;

  @Column({ length: 500, nullable: true })
  fatherFunctionName?: string;

  @Column({ type: 'jsonb', nullable: true })
  attributes?: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  remark?: string;

  @Column({ type: 'text', nullable: true })
  requirementDetail?: string;

  @CreateDateColumn()
  @Index()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt?: Date;
}
```

**注意：** Entity 字段名和数据库字段名完全一致，都使用小驼峰命名（camelCase），无需 `name` 映射。

#### 4.2.3 DataService 改造示例
```typescript
// backend/src/data/data.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like } from 'typeorm';
import { FunctionEntity } from '../database/entities/function.entity';

@Injectable()
export class DataService {
  constructor(
    @InjectRepository(FunctionEntity)
    private readonly functionRepository: Repository<FunctionEntity>,
  ) {}

  async getJsonData(): Promise<FunctionEntity[]> {
    return await this.functionRepository.find({
      where: { deletedAt: null },
      order: { id: 'ASC' },
    });
  }

  async getListData(params: any): Promise<any> {
    const where: FindOptionsWhere<FunctionEntity> = { deletedAt: null };
    
    // 构建查询条件
    if (params.clientGroup) {
      where.clientGroup = params.clientGroup;
    }
    if (params.competitor) {
      where.competitor = params.competitor;
    }
    if (params.targetYear) {
      where.targetYear = parseInt(params.targetYear);
    }
    if (params.tag) {
      where.tag = params.tag;
    }
    if (params.developGroup) {
      where.developGroup = params.developGroup;
    }
    if (params.keyword) {
      where.functionName = Like(`%${params.keyword}%`);
    }

    // 分页
    const page = parseInt(params.page) || 1;
    const pageSize = parseInt(params.pageSize) || 20;
    const skip = (page - 1) * pageSize;

    const [list, total] = await this.functionRepository.findAndCount({
      where,
      skip,
      take: pageSize,
      order: params.sortBy ? { [params.sortBy]: params.sortOrder || 'ASC' } : { id: 'ASC' },
    });

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  async saveData(data: any[]): Promise<any> {
    // 批量保存或更新
    const entities = data.map(item => this.functionRepository.create({
      ...item,
      functionName: item.function,
      deletedAt: null,
    }));
    
    await this.functionRepository.save(entities);
    return { count: entities.length };
  }

  async createFunction(item: any): Promise<FunctionEntity> {
    const entity = this.functionRepository.create({
      ...item,
      functionName: item.function,
    });
    return await this.functionRepository.save(entity);
  }

  async updateFunction(id: number, item: Partial<any>): Promise<FunctionEntity> {
    await this.functionRepository.update(id, {
      ...item,
      functionName: item.function,
    });
    return await this.functionRepository.findOne({ where: { id } });
  }

  async deleteFunction(id: number): Promise<void> {
    // 软删除
    await this.functionRepository.update(id, { deletedAt: new Date() });
  }
}
```

### 4.3 配置管理

#### 4.3.1 数据库配置
```typescript
// backend/src/database/database.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FunctionEntity } from './entities/function.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      username: process.env.DB_USERNAME || 'phoenix-function-develop',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'phoenix-function-develop',
      entities: [FunctionEntity],
      synchronize: process.env.NODE_ENV !== 'production', // 生产环境关闭
      logging: process.env.NODE_ENV === 'development',
    }),
    TypeOrmModule.forFeature([FunctionEntity]),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
```

#### 4.3.2 环境变量配置
```env
# .env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=phoenix-function-develop
DB_PASSWORD=your_secure_password
DB_NAME=phoenix-function-develop
```

---

## 5. 迁移方案

### 5.1 数据迁移步骤

#### Phase 1: 数据库准备
1. 安装 PostgreSQL（如未安装）
2. 创建数据库和用户
3. 执行建表 SQL
4. 配置连接信息

#### Phase 2: 代码改造
1. 安装依赖（TypeORM、pg）
2. 创建 Entity 实体
3. 配置 DatabaseModule
4. 改造 DataService
5. 更新 DataModule

#### Phase 3: 数据迁移
1. 编写迁移脚本，从 JSON 导入到数据库
2. 数据验证（数量、完整性）
3. 备份原 JSON 文件

#### Phase 4: 测试验证
1. 功能测试（CRUD）
2. 性能测试
3. 数据一致性验证

#### Phase 5: 上线部署
1. 生产环境数据库配置
2. 数据迁移
3. 服务切换
4. 监控和回滚准备

### 5.2 数据迁移方式

#### 方式一：通过 API 接口导入（推荐）
使用后端提供的 `/api/data/import` 接口，支持从 JSON 文件导入数据到数据库：

**请求示例：**
```bash
# 导入默认的 functions.json
POST /api/data/import
Content-Type: application/json

{
  "filename": null  // 不指定文件名则使用默认的 functions.json
}

# 导入指定的备份文件
POST /api/data/import
Content-Type: application/json

{
  "filename": "functions_20250113110323.json"
}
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

**特点：**
- ✅ 以 `id` 为基准进行 upsert（存在则更新，不存在则插入）
- ✅ 支持批量导入，自动分批处理
- ✅ 详细的导入结果统计
- ✅ 错误处理和日志记录

#### 方式二：使用迁移脚本（可选）
如果需要自定义迁移逻辑，可以使用 TypeORM 迁移脚本：

```typescript
// scripts/migrate-json-to-db.ts
import { DataSource } from 'typeorm';
import { FunctionEntity } from '../src/database/entities/function.entity';
import * as fs from 'fs';
import * as path from 'path';

async function migrate() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    entities: [FunctionEntity],
  });

  await dataSource.initialize();

  // 读取 JSON 文件
  const jsonPath = path.join(__dirname, '../backend/data/functions.json');
  const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

  // 转换为 Entity 并批量保存
  const repository = dataSource.getRepository(FunctionEntity);
  const entities = jsonData.map((item: any) => {
    const entity = repository.create({
      id: item.id,
      functionName: item.function,
      competitor: item.competitor,
      competitorMore: item.competitorMore,
      targetYear: item.targetYear,
      phase: item.phase,
      personMonths: item.personMonths,
      outsourceCost: item.outsourceCost,
      clientGroup: item.clientGroup,
      tag: item.tag,
      developGroup: item.developGroup,
      fatherFunctionId: item.fatherFunctionId,
      fatherFunctionName: item.fatherFunction,
      attributes: item.attributes || {},
      remark: item.remark || '',
      requirementDetail: item.requirementDetail || '',
    });
    return entity;
  });

  await repository.save(entities);
  console.log(`成功迁移 ${entities.length} 条数据`);
  await dataSource.destroy();
}

migrate().catch(console.error);
```

---

## 6. 前端改造

### 6.1 API 接口保持不变
前端 API 接口无需修改，后端保持相同的响应格式。

### 6.2 新增字段支持
- `attributes`: 扩展属性（JSON 格式）
- `remark`: 备注字段
- `createdAt`: 创建时间（可选显示）
- `updatedAt`: 更新时间（可选显示）

### 6.3 TypeScript 接口更新
```typescript
export interface FunctionItem {
  id?: number;
  function: string;
  competitor: string;
  competitorMore?: string;
  targetYear: number;
  phase?: string;
  personMonths?: number | null;
  outsourceCost?: number | null;
  clientGroup: string;
  tag: string;
  developGroup: string;
  fatherFunctionId?: number;
  fatherFunction?: string;
  attributes?: Record<string, any>;  // 新增
  remark?: string;                    // 新增
  createdAt?: string;                 // 新增（可选）
  updatedAt?: string;                 // 新增（可选）
}
```

---

## 7. 风险评估

### 7.1 技术风险

| 风险项 | 风险等级 | 影响 | 应对措施 |
|--------|----------|------|----------|
| 数据库连接失败 | 中 | 服务不可用 | 连接池配置、重试机制 |
| 数据迁移失败 | 高 | 数据丢失 | 完整备份、回滚方案 |
| 性能问题 | 低 | 响应慢 | 索引优化、查询优化 |
| 并发冲突 | 中 | 数据不一致 | 事务控制、乐观锁 |

### 7.2 业务风险

| 风险项 | 风险等级 | 影响 | 应对措施 |
|--------|----------|------|----------|
| 服务中断 | 中 | 用户无法使用 | 灰度发布、快速回滚 |
| 数据不一致 | 高 | 数据错误 | 数据校验、同步机制 |
| 学习成本 | 低 | 开发效率 | 文档完善、培训 |

### 7.3 运维风险

| 风险项 | 风险等级 | 影响 | 应对措施 |
|--------|----------|------|----------|
| 数据库备份 | 高 | 数据丢失 | 定期备份、异地备份 |
| 数据库维护 | 中 | 服务中断 | 维护窗口、主从复制 |
| 监控告警 | 中 | 问题发现延迟 | 监控系统、告警机制 |

---

## 8. 可行性分析

### 8.1 技术可行性 ✅
- ✅ NestJS 与 TypeORM 集成成熟
- ✅ PostgreSQL 稳定可靠
- ✅ 迁移方案清晰
- ✅ 代码改造量可控

### 8.2 业务可行性 ✅
- ✅ 数据量适中（预计 < 10万条）
- ✅ 查询需求明确
- ✅ 扩展需求明确（attributes、remark）

### 8.3 时间可行性 ✅
- ✅ 开发时间：3-5 个工作日
- ✅ 测试时间：1-2 个工作日
- ✅ 迁移时间：0.5 个工作日
- ✅ **总计：5-8 个工作日**

### 8.4 成本可行性 ✅
- ✅ PostgreSQL 开源免费
- ✅ 开发成本可控
- ✅ 运维成本适中

---

## 9. 实施计划

### 9.1 时间安排

| 阶段 | 任务 | 时间 | 负责人 |
|------|------|------|--------|
| Phase 1 | 数据库准备 | 0.5天 | 后端 |
| Phase 2 | 代码改造 | 2-3天 | 后端 |
| Phase 3 | 数据迁移脚本 | 0.5天 | 后端 |
| Phase 4 | 测试验证 | 1-2天 | 全栈 |
| Phase 5 | 上线部署 | 0.5天 | 运维+后端 |

### 9.2 里程碑

- [ ] **M1**: 数据库创建完成
- [ ] **M2**: 后端代码改造完成
- [ ] **M3**: 数据迁移完成
- [ ] **M4**: 测试通过
- [ ] **M5**: 生产环境上线

---

## 10. 后续优化建议

### 10.1 短期优化（1-2个月）
1. **查询优化**: 添加更多索引，优化慢查询
2. **缓存机制**: Redis 缓存热点数据
3. **分页优化**: 游标分页替代 offset 分页

### 10.2 中期优化（3-6个月）
1. **读写分离**: 主从复制，读写分离
2. **数据归档**: 历史数据归档策略
3. **监控告警**: 完善的监控和告警系统

### 10.3 长期优化（6个月+）
1. **微服务拆分**: 如需要，可拆分为独立服务
2. **数据仓库**: 数据分析、报表功能
3. **全文搜索**: Elasticsearch 集成（如需要）

---

## 11. 总结

### 11.1 优势
- ✅ **性能提升**: 数据库查询比 JSON 文件快得多
- ✅ **数据安全**: 事务、约束、备份机制
- ✅ **扩展性强**: 易于添加新字段和功能
- ✅ **并发支持**: 支持多用户同时操作
- ✅ **查询灵活**: 支持复杂查询和关联查询

### 11.2 劣势
- ❌ **复杂度增加**: 需要维护数据库
- ❌ **部署成本**: 需要 PostgreSQL 环境
- ❌ **学习成本**: 团队需要了解数据库操作

### 11.3 建议
**强烈建议进行数据库迁移**，理由：
1. 当前 JSON 文件存储已遇到性能和扩展性瓶颈
2. 数据库迁移方案成熟，风险可控
3. 长期收益大于短期成本
4. 为未来功能扩展打下基础

---

## 12. 附录

### 12.1 参考文档
- [NestJS TypeORM 文档](https://docs.nestjs.com/techniques/database)
- [PostgreSQL 官方文档](https://www.postgresql.org/docs/)
- [TypeORM 官方文档](https://typeorm.io/)

### 12.2 SQL 脚本
完整的建表 SQL 脚本见第 3.2.1 节。

### 12.3 联系方式
如有问题，请联系开发团队。

---

**文档版本**: v1.1  
**创建日期**: 2025-01-XX  
**最后更新**: 2025-01-XX  
**状态**: ✅ 已实施 - 使用 TypeORM，支持 JSON 导入功能

