# 年度计划排布页面需求文档

## 一、项目概述

### 1.1 项目名称
年度计划排布页面（PlanSchedule.vue）

### 1.2 项目目标
提供一个可视化的年度计划排布工具，用于制定和管理2026年（及未来年度）的程序计划。支持时间轴视图展示、拖动调整时间、前端缓存存储，后续可与数据库集成。

### 1.3 应用场景
- 制定年度工作计划
- 管理项目时间线
- 可视化展示计划进度
- 调整计划时间安排

## 二、功能需求

### 2.1 核心功能

#### 2.1.1 计划展示
- **时间轴视图**：以年度时间轴形式展示所有计划条目
- **计划条目**：每个计划显示为时间轴上的一个条块，包含：
  - 计划名称
  - 开始时间
  - 结束时间
  - 计划状态（可选）
  - 关联功能（可选）
- **时间刻度**：支持按月份、季度显示时间刻度
- **当前年份**：默认显示2026年，可切换其他年份

#### 2.1.2 计划管理
- **添加计划**：
  - 点击"添加计划"按钮
  - 弹出表单，输入计划信息
  - 必填：计划名称、开始时间、结束时间
  - 可选：关联功能、计划状态、备注
- **编辑计划**：
  - 点击计划条目或编辑按钮
  - 弹出表单，修改计划信息
  - 支持修改所有字段
- **删除计划**：
  - 点击删除按钮
  - 弹出确认对话框
  - 确认后删除计划

#### 2.1.3 拖动调整时间
- **左右拖动**：在时间轴上拖动计划条目，调整开始和结束时间
- **拖动反馈**：拖动时显示实时位置和时间提示
- **自动保存**：拖动结束后自动更新计划时间（前端缓存）
- **边界限制**：拖动时不能超出时间轴范围

#### 2.1.4 筛选功能
参考FunctionCards的筛选功能，但简化一些：
- **年份筛选**：选择要查看的年份
- **功能筛选**：按关联的功能筛选
- **状态筛选**：按计划状态筛选（进行中/已完成/未开始等）
- **时间范围筛选**：筛选指定时间范围内的计划

#### 2.1.5 前端缓存
- **LocalStorage存储**：所有计划数据存储在浏览器LocalStorage
- **自动保存**：添加、编辑、删除、拖动后自动保存到LocalStorage
- **数据恢复**：页面刷新后自动从LocalStorage恢复数据
- **数据格式**：使用JSON格式存储

### 2.2 数据模型

#### 2.2.1 计划属性表（PlanItem）
```typescript
interface PlanItem {
  id: number;                    // 计划ID（自增）
  name: string;                  // 计划名称（必填）
  startDate: string;             // 开始时间（YYYY-MM-DD格式，必填）
  endDate: string;               // 结束时间（YYYY-MM-DD格式，必填）
  functionId?: number;           // 关联功能ID（可选）
  functionName?: string;         // 关联功能名称（可选）
  status?: string;               // 计划状态（可选：未开始/进行中/已完成/已取消）
  progress?: number;             // 进度百分比（0-100，可选）
  remark?: string;               // 备注（可选）
  color?: string;                // 显示颜色（可选，用于区分不同类型）
  createdAt?: string;            // 创建时间
  updatedAt?: string;            // 更新时间
}
```

#### 2.2.2 前端缓存结构
```typescript
interface PlanStore {
  plans: PlanItem[];            // 计划列表
  currentYear: number;           // 当前查看的年份
  lastPlanId: number;            // 最后一个计划ID（用于自增）
}
```

### 2.3 界面设计

#### 2.3.1 页面布局
```
PhoenixPage
├── 标题栏（titleCenter）
│   ├── 年份选择器
│   └── 快速筛选（年份、状态）
├── 标题操作栏（titleActions）
│   ├── 刷新按钮
│   └── 添加计划按钮
├── 主内容区（main）
│   ├── 时间轴视图
│   │   ├── 时间刻度（月份/季度）
│   │   └── 计划条块（可拖动）
│   └── 计划列表（可选，列表视图）
└── 属性面板（attributes）
    ├── 筛选条件（可折叠）
    ├── 数据统计（可折叠）
    └── 视图设置（可折叠）
```

#### 2.3.2 时间轴视图
- **时间刻度**：
  - 顶部显示月份（1-12月）
  - 或显示季度（Q1-Q4）
  - 可切换显示方式
- **计划条块**：
  - 根据开始和结束时间计算位置和宽度
  - 显示计划名称
  - 不同状态使用不同颜色
  - 支持拖动调整位置和长度
- **当前时间线**：显示当前日期位置（可选）

#### 2.3.3 拖动交互
- **拖动开始**：鼠标按下计划条块
- **拖动过程**：
  - 显示拖动中的条块（半透明）
  - 显示时间提示（鼠标位置对应的时间）
  - 高亮可放置的区域
- **拖动结束**：
  - 计算新的开始和结束时间
  - 更新计划数据
  - 保存到LocalStorage

## 三、技术实现

### 3.1 技术栈
- **框架**：Vue 3 + TypeScript
- **UI组件**：Element Plus
- **状态管理**：Pinia（可选，或使用ref）
- **存储**：LocalStorage（前端缓存）
- **拖拽**：原生HTML5 Drag and Drop API（参考PanoramaView实现）

