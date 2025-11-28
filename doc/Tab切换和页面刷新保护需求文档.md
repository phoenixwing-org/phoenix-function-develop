# Tab 切换和页面刷新保护需求文档

## 1. 需求概述

本文档包含 Tab 相关的功能需求：
1. **Tab 显示/隐藏管理**：Tab 默认隐藏，点击左侧按钮显示，支持关闭，状态持久化
2. **Tab 切换拦截**：提示用户切换到其他标签页，提示返回或者继续切换
3. **页面刷新提示**：在用户刷新页面时提示有未保存的修改

## 2. 功能需求

### 2.1 Tab 显示/隐藏管理

#### 2.1.1 需求概述

实现右侧 Tab 标签页的显示/隐藏功能：
- **默认状态**：所有 Tab 默认隐藏
- **显示方式**：点击左侧菜单按钮，隐藏的 Tab 会显示出来
- **关闭功能**：每个 Tab 标签上有关闭按钮，可以关闭 Tab
- **状态持久化**：使用 Pinia 持久化，记住上次关闭时显示了哪些 Tab
- **欢迎信息**：如果没有任何 Tab 显示，显示欢迎信息

#### 2.1.2 功能规则

**Tab 显示规则**：
- 初始状态：所有 Tab 默认隐藏（`visibleTabs` 为空数组）
- 点击左侧按钮：如果 Tab 未显示，则显示并激活；如果已显示，则仅激活
- Tab 关闭：点击 Tab 标签上的关闭按钮，从可见列表中移除
- 关闭当前激活的 Tab：自动切换到最后一个可见的 Tab

**状态持久化**：
- 使用 Pinia 的 `persist` 插件，将 `visibleTabs` 数组保存到 `localStorage`
- 页面刷新后，自动恢复上次显示的 Tab 列表
- 如果上次没有显示的 Tab，保持空列表，显示欢迎信息

**欢迎信息**：
- 当 `visibleTabs.length === 0` 时，显示欢迎信息
- 欢迎信息包含图标和提示文字："请从左侧菜单选择功能模块开始使用"

#### 2.1.3 实现方式

**Store 扩展**（`frontend/src/stores/tabStore.ts`）：
```typescript
export const useTabStore = defineStore('tab', {
  state: () => ({
    // ... 其他状态
    visibleTabs: [] as string[], // 存储可见的tab名称列表
  }),
  
  actions: {
    // 显示tab（如果不存在则添加）
    showTab(tabName: string) {
      if (!this.visibleTabs.includes(tabName)) {
        this.visibleTabs.push(tabName);
      }
      this.activeTab = tabName;
    },
    // 隐藏tab
    hideTab(tabName: string) {
      const index = this.visibleTabs.indexOf(tabName);
      if (index > -1) {
        this.visibleTabs.splice(index, 1);
        // 如果关闭的是当前激活的tab，切换到其他可见的tab
        if (this.activeTab === tabName && this.visibleTabs.length > 0) {
          this.activeTab = this.visibleTabs[this.visibleTabs.length - 1];
        }
      }
    },
    // 检查tab是否可见
    isTabVisible(tabName: string): boolean {
      return this.visibleTabs.includes(tabName);
    },
  },
  
  persist: {
    enabled: true,
    strategies: [
      {
        key: 'tab-store',
        storage: localStorage,
      },
    ],
  },
});
```

