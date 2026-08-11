# Vue 组件拆分规范 - 当前工程

## 概述

本文档基于参考规范，定义了当前 Phoenix 项目中 Vue 组件拆分和控制器模式的标准规范。该规范旨在提高代码的可维护性、可测试性和可扩展性。

## 核心原则

1. **单一职责原则 (SRP)**：每个组件和控制器只负责一个明确的功能领域
2. **关注点分离**：UI（Vue 组件）与业务逻辑（TypeScript 控制器）分离
3. **命名一致性**：文件名与类名保持一致
4. **直接调用**：Vue 组件直接调用控制器方法，避免中间函数
5. **文件分离**：Vue、CSS、TS 分离

## 目录结构

```
frontend/src/
├── views/                    # 页面级组件
│   ├── HomeView.vue         # 主页面组件
│   ├── HomeView.ts          # 主页面逻辑（待重构为 Controller）
│   ├── HomeView.css         # 主页面样式
│   ├── FunctionList.vue     # 功能列表组件
│   ├── FunctionListController.ts  # 功能列表控制器（待创建）
│   ├── FunctionList.css     # 功能列表样式
│   ├── WorkHoursAnalysis.vue           # 工时分析组件 ✅
│   ├── WorkHoursAnalysisController.ts  # 工时分析控制器 ✅
│   └── WorkHoursAnalysis.css           # 工时分析样式 ✅
├── stores/                   # Pinia Store
├── components/               # 通用组件
└── styles/                   # 全局样式
```

## 1. 控制器（Controller）规范

### 1.1 文件命名

- **规则**：文件名必须与类名完全一致
- **格式**：`{功能}Controller.ts`
- **示例**：
  - `WorkHoursAnalysisController.ts` → `export class WorkHoursAnalysisController` ✅
  - `FunctionListController.ts` → `export class FunctionListController`（待创建）
  - `FunctionAnalysisController.ts` → `export class FunctionAnalysisController`（待创建）

### 1.2 类结构

```typescript
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';

/**
 * {功能} Controller（类形式）
 * 负责{功能描述}
 */
export class {功能}Controller {
  // 1. 状态属性（使用 ref）
  stateProperty = ref<Type>(initialValue);
  
  // 2. 计算属性（使用 computed）
  computedProperty = computed(() => {
    return this.stateProperty.value;
  });
  
  // 3. 私有属性
  private privateProperty: Type;
  
  // 4. 构造函数（必需）
  constructor() {
    this.initializeWatchers();
    this.initializeLifecycle();
  }
  
  // 5. 初始化方法（私有）
  private initializeWatchers() {
    watch(/* ... */);
  }
  
  private initializeLifecycle() {
    onMounted(() => {
      // 初始化逻辑
    });
    
    onUnmounted(() => {
      // 清理逻辑
    });
  }
  
  // 6. 公共方法（使用箭头函数确保 this 绑定）
  publicMethod = () => {
    // 方法实现
  };
  
  // 7. 私有方法
  private privateMethod = () => {
    // 方法实现
  };
}

// 工厂函数（可选，用于向后兼容）
export function use{功能}Controller() {
  return new {功能}Controller();
}
```

### 1.3 控制器职责

- ✅ **管理状态**：使用 `ref` 和 `computed` 管理响应式状态
- ✅ **业务逻辑**：封装相关的业务逻辑和方法
- ✅ **生命周期**：在构造函数中初始化 watchers 和生命周期钩子
- ❌ **不包含 UI**：不包含任何 Vue 模板或组件相关代码
- ❌ **不直接操作 DOM**：除非必要（如滚动、定位等）

## 2. Vue 组件规范

### 2.1 组件结构

```vue
<template>
  <!-- 简洁的模板，直接使用 controller 的方法和属性 -->
  <div class="component-name" @click="controller.method">
    {{ controller.property.value }}
  </div>
</template>

<script setup lang="ts">
import { ComponentController } from './ComponentController';

// 实例化 Controller
const controller = new ComponentController();
</script>

<style scoped>
@import './Component.css';
</style>
```

### 2.2 事件处理规范

#### ✅ 推荐：直接调用控制器方法

