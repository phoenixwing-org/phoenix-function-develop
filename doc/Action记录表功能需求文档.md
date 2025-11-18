# Action 记录表功能需求文档

## 1. 概述

实现一个通用的 action 记录表功能，用于记录系统中各种操作的修改历史，包括编辑、批量归档等操作。拖动操作通过修改功能字段并记录为 edit action 来实现。该功能将支持未来扩展到更多配置场景。

## 2. 数据库表设计

### 2.1 phoenix_actions 表

用于记录所有的操作历史。

#### 表结构

```sql
CREATE TABLE phoenix_actions (
    id SERIAL PRIMARY KEY,
    module VARCHAR(100) NOT NULL COMMENT '模块名称（如：function, config等）',
    targetId INTEGER NOT NULL COMMENT '目标记录ID（如：功能ID）',
    actionType VARCHAR(50) NOT NULL COMMENT '操作类型（如：edit, archive, create, delete等）',
    changes JSONB NOT NULL COMMENT '变更记录，JSON格式：[旧值, 新值]',
    author VARCHAR(100) COMMENT '操作作者',
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
    description TEXT COMMENT '操作描述'
);

-- 索引
CREATE INDEX idx_phoenix_actions_module ON phoenix_actions(module);
CREATE INDEX idx_phoenix_actions_targetId ON phoenix_actions(targetId);
CREATE INDEX idx_phoenix_actions_createdAt ON phoenix_actions(createdAt);
CREATE INDEX idx_phoenix_actions_module_target ON phoenix_actions(module, targetId);
```

#### changes JSONB 字段结构示例

**最简化的结构（使用数组 `[oldValue, newValue]`）：**

```json
{
  "function": ["旧功能名称", "新功能名称"],
  "targetYear": [2023, 2024],
  "personMonths": [5.0, 6.0],
  "outsourceCost": [100000, 120000]
}
```

**优势：**
- 最简洁的结构，节省存储空间
- 只记录实际变更的字段
- 数组格式 `[旧值, 新值]` 更紧凑
- 不需要额外的键名（old/new），直接通过数组索引访问

**示例场景：**

1. **只修改一个字段**：
```json
{
  "personMonths": [5.0, 6.0]
}
```

2. **创建操作（只有新值，旧值为 null）**：
```json
{
  "function": [null, "新功能名称"],
  "targetYear": [null, 2024],
  "personMonths": [null, 6.0]
}
```

3. **删除操作（只有旧值，新值为 null）**：
```json
{
  "function": ["旧功能名称", null],
  "targetYear": [2024, null],
  "personMonths": [6.0, null]
}
```

4. **拖动操作（通过修改字段实现）**：
拖动操作不单独记录，而是通过修改相关字段（如 targetYear、competitor 等）来记录：
```json
{
  "targetYear": [2023, 2024],
  "competitor": ["AutoCAD", "Revit"]
}
```

5. **数组类型字段变更**：
```json
{
  "years": [[2024], [2025, 2026]]
}
```
或
```json
{
  "targetYears": [[2023, 2024], [2024, 2025, 2026]]
}
```

6. **复杂对象数组变更**：
```json
{
  "tags": [
    [{"id": 1, "name": "标签1"}],
    [{"id": 1, "name": "标签1"}, {"id": 2, "name": "标签2"}]
  ]
}
```

**数据访问方式：**
- `changes.fieldName[0]` = 旧值
- `changes.fieldName[1]` = 新值
- `changes.fieldName[0] === null` = 创建操作
- `changes.fieldName[1] === null` = 删除操作

**结构对比分析：**

| 方案 | 示例 | 字节数（估算） | 评价 |
|------|------|---------------|------|
| **方案1：完整对象** | `{"old": {...}, "new": {...}, "changedFields": [...]}` | ~200+ | ❌ 冗余，存储所有字段 |
| **方案2：old/new对象** | `{"old": "旧值", "new": "新值"}` | ~40 | ⚠️ 需要键名，略冗余 |
| **方案3：数组 `[old, new]`** | `["旧值", "新值"]` | ~30 | ✅ **最优：最简洁** |

**为什么数组结构是最优的：**

1. **存储空间最小**：
   - 数组格式：`["旧值", "新值"]` ≈ 30 字节
   - 对象格式：`{"old": "旧值", "new": "新值"}` ≈ 40 字节
   - 节省约 25% 的存储空间