**HomeView 组件修改**（`frontend/src/views/HomeView.vue`）：
```vue
<template>
  <!-- 如果没有显示的tab，显示欢迎信息 -->
  <div v-if="visibleTabs.length === 0" class="welcome-message">
    <el-empty description="欢迎使用系统">
      <template #image>
        <el-icon style="font-size: 80px; color: #409eff;">
          <Document />
        </el-icon>
      </template>
      <template #description>
        <p style="font-size: 16px; color: #606266; margin: 20px 0;">
          请从左侧菜单选择功能模块开始使用
        </p>
      </template>
    </el-empty>
  </div>
  
  <!-- Tab标签页 -->
  <el-tabs v-else v-model="activeTab" @tab-change="handleTabChangeWithCheck" @tab-remove="handleTabRemove">
    <el-tab-pane v-if="tabStore.isTabVisible('list')" name="list" closable>
      <!-- ... -->
    </el-tab-pane>
    <!-- 其他tab类似，都添加 v-if 和 closable 属性 -->
  </el-tabs>
</template>

<script setup lang="ts">
// Tab 点击处理
const handleTabClick = async (tabName: string) => {
  // 如果tab未显示，先显示它
  if (!tabStore.isTabVisible(tabName)) {
    tabStore.showTab(tabName);
  }
  // 切换并激活
  activeTab.value = tabName;
  handleTabChange(tabName);
};

// Tab 关闭处理
const handleTabRemove = (tabName: string) => {
  tabStore.hideTab(tabName);
  // 如果关闭的是当前激活的tab，activeTab会自动切换到其他可见的tab（在store中处理）
  if (activeTab.value === tabName && tabStore.visibleTabs.length > 0) {
    activeTab.value = tabStore.visibleTabs[tabStore.visibleTabs.length - 1];
  }
};

// 计算可见的tab列表
const visibleTabs = computed(() => tabStore.visibleTabs);
</script>
```

#### 2.1.4 用户体验

**用户操作流程**：
1. 初始状态：页面显示欢迎信息，所有 Tab 隐藏
2. 点击左侧按钮（如"功能列表"）：
   - Tab 显示并激活
   - 欢迎信息消失
3. 继续点击其他按钮：
   - 如果 Tab 未显示，显示并激活
   - 如果 Tab 已显示，仅激活（切换到该 Tab）
4. 关闭 Tab：
   - 点击 Tab 标签上的关闭按钮（×）
   - Tab 从可见列表中移除
   - 如果关闭的是当前激活的 Tab，自动切换到最后一个可见的 Tab
5. 关闭所有 Tab：
   - 当所有 Tab 都关闭后，显示欢迎信息

**状态持久化**：
- 关闭浏览器后重新打开，自动恢复上次显示的 Tab 列表
- 如果上次没有显示的 Tab，显示欢迎信息

### 2.2 Tab 切换提示

#### 2.1.1 触发条件
- 当前标签页为"全景图"（`activeTab === 'table'`）
- 全景图有未保存的修改（`modificationStore.hasUnsavedChanges === true`）
- 用户尝试切换到其他标签页

#### 2.1.2 提示逻辑

**情况1：当前不在全景图，或目标 tab 就是全景图**
- ✅ 直接切换，不提示

**情况2：当前在全景图且有未保存修改**
- ⚠️ 拦截切换，弹出确认对话框
- 显示未保存修改的数量
- 提供两个选项：
  1. **返回全景图**（confirm 按钮，默认选项）：不切换，保持在全景图
  2. **继续切换**（cancel 按钮）：切换到目标 tab（修改已缓存，返回后可继续编辑）

#### 2.1.3 实现方式

**使用 watch 监听 activeTab 变化**
- 使用 `watch` 监听 `activeTab` 的变化
- 在切换前检查是否有未保存修改
- 使用 `isHandlingTabSwitch` 标志避免重复弹出提示

#### 2.1.4 代码实现

```typescript
const isHandlingTabSwitch = ref(false); // 标记是否正在处理tab切换（避免重复弹出提示）

// 监听 activeTab 变化，提示未保存的修改
watch(activeTab, async (newTab, oldTab) => {
  // 如果正在处理切换，跳过（避免重复弹出提示）
  if (isHandlingTabSwitch.value) {
    return;
  }
  
  // 如果从全景图切换到其他tab，检查未保存的修改
  if (oldTab === 'table' && newTab !== 'table') {
    if (modificationStore.hasUnsavedChanges) {
      // 标记正在处理切换
      isHandlingTabSwitch.value = true;
      
      // 阻止切换，恢复原tab
      await nextTick();
      activeTab.value = 'table';
      
      // 弹出确认框（默认返回全景图）
      try {
        await ElMessageBox.confirm(
          `您有 ${modificationStore.modificationCount} 条未保存的修改，修改已缓存。是否继续切换？`,
          '提示',
          {
            type: 'warning',
            confirmButtonText: '返回全景图',
            cancelButtonText: '继续切换',
            distinguishCancelAndClose: true,
            closeOnClickModal: false,
            closeOnPressEscape: true,
          }
        );
        // 用户选择返回全景图（confirm按钮）
        isHandlingTabSwitch.value = false;
      } catch (action: any) {
        if (action === 'cancel') {
          // 用户选择继续切换
          isHandlingTabSwitch.value = true;
          activeTab.value = newTab;
          handleTabChange(newTab);
          await nextTick();
          isHandlingTabSwitch.value = false;
        } else {
          // 用户关闭对话框，默认返回全景图
          isHandlingTabSwitch.value = false;
        }
      }
    }
  }
});
```

