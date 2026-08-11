# Markdown 预览功能需求文档

## 1. 需求概述

### 1.1 背景
当前功能详情视图中的需求详情字段支持 Markdown 格式输入，但缺少预览功能。用户需要能够预览 Markdown 渲染后的效果，以便更好地查看和验证需求详情内容。

### 1.2 目标
- 在功能详情视图的详情模式中，提供 Markdown 预览功能
- 支持常见的 Markdown 语法渲染
- 提供良好的阅读体验

## 2. 功能需求

### 2.1 预览位置
- **位置**: 功能详情视图的详情模式中，需求详情区域
- **显示方式**: 在需求详情文本下方或旁边显示预览区域
- **布局**: 可考虑左右分栏（编辑/预览）或上下布局（编辑在上，预览在下）

### 2.2 支持的 Markdown 功能
根据需求文档（功能详情需求文档.md 2.4.3），需要支持以下功能：

- ✅ 标题（H1-H6）
- ✅ 列表（有序、无序）
- ✅ 链接
- ✅ 代码块（语法高亮）
- ✅ 表格
- ✅ 粗体、斜体
- ✅ 引用
- ✅ 分割线
- ❌ 图片（暂不支持）

### 2.3 预览方案选择

根据需求文档（功能详情需求文档.md 2.4.2），已选择以下方案：

#### 已采用方案：marked + highlight.js（轻量级）
- **优点**: 
  - ✅ 轻量级，体积小
  - ✅ 性能好
  - ✅ 灵活，可自定义
  - ✅ 代码高亮支持（highlight.js）
  - ✅ 样式简洁（GitHub 主题）
- **缺点**: 
  - 需要手动配置代码高亮（已配置）
  - 样式需要自己处理（已处理）
- **推荐度**: ⭐⭐⭐⭐⭐

**选择理由**：
1. 轻量级，减少打包体积
2. 性能好，渲染速度快
3. 配置简单，易于维护
4. highlight.js 提供代码高亮支持
5. 使用 GitHub 主题样式，简洁美观

### 2.4 切换功能
- **源码模式**: 显示原始 Markdown 文本
- **预览模式**: 显示渲染后的 HTML（默认）
- **切换方式**: 使用分段控制器（类似 DeepSeek）在两种模式间切换
- **特点**: 两种模式不同时显示，切换时替换显示内容

## 3. 技术实现

### 3.1 当前状态
- ✅ 已安装 `marked` 和 `highlight.js`
- ✅ `markdown.ts` 已配置 Markdown 渲染和代码高亮
- ✅ 已清理 `markdown-editor.ts`（v-md-editor 相关代码）
- ✅ 已在 `FunctionDetailView` 中实现源码/预览切换功能

### 3.2 实现步骤

1. **清理代码**（已完成）
   - ✅ 删除 `markdown-editor.ts` 文件
   - ✅ 移除 v-md-editor 相关依赖引用
   - ✅ 清理 Prism.js 相关配置

2. **配置 marked + highlight.js**（已完成）
   - ✅ 安装 `marked` 和 `highlight.js`
   - ✅ 在 `markdown.ts` 中配置 marked 使用 highlight.js
   - ✅ 导入 GitHub 主题样式

3. **在 FunctionDetailView 中集成预览**（已完成）
   - ✅ 添加源码/预览切换功能
   - ✅ 使用分段控制器（el-radio-group）实现切换
   - ✅ 源码模式显示原始文本
   - ✅ 预览模式显示渲染后的 HTML

4. **样式优化**（已完成）
   - ✅ 预览区域样式配置
   - ✅ 代码块高亮显示
   - ✅ 处理空内容情况

## 4. 界面设计

### 4.1 详情模式布局
```
┌─────────────────────────────────────┐
│  需求详情（Markdown 格式）  [源码|预览] │
├─────────────────────────────────────┤
│  [源码模式：原始 Markdown 文本]      │
│  或                                  │
│  [预览模式：渲染后的 HTML]           │
│  - 标题、列表、代码块等             │
│  - 语法高亮显示                     │
│  - 表格、引用等格式化显示           │
└─────────────────────────────────────┘
```

### 4.2 交互设计
- 使用分段控制器在源码和预览模式间切换
- 默认显示预览模式
- 两种模式不同时显示，切换时替换内容
- 如果内容为空，显示提示信息
- 支持滚动查看长内容
- 代码块支持语法高亮（highlight.js）

## 5. 实现细节

### 5.1 组件使用示例
```vue
<template>
  <el-card>
    <template #header>
      <div class="card-header">
        <span class="card-title">需求详情</span>
        <el-radio-group v-model="requirementDetailViewMode" size="small">
          <el-radio-button label="source">源码</el-radio-button>
          <el-radio-button label="preview">预览</el-radio-button>
        </el-radio-group>
      </div>
    </template>
    <div v-if="functionData?.requirementDetail">
      <!-- 源码模式 -->
      <el-input
        v-if="requirementDetailViewMode === 'source'"
        :model-value="functionData.requirementDetail"
        type="textarea"
        :rows="10"
        readonly
      />
      <!-- 预览模式 -->
      <div
        v-else
        class="requirement-detail-preview"
        v-html="requirementDetailHtml"
      ></div>
    </div>
    <div v-else class="empty-content">暂无需求详情</div>
  </el-card>
</template>

<script setup>
import { ref, computed } from 'vue';
import { markdownToHtml } from '../utils/markdown';

const requirementDetailViewMode = ref<'source' | 'preview'>('preview');
const requirementDetailHtml = computed(() => {
  if (!functionData.value?.requirementDetail) {
    return '';
  }
  return markdownToHtml(functionData.value.requirementDetail);
});
</script>
```

### 5.2 样式处理
- 预览区域需要合适的 padding 和 margin
- 代码块需要合适的背景色和边框
- 表格需要合适的边框和间距
- 确保响应式布局

## 6. 注意事项

### 6.1 性能考虑
- 大量 Markdown 内容时，考虑使用防抖处理
- 避免频繁重新渲染

### 6.2 安全性
- marked 默认会转义 HTML，防止 XSS 攻击
- 使用 `v-html` 时需要确保内容安全（当前场景为只读，相对安全）
- 如需更严格的安全控制，可考虑使用 DOMPurify 进行清理

### 6.3 兼容性
- 确保现有功能不受影响
- 保持与编辑模式的兼容性

## 7. 后续扩展

### 7.1 功能扩展
- [ ] 支持图片预览（如果后续需要）
- [ ] 支持自定义主题切换
- [ ] 支持导出为 HTML

### 7.2 交互优化
- [ ] 支持预览区域滚动同步
- [ ] 支持全屏预览模式

---

**文档版本**: v2.0  
**创建日期**: 2025-01-XX  
**最后更新**: 2025-01-XX

## 8. 更新记录

### v2.0 (2025-01-XX)
- ✅ 改为使用 marked + highlight.js 方案
- ✅ 移除 v-md-editor 相关配置
- ✅ 实现源码/预览切换功能
- ✅ 使用分段控制器实现切换

### v1.0 (2025-01-XX)
- 初始版本，计划使用 v-md-editor 预览模式