2. **只记录变更字段**：
   - 如果只修改一个字段：`{"personMonths": [5.0, 6.0]}` ≈ 30 字节
   - 如果记录所有字段：会包含大量未变更的数据，浪费空间

3. **访问效率高**：
   - 数组索引访问：`changes.field[0]` / `changes.field[1]`
   - 比对象属性访问更直接

4. **JSON 序列化效率**：
   - 数组格式 JSON 更紧凑
   - PostgreSQL JSONB 索引和查询性能更好

5. **代码简洁**：
   - TypeScript 类型：`Record<string, [any \| null, any \| null]>`
   - 访问代码：`const [oldVal, newVal] = changes.fieldName`

**结论：当前数组结构 `[oldValue, newValue]` 已经是最节约且实用的结构。**

### 2.2 phoenix_config 表

用于存储系统配置信息。

#### 表结构

```sql
CREATE TABLE phoenix_config (
    id SERIAL PRIMARY KEY,
    configKey VARCHAR(100) NOT NULL UNIQUE COMMENT '配置键',
    configValue JSONB NOT NULL COMMENT '配置值（JSON格式）',
    description TEXT COMMENT '配置描述',
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间',
    updatedBy VARCHAR(100) COMMENT '最后更新人'
);

-- 索引
CREATE INDEX idx_phoenix_config_key ON phoenix_config(configKey);
```

### 2.3 phoenix_functions 表

将现有的 `functions` 表重命名为 `phoenix_functions`。

**注意**：用户将手动执行表重命名操作，不需要编写迁移脚本。

#### 新增字段

- **adoptedEvaluationId**: INTEGER NOT NULL DEFAULT 0，采纳的评估记录ID。当某个评估记录被采纳时，会将其ID记录在此字段中。值为 0 表示未采纳任何评估记录。一个功能只能有一个采纳的评估记录。

### 2.4 phoenix_evaluations 表

用于记录功能的人月和费用评估记录。一个功能可以有多个评估记录（多人评估）。

#### 表结构

```sql
CREATE TABLE phoenix_evaluations (
    id SERIAL PRIMARY KEY,
    "functionId" INTEGER NOT NULL COMMENT '功能ID（关联 phoenix_functions.id）',
    evaluator VARCHAR(100) NOT NULL COMMENT '评估人',
    "evaluatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '评估时间',
    "personMonths" NUMERIC(10, 2) NOT NULL DEFAULT 0 COMMENT '评估的人月数（0表示没有）',
    "outsourceCost" NUMERIC(15, 2) NOT NULL DEFAULT 0 COMMENT '评估的外包费用，单位：元（0表示没有）',
    reason TEXT COMMENT '评估理由',
    status VARCHAR(20) DEFAULT 'draft' COMMENT '评估状态：draft-草稿，archived-归档',
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '更新时间'
);

-- 索引
CREATE INDEX idx_phoenix_evaluations_functionId ON phoenix_evaluations("functionId");
CREATE INDEX idx_phoenix_evaluations_evaluator ON phoenix_evaluations(evaluator);
CREATE INDEX idx_phoenix_evaluations_evaluatedAt ON phoenix_evaluations("evaluatedAt");
CREATE INDEX idx_phoenix_evaluations_status ON phoenix_evaluations(status);

-- 外键约束（可选）
-- ALTER TABLE phoenix_evaluations ADD CONSTRAINT fk_evaluations_function 
--   FOREIGN KEY ("functionId") REFERENCES phoenix_functions(id) ON DELETE CASCADE;
```

#### 字段说明

- **functionId**: 关联的功能ID，一个功能可以有多个评估记录
- **evaluator**: 评估人姓名或用户名（从登录信息自动获取，不可编辑）
- **evaluatedAt**: 评估时间（默认当前时间，可修改）
- **personMonths**: 评估的人月数（NOT NULL，默认值为0，0表示没有）
- **outsourceCost**: 评估的外包费用，单位：元（NOT NULL，默认值为0，0表示没有）
- **reason**: 评估理由，说明为什么给出这样的人月和费用评估
- **status**: 评估状态
  - `draft`: 草稿状态，可以编辑和删除
  - `archived`: 归档状态，不可编辑和删除（采纳后自动归档）