### 2.3 页面刷新提示

#### 2.2.1 触发条件
- 当前标签页为"全景图"（`activeTab === 'table'`）
- 全景图有未保存的修改（`modificationStore.hasUnsavedChanges === true`）
- 用户尝试刷新页面（F5、Ctrl+R、关闭标签页等）

#### 2.2.2 实现方式
- 使用浏览器原生的 `beforeunload` 事件
- 在 `onMounted` 时添加事件监听
- 在 `onBeforeUnmount` 时移除事件监听

#### 2.2.3 代码实现

```typescript
// 页面刷新前提示
const handleBeforeUnload = (e: BeforeUnloadEvent) => {
  // 检查是否有未保存的修改（全景图）
  if (modificationStore.hasUnsavedChanges && activeTab.value === 'table') {
    // 标准方式：设置 returnValue
    e.preventDefault();
    e.returnValue = `您有 ${modificationStore.modificationCount} 条未保存的修改，刷新页面后这些修改将丢失。确定要刷新吗？`;
    return e.returnValue;
  }
};

onMounted(async () => {
  // ...
  // 添加页面刷新前提示
  window.addEventListener('beforeunload', handleBeforeUnload);
});

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload);
});
```

## 3. 用户体验

### 3.1 Tab 显示/隐藏

**用户操作流程**：
1. 初始状态：页面显示欢迎信息，所有 Tab 隐藏
2. 点击左侧按钮（如"功能列表"）：
   - Tab 显示并激活
   - 欢迎信息消失
3. 继续点击其他按钮：
   - 如果 Tab 未显示，显示并激活
   - 如果 Tab 已显示，仅激活（切换到该 Tab）
4. 关闭 Tab：
   - 点击 Tab 标签上的关闭按钮（×）
   - Tab 从可见列表中移除
   - 如果关闭的是当前激活的 Tab，自动切换到最后一个可见的 Tab
5. 关闭所有 Tab：
   - 当所有 Tab 都关闭后，显示欢迎信息

**状态持久化**：
- 关闭浏览器后重新打开，自动恢复上次显示的 Tab 列表
- 如果上次没有显示的 Tab，显示欢迎信息

### 3.2 Tab 切换提示

**用户操作流程**：
1. 用户在全景图进行拖拽操作，产生未保存的修改
2. 用户点击其他标签页（如"功能列表"）
3. 系统拦截切换，弹出确认对话框：
   ```
   您有 X 条未保存的修改，修改已缓存。是否继续切换？
   
   [返回全景图] [继续切换]
   ```
4. 用户选择：
   - **返回全景图**（默认选项）：不切换，保持在全景图，修改已缓存
   - **继续切换**：切换到目标标签页，修改已缓存，返回全景图后可继续编辑

### 3.3 页面刷新提示

**用户操作流程**：
1. 用户在全景图进行拖拽操作，产生未保存的修改
2. 用户尝试刷新页面（F5、Ctrl+R、关闭标签页等）
3. 浏览器显示标准确认对话框：
   ```
   您有 X 条未保存的修改，刷新页面后这些修改将丢失。确定要刷新吗？
   
   [离开] [取消]
   ```
4. 用户选择：
   - **离开**：刷新页面，未保存的修改丢失
   - **取消**：不刷新，保持当前页面

## 4. 技术实现

### 4.1 Tab 显示/隐藏状态管理

**Store 状态**：
- `visibleTabs: string[]`：存储可见的 Tab 名称列表
- 使用 Pinia 的 `persist` 插件持久化到 `localStorage`

**Store Actions**：
- `showTab(tabName: string)`：显示 Tab（如果不存在则添加），并激活
- `hideTab(tabName: string)`：隐藏 Tab（从列表中移除），如果关闭的是当前激活的 Tab，自动切换
- `isTabVisible(tabName: string): boolean`：检查 Tab 是否可见

