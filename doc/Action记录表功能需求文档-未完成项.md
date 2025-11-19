# Action 记录表功能需求文档 - 未完成项检查清单

## 📋 检查日期
2025-01-XX

## ✅ 已完成功能

### 1. 数据库表设计
- ✅ `phoenix_actions` 表已创建
- ✅ `phoenix_evaluations` 表已创建
- ✅ `phoenix_functions` 表已创建（包含 `adoptedEvaluationId` 字段）

### 2. 后端实现
- ✅ ActionEntity 实体类已实现
- ✅ ActionService 服务已实现
- ✅ ActionController 控制器已实现
- ✅ EvaluationEntity 实体类已实现
- ✅ EvaluationService 服务已实现
- ✅ EvaluationController 控制器已实现
- ✅ 在 DataService 中集成 action 记录功能（编辑、创建、删除操作）

### 3. 前端实现 - 基础功能
- ✅ Action API 已实现（`frontend/src/api/action.ts`）
- ✅ Evaluation API 已实现（`frontend/src/api/evaluation.ts`）
- ✅ 在 FunctionDetailView 中显示操作记录（时间线形式）
- ✅ 在 FunctionDetailView 中显示评估记录（表格形式）
- ✅ 评估表单功能已实现（对话框形式）
- ✅ 评估操作已实现（创建、编辑、删除、归档、采纳）
- ✅ 采纳平均值功能已实现
- ✅ 变更详情展示已实现（可展开/收起）

### 4. Action 记录场景
- ✅ 编辑操作已记录
- ✅ 创建操作已记录
- ✅ 删除操作已记录
- ✅ 拖动操作已记录（通过修改字段，保存时记录为 edit action）
- ✅ 采纳评估操作已记录
- ✅ 归档评估操作已记录

---

## ❌ 未完成功能

### 1. 前端组件拆分（文档要求但未实现）

#### 1.1 ActionHistory 组件
**需求**：创建独立的 `frontend/src/components/ActionHistory.vue` 组件

**当前状态**：
- ❌ 未创建独立组件
- ✅ 功能已集成在 `FunctionDetailView.vue` 中（第 129-169 行）

**建议**：
- 可以保持现状（功能已实现），或
- 创建独立组件以提高复用性

#### 1.2 EvaluationHistory 组件
**需求**：创建独立的 `frontend/src/components/EvaluationHistory.vue` 组件

**当前状态**：
- ❌ 未创建独立组件
- ✅ 功能已集成在 `FunctionDetailView.vue` 中（第 70-127 行）

**建议**：
- 可以保持现状（功能已实现），或
- 创建独立组件以提高复用性

#### 1.3 EvaluationForm 组件
**需求**：创建独立的 `frontend/src/components/EvaluationForm.vue` 组件

**当前状态**：
- ❌ 未创建独立组件
- ✅ 功能已集成在 `FunctionDetailView.vue` 中（对话框形式）

**建议**：
- 可以保持现状（功能已实现），或
- 创建独立组件以提高复用性

---

### 2. 筛选和搜索功能（文档要求但未实现）

#### 2.1 Action 记录筛选
**需求**（文档 3.2.3）：
- ❌ 按操作类型筛选
- ❌ 按时间范围筛选
- ❌ 按作者筛选

**当前状态**：
- ✅ 操作记录列表已显示（时间线形式）
- ✅ 变更详情已展示（可展开/收起）
- ❌ **缺少筛选功能**

**实现位置**：`frontend/src/components/FunctionDetailView.vue` 第 129-169 行

**建议实现**：
```vue
<!-- 在操作记录标签页添加筛选区域 -->
<el-form :inline="true" class="filter-form">
  <el-form-item label="操作类型">
    <el-select v-model="actionFilters.actionType" clearable>
      <el-option label="编辑" value="edit" />
      <el-option label="创建" value="create" />
      <el-option label="删除" value="delete" />
      <el-option label="归档" value="archive" />
    </el-select>
  </el-form-item>
  <el-form-item label="作者">
    <el-input v-model="actionFilters.author" clearable />
  </el-form-item>
  <el-form-item label="时间范围">
    <el-date-picker
      v-model="actionFilters.dateRange"
      type="datetimerange"
      range-separator="至"
      start-placeholder="开始时间"
      end-placeholder="结束时间"
    />
  </el-form-item>
</el-form>
```

#### 2.2 评估记录筛选
**需求**（文档 3.3.4）：
- ❌ 按评估人筛选
- ❌ 按时间范围筛选
- ❌ 按状态筛选（已采纳、已归档、草稿）
- ❌ 搜索评估理由关键词

**当前状态**：
- ✅ 评估记录列表已显示（表格形式）
- ✅ 状态标签已显示
- ❌ **缺少筛选和搜索功能**

**实现位置**：`frontend/src/components/FunctionDetailView.vue` 第 70-127 行