#### 采纳状态管理

**重要变更**：采纳状态不再存储在评估表中，而是通过 `phoenix_functions` 表的 `adoptedEvaluationId` 字段来管理。

- `adoptedEvaluationId` 字段为 `NOT NULL DEFAULT 0`，值为 0 表示未采纳任何评估记录
- 当某个评估记录被采纳时，会将其ID（>=1）写入 `phoenix_functions.adoptedEvaluationId`
- 一个功能只能有一个采纳的评估记录（采纳新记录时，会自动清除之前的采纳状态）
- 采纳时必须同时归档（`status` 自动设置为 `archived`）
- 已归档的评估记录可以再次采纳（如果之前未被采纳）

## 3. 功能需求

### 3.1 Action 记录场景

#### 3.1.1 编辑操作
- **触发时机**：在功能详情页面编辑并保存功能时
- **记录内容**：
  - module: "function"
  - targetId: 功能ID
  - actionType: "edit"
  - changes: 只记录实际修改的字段，格式：`{ "字段名": [旧值, 新值] }`
    - 示例：`{ "personMonths": [5.0, 6.0], "function": ["旧名称", "新名称"] }`
  - author: 当前登录用户
  - description: "编辑功能：{功能名称}"

#### 3.1.2 拖动操作
- **触发时机**：在全景图或功能列表中拖动功能到新位置时
- **记录方式**：拖动操作**不单独记录 action**，而是通过修改功能的相关字段（如 `targetYear`、`competitor`、`clientGroup` 等），然后使用 `edit` action 记录这些字段的变更
- **记录内容**：
  - module: "function"
  - targetId: 功能ID
  - actionType: "edit"（使用 edit 类型，不是 drag）
  - changes: 记录拖动导致的实际字段变更
    - 示例1（拖动改变年份）：`{ "targetYear": [2023, 2024] }`
    - 示例2（拖动改变对标软件）：`{ "competitor": ["AutoCAD", "Revit"] }`
    - 示例3（拖动改变自定义分组）：`{ "clientGroup": ["分组A", "分组B"] }`
    - 示例4（同时改变多个字段）：`{ "targetYear": [2023, 2024], "competitor": ["AutoCAD", "Revit"] }`
  - author: 当前登录用户
  - description: "拖动功能：{功能名称}（从 {旧位置} 拖动到 {新位置}）"
    - 示例：`"拖动功能：功能A（从 2023-AutoCAD 拖动到 2024-Revit）"`

#### 3.1.3 批量归档操作
- **触发时机**：执行批量归档操作时
- **记录内容**：
  - module: "function"
  - targetId: 功能ID（可能多条记录）
  - actionType: "archive"
  - changes: 记录归档前的状态和归档后的状态
  - author: 当前登录用户
  - description: "批量归档：{归档的功能数量}个功能"

#### 3.1.4 创建操作
- **触发时机**：创建新功能时
- **记录内容**：
  - module: "function"
  - targetId: 新创建的功能ID
  - actionType: "create"
  - changes: 记录新创建的功能的所有字段值
  - author: 当前登录用户
  - description: "创建功能：{功能名称}"

#### 3.1.5 删除操作
- **触发时机**：删除功能时
- **记录内容**：
  - module: "function"
  - targetId: 功能ID
  - actionType: "delete"
  - changes: 记录删除前的完整数据
  - author: 当前登录用户
  - description: "删除功能：{功能名称}"

### 3.2 功能详情页面显示

在功能详情页面（FunctionDetailView）中添加一个"操作记录"或"修改历史"标签页/区域，显示：

1. **操作记录列表**
   - 显示该功能的所有 action 记录
   - 按时间倒序排列（最新的在前）
   - 显示字段：
     - 操作类型（带图标或颜色标识）
     - 操作时间
     - 操作作者
     - 操作描述
     - 变更详情（可展开查看）

2. **变更详情展示**
   - 以对比形式展示原值和新值
   - 高亮显示变更的字段
   - 支持展开/收起

3. **筛选和搜索**
   - 按操作类型筛选
   - 按时间范围筛选
   - 按作者筛选

### 3.3 评估功能

#### 3.3.1 添加评估记录

在功能详情页面添加"进行评估"按钮，点击后弹出评估表单：