### 3.2 核心实现

#### 3.2.1 时间轴计算
```typescript
// 计算计划条块在时间轴上的位置和宽度
const calculatePlanPosition = (plan: PlanItem, year: number) => {
  const start = new Date(`${year}-${plan.startDate}`);
  const end = new Date(`${year}-${plan.endDate}`);
  const yearStart = new Date(`${year}-01-01`);
  const yearEnd = new Date(`${year}-12-31`);
  
  const totalDays = (yearEnd - yearStart) / (1000 * 60 * 60 * 24);
  const startOffset = (start - yearStart) / (1000 * 60 * 60 * 24);
  const duration = (end - start) / (1000 * 60 * 60 * 24);
  
  return {
    left: (startOffset / totalDays) * 100 + '%',
    width: (duration / totalDays) * 100 + '%'
  };
};
```

#### 3.2.2 拖动处理
```typescript
// 拖动开始
const handleDragStart = (plan: PlanItem, event: DragEvent) => {
  draggedPlan.value = plan;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
  }
};

// 拖动结束（计算新时间）
const handleDragEnd = (event: DragEvent, year: number) => {
  if (!draggedPlan.value) return;
  
  // 根据鼠标位置计算新的开始时间
  const timeline = event.currentTarget as HTMLElement;
  const rect = timeline.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const percentage = x / rect.width;
  
  const newStartDate = calculateDateFromPercentage(percentage, year);
  const duration = getPlanDuration(draggedPlan.value);
  const newEndDate = addDays(newStartDate, duration);
  
  // 更新计划
  updatePlanTime(draggedPlan.value.id, newStartDate, newEndDate);
  draggedPlan.value = null;
};
```

#### 3.2.3 前端缓存
```typescript
// 保存到LocalStorage
const savePlansToStorage = () => {
  const data = {
    plans: plans.value,
    currentYear: currentYear.value,
    lastPlanId: lastPlanId.value
  };
  localStorage.setItem('planSchedule', JSON.stringify(data));
};

// 从LocalStorage加载
const loadPlansFromStorage = () => {
  const data = localStorage.getItem('planSchedule');
  if (data) {
    const parsed = JSON.parse(data);
    plans.value = parsed.plans || [];
    currentYear.value = parsed.currentYear || new Date().getFullYear();
    lastPlanId.value = parsed.lastPlanId || 0;
  }
};
```

### 3.3 参考实现
- **拖拽功能**：参考 `PanoramaView.vue` 的拖拽实现
- **筛选功能**：参考 `FunctionCards.vue` 的筛选实现（简化版）
- **布局结构**：参考 `FunctionCards.vue` 的布局结构

## 四、开发计划

### 4.1 第一阶段：基础功能（前端缓存）
1. ✅ 创建页面结构和布局
2. ✅ 实现时间轴视图展示
3. ✅ 实现计划添加、编辑、删除
4. ✅ 实现前端缓存（LocalStorage）
5. ✅ 实现基础筛选功能

### 4.2 第二阶段：拖动功能
1. ✅ 实现计划条块拖动
2. ✅ 实现拖动时时间计算
3. ✅ 实现拖动后自动保存

### 4.3 第三阶段：优化和增强
1. ⏳ 优化时间轴显示（月份/季度切换）
2. ⏳ 添加计划状态管理
3. ⏳ 添加关联功能选择
4. ⏳ 优化拖动体验

### 4.4 第四阶段：数据库集成（后续）
1. ⏳ 设计数据库表结构
2. ⏳ 创建后端API
3. ⏳ 实现前后端数据同步
4. ⏳ 实现数据持久化

## 五、界面参考

### 5.1 日程表形式
- **甘特图**：类似项目管理工具（如Microsoft Project）
- **时间轴**：类似日历应用（如Google Calendar）
- **时间线**：类似项目管理看板

### 5.2 设计要点
- **清晰的时间刻度**：月份/季度清晰可见
- **直观的计划条块**：颜色区分，长度表示时长
- **流畅的拖动体验**：实时反馈，平滑动画
- **简洁的筛选界面**：参考FunctionCards，但更简化

## 六、验收标准

### 6.1 功能验收
- ✅ 可以添加、编辑、删除计划
- ✅ 时间轴正确显示计划位置和时长
- ✅ 可以拖动计划条块调整时间
- ✅ 拖动后时间正确更新
- ✅ 数据正确保存到LocalStorage
- ✅ 页面刷新后数据不丢失
- ✅ 筛选功能正常工作

### 6.2 性能验收
- ✅ 页面加载流畅
- ✅ 拖动响应迅速
- ✅ 大量计划时性能可接受

### 6.3 用户体验验收
- ✅ 界面清晰美观
- ✅ 操作直观易用
- ✅ 拖动体验流畅
- ✅ 错误提示友好

## 七、后续扩展

### 7.1 功能扩展
- 计划依赖关系
- 计划里程碑
- 计划资源分配
- 计划进度跟踪
- 计划导出（PDF/Excel）

### 7.2 视图扩展
- 列表视图
- 日历视图
- 看板视图

### 7.3 集成扩展
- 与功能列表集成
- 与评估系统集成
- 与任务管理系统集成