```vue
<!-- 直接调用，使用箭头函数处理参数 -->
@click="controller.handleClick"
@change="(value) => controller.handleChange(value)"
@close="() => controller.handleClose(id)"
```

#### ❌ 避免：中间函数

```vue
<!-- 不推荐：创建中间函数 -->
@click="onClick"
const onClick = () => {
  controller.handleClick();
};
```

### 2.3 Ref 绑定规范

当需要绑定 ref 到 controller 的属性时，使用函数形式：

```vue
<!-- ✅ 正确：使用函数形式绑定 -->
<div :ref="(el) => controller.chartRef.value = el as HTMLDivElement"></div>
<input :ref="(el) => controller.fileInput.value = el as HTMLInputElement" />

<!-- ❌ 错误：直接绑定 -->
<div ref="controller.chartRef"></div>
```

## 3. 文件命名规范

### 3.1 组件文件

- **Vue 组件**：PascalCase，如 `WorkHoursAnalysis.vue`
- **控制器文件**：PascalCase + Controller，如 `WorkHoursAnalysisController.ts`（与类名一致）
- **样式文件**：PascalCase + .css，如 `WorkHoursAnalysis.css`
- **类型文件**：PascalCase + .types.ts，如 `FunctionDetailView.types.ts`

### 3.2 命名对应关系

| Vue 组件 | Controller | CSS | 说明 |
|---------|-----------|-----|------|
| `WorkHoursAnalysis.vue` | `WorkHoursAnalysisController.ts` | `WorkHoursAnalysis.css` | ✅ 已符合规范 |
| `FunctionList.vue` | `FunctionListController.ts`（待创建） | `FunctionList.css` | 待重构 |
| `FunctionAnalysis.vue` | `FunctionAnalysisController.ts`（待创建） | - | 待重构 |

## 4. 当前工程状态

### 4.1 已符合规范的文件 ✅

- `WorkHoursAnalysis.vue` + `WorkHoursAnalysisController.ts` + `WorkHoursAnalysis.css`
  - ✅ 使用 Controller 类模式
  - ✅ 文件名与类名一致
  - ✅ Vue、CSS、TS 分离
  - ✅ 直接调用控制器方法

### 4.2 待重构的文件 ❌

以下文件需要从 `useXXX()` 函数模式重构为 Controller 类模式：

1. **FunctionList**
   - 当前：`FunctionList.ts` (useFunctionList)
   - 目标：`FunctionListController.ts` (FunctionListController)
   - 文件：`FunctionList.vue`, `FunctionList.ts`, `FunctionList.css`

2. **FunctionCards**
   - 当前：`FunctionCards.ts` (useFunctionCards)
   - 目标：`FunctionCardsController.ts` (FunctionCardsController)
   - 文件：`FunctionCards.vue`, `FunctionCards.ts`, `FunctionCards.css`

3. **FunctionAnalysis**
   - 当前：`FunctionAnalysis.ts` (useFunctionAnalysis)
   - 目标：`FunctionAnalysisController.ts` (FunctionAnalysisController)
   - 文件：`FunctionAnalysis.vue`, `FunctionAnalysis.ts`

4. **ConfigManagement**
   - 当前：`ConfigManagement.ts` (useConfigManagement)
   - 目标：`ConfigManagementController.ts` (ConfigManagementController)
   - 文件：`ConfigManagement.vue`, `ConfigManagement.ts`

5. **PlanSchedule**
   - 当前：`PlanSchedule.ts` (usePlanSchedule)
   - 目标：`PlanScheduleController.ts` (PlanScheduleController)
   - 文件：`PlanSchedule.vue`, `PlanSchedule.ts`, `PlanSchedule.css`

6. **PMSView**
   - 当前：`PMSView.ts` (usePMSView)
   - 目标：`PMSController.ts` (PMSController)
   - 文件：`PMSView.vue`, `PMSView.ts`

7. **PanoramaView**
   - 当前：`PanoramaView.ts` (usePanoramaView)
   - 目标：`PanoramaController.ts` (PanoramaController)
   - 文件：`PanoramaView.vue`, `PanoramaView.ts`