1. **评估表单字段**
   - 评估人（自动填充当前登录用户，**不可编辑**，从登录信息获取）
   - 评估时间（默认当前时间，可修改）
   - 人月数（数字输入，默认值：6，0表示没有）
   - 外包费用（数字输入，单位：万元，默认值：0，0表示没有）
   - 评估理由（文本域，必填）

2. **表单验证**
   - 评估理由必填
   - 人月和费用至少填写一个（可以为0）
   - 数字格式验证

3. **提交评估**
   - 点击"确定"按钮保存评估记录
   - 保存成功后刷新评估记录列表
   - 显示成功提示
   - 新创建的评估记录默认为 `draft` 状态

#### 3.3.2 评估记录显示

在功能详情页面添加"评估记录"标签页/区域，显示：

1. **评估记录列表**
   - 显示该功能的所有评估记录
   - 按评估时间倒序排列（最新的在前）
   - 显示字段（列顺序）：
     - 序号
     - 评估人
     - **状态**（已采纳、已归档、草稿）
     - **评估时间**
     - 人月数
     - 外包费用（万元）
     - 评估理由
     - 操作按钮（采纳、编辑、归档、删除）

2. **状态显示逻辑**
   - **已采纳**：当 `phoenix_functions.adoptedEvaluationId === evaluation.id` 时显示"已采纳"标签
   - **已归档**：当 `evaluation.status === 'archived'` 时显示"已归档"标签
   - **草稿**：当既未采纳也未归档时显示"草稿"标签
   - 可以同时显示多个状态标签（如：已采纳 + 已归档）

3. **操作按钮逻辑**
   - **采纳按钮**：当 `function.adoptedEvaluationId !== evaluation.id` 时显示（包括 `adoptedEvaluationId === 0` 的情况）
   - **编辑按钮**：当 `evaluation.status !== 'archived'` 时显示
   - **归档按钮**：当 `evaluation.status !== 'archived'` 时显示
   - **删除按钮**：当 `evaluation.status !== 'archived'` 时显示
   - 已归档的记录显示提示："已归档，不可编辑或删除"或"已归档，可采纳"

#### 3.3.3 采纳评估记录

1. **采纳单条评估**
   - 点击"采纳"按钮可以采纳该评估记录
   - 采纳时会：
     - 更新 `phoenix_functions.personMonths` 和 `phoenix_functions.outsourceCost` 为评估记录的值
     - 设置 `phoenix_functions.adoptedEvaluationId = evaluation.id`
     - 自动将评估记录的 `status` 设置为 `archived`（采纳必须同时归档）
     - 记录采纳 Action
   - 需要确认对话框，显示评估详情
   - 采纳后，该评估记录显示"已采纳"和"已归档"状态

2. **采纳平均值**
   - 点击"采纳平均值"按钮，显示对话框
   - 对话框显示：
     - 人月平均值（基于有效评估记录计算）
     - 费用平均值（基于有效评估记录计算）
     - 每个平均值显示基于多少条评估记录
   - 点击"确定创建评估记录"后：
     - 创建一条新的草稿评估记录，包含平均值
     - 评估理由自动填写："平均值评估（人月：X条，费用：Y条）"
   - 创建后可以继续走正常的采纳流程

3. **采纳逻辑**
   - 一个功能只能有一个采纳的评估记录
   - 采纳新记录时，会自动清除之前的采纳状态（通过更新 `adoptedEvaluationId`）
   - 采纳时必须同时归档
   - 已归档但未采纳的记录可以采纳

#### 3.3.4 评估记录管理

1. **编辑评估**
   - 点击"编辑"按钮可以修改评估记录
   - 只能编辑未归档的记录（`status !== 'archived'`）
   - 已归档的记录不可编辑
   - 评估人字段不可编辑（始终从登录信息获取）

2. **删除评估**
   - 点击"删除"按钮可以删除评估记录
   - 需要确认删除操作
   - 只能删除未归档的记录（`status !== 'archived'`）
   - 已归档的记录不可删除

3. **归档评估**
   - 点击"归档"按钮可以手动归档评估记录
   - 归档后评估记录不可编辑和删除
   - 归档的评估记录可以采纳
   - 需要确认对话框