**建议实现**：
```vue
<!-- 在评估记录标签页添加筛选区域 -->
<el-form :inline="true" class="filter-form">
  <el-form-item label="评估人">
    <el-select v-model="evaluationFilters.evaluator" clearable>
      <el-option
        v-for="evaluator in evaluators"
        :key="evaluator"
        :label="evaluator"
        :value="evaluator"
      />
    </el-select>
  </el-form-item>
  <el-form-item label="状态">
    <el-select v-model="evaluationFilters.status" clearable multiple>
      <el-option label="已采纳" value="adopted" />
      <el-option label="已归档" value="archived" />
      <el-option label="草稿" value="draft" />
    </el-select>
  </el-form-item>
  <el-form-item label="时间范围">
    <el-date-picker
      v-model="evaluationFilters.dateRange"
      type="datetimerange"
      range-separator="至"
      start-placeholder="开始时间"
      end-placeholder="结束时间"
    />
  </el-form-item>
  <el-form-item label="搜索">
    <el-input
      v-model="evaluationFilters.keyword"
      placeholder="搜索评估理由"
      clearable
    />
  </el-form-item>
</el-form>
```

---

### 3. 批量归档操作（文档要求但未实现）

#### 3.1 批量归档功能
**需求**（文档 3.1.3）：
- ❌ 批量归档操作功能
- ❌ 批量归档时记录 Action（actionType: "archive"）

**当前状态**：
- ✅ 单个评估记录归档已实现
- ❌ **批量归档功能未找到**

**建议实现位置**：
- 在功能列表页面添加批量归档按钮
- 或在全景图页面添加批量归档功能

**建议实现**：
```typescript
// 批量归档功能
const handleBatchArchive = async (functionIds: number[]) => {
  await ElMessageBox.confirm(
    `确定要归档 ${functionIds.length} 个功能吗？`,
    '确认批量归档',
    { type: 'warning' }
  );
  
  // 批量更新功能状态（添加 deletedAt 或 archived 字段）
  // 记录批量归档 Action
  for (const id of functionIds) {
    await actionApi.createAction({
      module: 'function',
      targetId: id,
      actionType: 'archive',
      changes: { /* 归档前的状态 */ },
      author: authStore.username,
      description: `批量归档：功能ID ${id}`,
    });
  }
};
```

---

### 4. 其他优化建议

#### 4.1 Action 记录描述优化
**当前状态**：
- ✅ 基本描述已实现
- ⚠️ 拖动操作的描述可能需要优化（当前通过 edit action 记录）

**建议**：
- 拖动操作时，description 应该包含"从 {旧位置} 拖动到 {新位置}"的详细信息

#### 4.2 评估统计信息显示
**需求**（文档 3.3.2）：
- ✅ API 已实现（`getEvaluationStats`）
- ❌ 前端未显示统计信息

**建议实现**：
```vue
<!-- 在评估记录标签页顶部显示统计信息 -->
<el-card class="stats-card">
  <div class="stats-content">
    <div class="stat-item">
      <span class="stat-label">总评估数：</span>
      <span class="stat-value">{{ stats.total }}</span>
    </div>
    <div class="stat-item">
      <span class="stat-label">评估人：</span>
      <span class="stat-value">{{ stats.evaluators.join(', ') }}</span>
    </div>
    <div class="stat-item" v-if="stats.avgPersonMonths">
      <span class="stat-label">人月平均值：</span>
      <span class="stat-value">{{ stats.avgPersonMonths.toFixed(2) }}</span>
    </div>
    <div class="stat-item" v-if="stats.avgOutsourceCost">
      <span class="stat-label">费用平均值：</span>
      <span class="stat-value">{{ (stats.avgOutsourceCost / 10000).toFixed(2) }}万元</span>
    </div>
  </div>
</el-card>
```

---

## 📊 完成度统计

| 功能模块 | 完成度 | 说明 |
|---------|--------|------|
| 数据库表设计 | 100% | ✅ 全部完成 |
| 后端实现 | 100% | ✅ 全部完成 |
| 前端基础功能 | 90% | ✅ 核心功能已完成 |
| 前端组件拆分 | 0% | ❌ 未创建独立组件（但功能已集成） |
| 筛选和搜索功能 | 0% | ❌ 未实现 |
| 批量归档功能 | 0% | ❌ 未实现 |
| 评估统计显示 | 50% | ⚠️ API已实现，前端未显示 |

**总体完成度：约 75%**

---

## 🎯 优先级建议

### 高优先级（建议优先实现）
1. **评估记录筛选和搜索功能** - 提升用户体验
2. **Action 记录筛选功能** - 提升用户体验
3. **评估统计信息显示** - 快速了解评估情况

### 中优先级（可选实现）
4. **批量归档功能** - 如果业务需要
5. **组件拆分** - 提高代码复用性（当前功能已实现，拆分是优化）

### 低优先级（可选优化）
6. **Action 描述优化** - 提升可读性

---

## 📝 备注

1. **组件拆分**：虽然文档要求创建独立组件，但当前功能已集成在 `FunctionDetailView.vue` 中，功能完整。组件拆分是代码组织优化，不是功能缺失。

2. **批量归档**：需要确认业务需求，是否真的需要批量归档功能。如果不需要，可以忽略此项。

3. **筛选功能**：虽然未实现，但不影响核心功能使用。建议后续版本添加以提升用户体验。

4. **评估统计**：API 已实现，前端只需调用并显示即可，实现简单。