8. **HomeView**
   - 当前：`HomeView.ts` (useHomeView)
   - 目标：`HomeController.ts` (HomeController)
   - 文件：`HomeView.vue`, `HomeView.ts`, `HomeView.css`

9. **UserList**
   - 当前：`UserList.ts` (useUserList)
   - 目标：`UserListController.ts` (UserListController)
   - 文件：`UserList.vue`, `UserList.ts`

## 5. 重构步骤

### 5.1 单个文件重构流程

1. **创建 Controller 文件**
   - 创建 `{功能}Controller.ts`
   - 将 `useXXX()` 函数中的逻辑迁移到类中
   - 按照规范组织类结构

2. **更新 Vue 组件**
   - 修改导入：`import { XXXController } from './XXXController'`
   - 实例化 Controller：`const controller = new XXXController()`
   - 更新模板：直接使用 `controller.xxx`

3. **重命名文件（如需要）**
   - 如果原文件名为 `XXX.ts`，重命名为 `XXXController.ts`
   - 更新所有引用

4. **测试验证**
   - 确保功能正常
   - 检查 lint 错误
   - 验证响应式更新

### 5.2 重构优先级

**高优先级**（常用功能）：
1. FunctionList - 功能列表（核心功能）
2. FunctionAnalysis - 人员需求分析（分析功能）
3. HomeView - 主页面（入口页面）

**中优先级**（重要功能）：
4. FunctionCards - 功能卡片
5. PlanSchedule - 年度计划
6. PanoramaView - 全景图

**低优先级**（辅助功能）：
7. ConfigManagement - 配置管理
8. PMSView - 项目排期管理
9. UserList - 用户列表

## 6. 示例：WorkHoursAnalysis（已符合规范）

### 6.1 Controller 文件

```typescript
// WorkHoursAnalysisController.ts
export class WorkHoursAnalysisController {
  attributesExpanded = ref(true);
  activeSubTab = ref<'import' | 'list' | 'chart'>('import');
  
  constructor() {
    this.initializeWatchers();
    this.initializeLifecycle();
  }
  
  private initializeWatchers() {
    // watchers
  }
  
  private initializeLifecycle() {
    onMounted(() => {
      // 初始化
    });
  }
  
  handleImport = () => {
    // 方法实现
  };
}
```

### 6.2 Vue 组件

```vue
<!-- WorkHoursAnalysis.vue -->
<template>
  <div @click="controller.handleImport">
    {{ controller.attributesExpanded.value }}
  </div>
</template>

<script setup lang="ts">
import { WorkHoursAnalysisController } from './WorkHoursAnalysisController';

const controller = new WorkHoursAnalysisController();
</script>
```

## 7. 检查清单

重构完成后，检查以下项目：

- [ ] 文件名与类名一致
- [ ] 控制器类结构符合规范
- [ ] Vue 组件直接使用 controller 实例
- [ ] 移除了所有中间函数
- [ ] Ref 绑定使用函数形式
- [ ] CSS 文件已分离
- [ ] 所有 lint 检查通过
- [ ] 功能测试通过

## 8. 注意事项

### 8.1 向后兼容

- 可以保留工厂函数 `useXXXController()` 用于向后兼容
- 但新代码应直接使用 `new XXXController()`

### 8.2 生命周期处理

- 在构造函数中调用 `initializeLifecycle()`
- 使用 `onMounted` 和 `onUnmounted` 处理生命周期
- 注意：`onMounted` 等需要在 `setup` 上下文中调用，所以需要在构造函数中调用

### 8.3 Ref 绑定

- Vue 模板中不能直接使用 `ref="controller.property"`
- 需要使用函数形式：`:ref="(el) => controller.property.value = el"`

### 8.4 计算属性

- 计算属性在类中定义为 `computed(() => { ... })`
- 在模板中使用时需要通过 `.value` 访问（对于 ref）或直接访问（对于 computed）

## 9. 参考

- 参考规范文档：`/Users/kathy/sam/kt-bom-studio/docs/vue-component-split-specification.md`
- 已实现示例：`WorkHoursAnalysisController.ts`

---

**创建时间**：2025-01-XX  
**最后更新**：2025-01-XX  
**状态**：进行中