4. **筛选和搜索**
   - 按评估人筛选
   - 按时间范围筛选
   - 按状态筛选（已采纳、已归档、草稿）
   - 搜索评估理由关键词

### 3.4 未来扩展

Action 记录表设计为通用结构，未来可以用于记录：
- 配置变更（phoenix_config 表的修改）
- 用户权限变更
- 系统设置变更
- 其他需要审计的操作

## 4. 技术实现

### 4.1 后端实现

#### 4.1.1 实体类

```typescript
// backend/src/database/entities/action.entity.ts
@Entity('phoenix_actions')
export class ActionEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  module: string;

  @Column({ type: 'int' })
  targetId: number;

  @Column({ type: 'varchar', length: 50 })
  actionType: string;

  @Column({ type: 'jsonb' })
  changes: Record<string, [any | null, any | null]>;

  @Column({ type: 'varchar', length: 100, nullable: true })
  author: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

#### 4.1.2 评估实体类

```typescript
// backend/src/database/entities/evaluation.entity.ts
@Entity('phoenix_evaluations')
export class EvaluationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  functionId: number;

  @Column({ type: 'varchar', length: 100 })
  evaluator: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  evaluatedAt: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  personMonths: number; // NOT NULL，默认值0（0表示没有）

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  outsourceCost: number; // NOT NULL，默认值0（0表示没有）

  @Column({ type: 'text', nullable: true })
  reason: string;

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: string; // 'draft' | 'archived'

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

**注意**：评估表中已移除 `adopted`、`adoptedAt`、`adoptedBy` 字段，采纳状态通过 `phoenix_functions.adoptedEvaluationId` 管理。

#### 4.1.3 Service 层

```typescript
// backend/src/action/action.service.ts
@Injectable()
export class ActionService {
  // 记录 action
  async logAction(params: {
    module: string;
    targetId: number;
    actionType: string;
    changes: Record<string, [any | null, any | null]>;
    author?: string;
    description?: string;
  }): Promise<ActionEntity> {
    // 实现记录逻辑
    // changes 格式示例：
    // {
    //   "function": ["旧值", "新值"],
    //   "personMonths": [5.0, 6.0]
    // }
    // 创建操作：{ "function": [null, "新值"] }
    // 删除操作：{ "function": ["旧值", null] }
  }

  // 获取某个目标的 action 记录
  async getActionsByTarget(module: string, targetId: number): Promise<ActionEntity[]> {
    // 实现查询逻辑
  }

  // 获取某个模块的所有 action 记录
  async getActionsByModule(module: string, filters?: any): Promise<ActionEntity[]> {
    // 实现查询逻辑
  }
}

// backend/src/evaluation/evaluation.service.ts
@Injectable()
export class EvaluationService {
  // 创建评估记录
  async createEvaluation(params: {
    functionId: number;
    evaluator: string;
    evaluatedAt?: Date;
    personMonths?: number;
    outsourceCost?: number;
    reason: string;
    status?: string;
  }): Promise<EvaluationEntity> {
    // 实现创建逻辑
    // personMonths 和 outsourceCost 默认为 0（如果未提供）
    // status 默认为 'draft'
  }

  // 获取某个功能的所有评估记录
  async getEvaluationsByFunction(functionId: number): Promise<EvaluationEntity[]> {
    // 实现查询逻辑，按 evaluatedAt 倒序
  }

  // 更新评估记录
  async updateEvaluation(id: number, params: Partial<EvaluationEntity>): Promise<EvaluationEntity> {
    // 实现更新逻辑
    // 已归档的记录不允许修改（除非是设置为 archived）
    // personMonths 和 outsourceCost 如果为 null/undefined，转换为 0
  }

  // 删除评估记录
  async deleteEvaluation(id: number): Promise<void> {
    // 实现删除逻辑
    // 已归档的记录不允许删除
  }

  // 获取评估统计信息
  async getEvaluationStats(functionId: number): Promise<{
    total: number;
    evaluators: string[];
    avgPersonMonths?: number;
    avgOutsourceCost?: number;
  }> {
    // 实现统计逻辑
  }
}
```

### 4.2 前端实现

#### 4.2.1 Action 记录组件

在 `FunctionDetailView.vue` 中添加操作记录显示区域：