**组件逻辑**：
- `handleTabClick(tabName: string)`：处理左侧按钮点击，显示并激活 Tab
- `handleTabRemove(tabName: string)`：处理 Tab 关闭，从可见列表中移除
- `visibleTabs`：计算属性，返回可见 Tab 列表

### 4.2 修改状态检测

使用 `modificationStore` 检测未保存的修改：
- `hasUnsavedChanges`：是否有未保存的修改
- `modificationCount`：未保存修改的数量
- `modifiedItemsArray`：未保存修改的列表

### 4.3 Tab 切换状态管理

使用 `isHandlingTabSwitch` 标志避免重复弹出：
- 当用户选择"继续切换"时，设置标志为 `true`
- 在 watch 中检查标志，如果正在处理则跳过
- 切换完成后重置标志，避免重复触发

### 4.4 保存方法调用

通过 `tableRef.value.handleSaveAllChanges()` 调用全景图的保存方法：
- 需要确保 PanoramaView 组件通过 `defineExpose` 暴露 `handleSaveAllChanges` 方法
- 保存方法会处理批量评估和保存逻辑

## 5. 注意事项

1. **Tab 显示/隐藏**：
   - 默认所有 Tab 隐藏，需要点击左侧按钮显示
   - Tab 状态通过 Pinia 持久化，刷新后自动恢复
   - 如果没有任何 Tab 显示，显示欢迎信息
   - 关闭当前激活的 Tab 时，自动切换到最后一个可见的 Tab

2. **只保护全景图的修改**：其他标签页的修改不受保护
3. **修改状态检测**：基于 `modificationStore.hasUnsavedChanges`，需要确保拖拽操作正确记录到 store
4. **Tab 切换时机**：el-tabs 的 v-model 会在事件触发前更新，需要使用 `previousTab` 保存状态
5. **浏览器兼容性**：`beforeunload` 事件在所有现代浏览器中都支持，但提示文本可能被浏览器自定义

## 6. 测试场景

### 6.1 Tab 显示/隐藏测试

1. ✅ 初始状态：验证所有 Tab 隐藏，显示欢迎信息（已测试通过）
2. ✅ 点击左侧按钮：验证 Tab 显示并激活，欢迎信息消失（已测试通过）
3. ✅ 点击已显示的 Tab 按钮：验证仅激活，不重复显示（已测试通过）
4. ✅ 关闭 Tab：验证 Tab 从可见列表中移除（已测试通过）
5. ✅ 关闭当前激活的 Tab：验证自动切换到最后一个可见的 Tab（已测试通过）
6. ✅ 关闭所有 Tab：验证显示欢迎信息（已测试通过）
7. ✅ 状态持久化：验证刷新页面后，恢复上次显示的 Tab 列表（已测试通过）
8. ✅ 无 Tab 状态持久化：验证如果上次没有显示的 Tab，刷新后显示欢迎信息（已测试通过）

### 6.2 Tab 切换提示测试

1. ✅ 在全景图拖拽功能，产生未保存修改
2. ✅ 点击"功能列表"标签页
3. ✅ 验证弹出确认对话框，显示未保存修改数量
4. ✅ 选择"返回全景图"（默认选项），验证不切换，保持在全景图
5. ✅ 选择"继续切换"，验证切换到目标标签页，修改已缓存
6. ✅ 按 ESC 键关闭对话框，验证默认返回全景图
7. ✅ 返回全景图后，验证未保存修改仍然存在，可以继续编辑

### 6.3 页面刷新提示测试

1. ✅ 在全景图拖拽功能，产生未保存修改
2. ✅ 按 F5 刷新页面
3. ✅ 验证浏览器弹出确认对话框
4. ✅ 选择"离开"，验证页面刷新
5. ✅ 选择"取消"，验证页面不刷新

## 7. 相关文件

- `frontend/src/views/HomeView.vue` - Tab 显示/隐藏、切换和页面刷新逻辑
- `frontend/src/stores/tabStore.ts` - Tab 状态管理（包括显示/隐藏状态）
- `frontend/src/views/PanoramaView.vue` - 全景图保存方法
- `frontend/src/stores/modificationStore.ts` - 修改状态管理

