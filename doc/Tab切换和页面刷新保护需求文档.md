# Tab 切换和页面刷新保护需求文档

## 1. 需求概述

在全景图页面有未保存的修改时，需要保护用户数据，防止意外丢失：
1. **Tab 切换拦截**：提示用户切换到其他标签页，提示返回或者继续切换
2. **页面刷新提示**：在用户刷新页面时提示有未保存的修改

## 2. 功能需求

### 2.1 Tab 切换提示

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

### 2.2 页面刷新提示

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

### 3.1 Tab 切换提示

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

### 3.2 页面刷新提示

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

### 4.1 修改状态检测

使用 `modificationStore` 检测未保存的修改：
- `hasUnsavedChanges`：是否有未保存的修改
- `modificationCount`：未保存修改的数量
- `modifiedItemsArray`：未保存修改的列表

### 4.2 Tab 状态管理

使用 `isHandlingTabSwitch` 标志避免重复弹出：
- 当用户选择"继续切换"时，设置标志为 `true`
- 在 watch 中检查标志，如果正在处理则跳过
- 切换完成后重置标志，避免重复触发

### 4.3 保存方法调用

通过 `tableRef.value.handleSaveAllChanges()` 调用全景图的保存方法：
- 需要确保 PanoramaView 组件通过 `defineExpose` 暴露 `handleSaveAllChanges` 方法
- 保存方法会处理批量评估和保存逻辑

## 5. 注意事项

1. **只保护全景图的修改**：其他标签页的修改不受保护
2. **修改状态检测**：基于 `modificationStore.hasUnsavedChanges`，需要确保拖拽操作正确记录到 store
3. **Tab 切换时机**：el-tabs 的 v-model 会在事件触发前更新，需要使用 `previousTab` 保存状态
4. **浏览器兼容性**：`beforeunload` 事件在所有现代浏览器中都支持，但提示文本可能被浏览器自定义

## 6. 测试场景

### 6.1 Tab 切换提示测试

1. ✅ 在全景图拖拽功能，产生未保存修改
2. ✅ 点击"功能列表"标签页
3. ✅ 验证弹出确认对话框，显示未保存修改数量
4. ✅ 选择"返回全景图"（默认选项），验证不切换，保持在全景图
5. ✅ 选择"继续切换"，验证切换到目标标签页，修改已缓存
6. ✅ 按 ESC 键关闭对话框，验证默认返回全景图
7. ✅ 返回全景图后，验证未保存修改仍然存在，可以继续编辑

### 6.2 页面刷新提示测试

1. ✅ 在全景图拖拽功能，产生未保存修改
2. ✅ 按 F5 刷新页面
3. ✅ 验证浏览器弹出确认对话框
4. ✅ 选择"离开"，验证页面刷新
5. ✅ 选择"取消"，验证页面不刷新

## 7. 相关文件

- `frontend/src/views/HomeView.vue` - Tab 切换和页面刷新逻辑
- `frontend/src/views/PanoramaView.vue` - 全景图保存方法
- `frontend/src/stores/modificationStore.ts` - 修改状态管理