```vue
<el-tabs>
  <el-tab-pane label="基本信息">...</el-tab-pane>
  <el-tab-pane label="操作记录">
    <ActionHistory :module="'function'" :target-id="function.id" />
  </el-tab-pane>
</el-tabs>
```

#### 4.2.2 ActionHistory 组件

创建 `frontend/src/components/ActionHistory.vue` 组件，用于显示操作历史记录。

#### 4.2.3 评估功能组件

在 `FunctionDetailView.vue` 中添加评估功能：

```vue
<el-tabs>
  <el-tab-pane label="基本信息">...</el-tab-pane>
  <el-tab-pane label="操作记录">
    <ActionHistory :module="'function'" :target-id="function.id" />
  </el-tab-pane>
  <el-tab-pane label="评估记录">
    <EvaluationHistory :function-id="function.id" />
  </el-tab-pane>
</el-tabs>

<!-- 在标题栏添加评估按钮 -->
<template #titleActions>
  <el-button type="primary" @click="showEvaluationDialog = true">
    <el-icon><Edit /></el-icon>
    评估
  </el-button>
</template>

<!-- 评估对话框 -->
<el-dialog v-model="showEvaluationDialog" title="添加评估记录" width="600px">
  <EvaluationForm :function-id="function.id" @success="handleEvaluationSuccess" />
</el-dialog>
```

#### 4.2.4 EvaluationHistory 组件

创建 `frontend/src/components/EvaluationHistory.vue` 组件，用于显示评估记录列表：

- 显示评估记录表格
- 显示评估统计信息
- 支持编辑和删除操作
- 支持筛选和搜索

#### 4.2.5 EvaluationForm 组件

创建 `frontend/src/components/EvaluationForm.vue` 组件，用于添加/编辑评估记录：

- 评估表单字段
- 表单验证
- 提交评估记录

## 5. API 接口设计

### 5.1 记录 Action

```
POST /api/actions
Body: {
  module: string;
  targetId: number;
  actionType: string;
  changes: Record<string, [any | null, any | null]>;
  author?: string;
  description?: string;
}

示例：
{
  "module": "function",
  "targetId": 123,
  "actionType": "edit",
  "changes": {
    "function": ["旧功能名称", "新功能名称"],
    "personMonths": [5.0, 6.0]
  },
  "author": "张三",
  "description": "编辑功能：新功能名称"
}

创建操作示例：
{
  "module": "function",
  "targetId": 124,
  "actionType": "create",
  "changes": {
    "function": [null, "新功能名称"],
    "targetYear": [null, 2024],
    "personMonths": [null, 6.0]
  },
  "author": "张三",
  "description": "创建功能：新功能名称"
}
```

### 5.2 查询 Action

```
GET /api/actions?module=function&targetId=123
GET /api/actions?module=function&actionType=edit&startDate=2024-01-01&endDate=2024-12-31
```

### 5.3 评估相关 API

#### 5.3.1 创建评估记录

```
POST /api/evaluations
Body: {
  functionId: number;
  evaluator: string;
  evaluatedAt?: string; // ISO 8601 格式，可选，默认当前时间
  personMonths?: number; // 可选，默认0（0表示没有）
  outsourceCost?: number; // 单位：元，可选，默认0（0表示没有）
  reason: string; // 必填
}

Response: {
  code: 200,
  data: EvaluationEntity,
  message: "创建成功"
}

注意：
- personMonths 和 outsourceCost 如果未提供或为 null，会设置为 0
- 新创建的评估记录 status 默认为 'draft'
```

#### 5.3.2 获取功能的评估记录

```
GET /api/evaluations?functionId=123

Response: {
  code: 200,
  data: EvaluationEntity[],
  message: "查询成功"
}
```

#### 5.3.3 获取评估统计信息

```
GET /api/evaluations/stats?functionId=123

Response: {
  code: 200,
  data: {
    total: number;
    evaluators: string[];
    avgPersonMonths?: number;
    avgOutsourceCost?: number;
  },
  message: "查询成功"
}
```

#### 5.3.4 更新评估记录

```
PUT /api/evaluations/:id
Body: {
  evaluator?: string;
  evaluatedAt?: string;
  personMonths?: number; // 如果为 null/undefined，会转换为 0
  outsourceCost?: number; // 如果为 null/undefined，会转换为 0
  reason?: string;
  status?: string; // 'draft' | 'archived'
}

Response: {
  code: 200,
  data: EvaluationEntity,
  message: "更新成功"
}

注意：
- 已归档的记录不允许修改（除非是设置为 archived）
- personMonths 和 outsourceCost 如果为 null/undefined，会转换为 0
```

#### 5.3.5 删除评估记录

```
DELETE /api/evaluations/:id

Response: {
  code: 200,
  data: null,
  message: "删除成功"
}
```

## 6. 实施步骤

1. **数据库表创建**
   - 创建 `phoenix_actions` 表
   - 创建 `phoenix_config` 表
   - 创建 `phoenix_evaluations` 表
   - 手动重命名 `functions` 表为 `phoenix_functions`

2. **后端开发**
   - 创建 ActionEntity 实体类
   - 创建 ActionService 服务
   - 创建 ActionController 控制器
   - 在 DataService 中集成 action 记录功能
   - 创建 EvaluationEntity 实体类
   - 创建 EvaluationService 服务
   - 创建 EvaluationController 控制器

3. **前端开发**
   - 创建 ActionHistory 组件
   - 在 FunctionDetailView 中集成操作记录显示
   - 在编辑、归档等操作后调用 API 记录 action
   - 拖动操作通过修改功能字段并记录为 edit action
   - 创建 EvaluationHistory 组件
   - 创建 EvaluationForm 组件
   - 在 FunctionDetailView 中添加评估按钮和评估记录标签页

4. **测试**
   - 测试各种操作场景的 action 记录
   - 测试操作记录的查询和显示
   - 测试变更详情的展示效果
   - 测试评估记录的创建、查询、更新、删除
   - 测试评估统计信息的显示
   - 测试多人评估的场景

## 7. 注意事项

1. **性能考虑**
   - changes JSONB 字段可能较大，需要考虑索引和查询性能
   - 对于频繁操作，可以考虑批量记录或异步记录

2. **数据安全**
   - 删除操作时，确保在删除前记录完整的 action
   - 考虑定期归档旧的 action 记录

3. **扩展性**
   - changes 字段使用 JSONB，可以灵活存储不同模块的不同数据结构
   - actionType 可以扩展支持更多操作类型

4. **用户体验**
   - 操作记录应该清晰易读
   - 变更对比应该直观明了
   - 支持筛选和搜索功能

5. **评估功能注意事项**
   - **字段约束**：
     - `personMonths` 和 `outsourceCost` 字段为 NOT NULL，默认值为 0（0表示没有）
     - 评估人（`evaluator`）从登录信息自动获取，不可编辑
     - 评估时间（`evaluatedAt`）默认当前时间，可修改
   - **采纳机制**：
     - 采纳状态通过 `phoenix_functions.adoptedEvaluationId` 字段管理，不在评估表中存储
     - 一个功能只能有一个采纳的评估记录
     - 采纳时必须同时归档（`status` 自动设置为 `archived`）
     - 采纳时会更新功能的 `personMonths` 和 `outsourceCost` 字段
   - **状态管理**：
     - `draft`：草稿状态，可以编辑、删除、归档、采纳
     - `archived`：归档状态，不可编辑和删除，但可以采纳
     - 已归档的记录如果被采纳，会同时显示"已采纳"和"已归档"状态
   - **采纳平均值流程**：
     - 点击"采纳平均值"按钮，显示对话框展示两个平均值
     - 确定后创建一条草稿评估记录（包含平均值）
     - 然后可以走正常的采纳流程
   - **评估记录管理**：
     - 评估记录应该保留历史，不建议直接修改，而是创建新的评估记录
     - 如果允许编辑评估记录，只能编辑未归档的记录
     - 评估理由应该详细说明评估依据，便于后续参考
     - 支持多人评估，可以对比不同评估人的评估结果
     - 评估统计信息可以帮助快速了解评估情况
   - **数据一致性**：
     - 采纳操作会记录 Action，包含 `adoptedEvaluationId` 的变更
     - 采纳时同时更新功能的 `personMonths`、`outsourceCost` 和 `adoptedEvaluationId`

## 8. 参考实现

可以参考以下项目的 action 记录实现：
- Git 的 commit 记录方式
- 审计日志（Audit Log）的标准实现
- 版本控制系统（如 SVN、Git）的变更记录方式

