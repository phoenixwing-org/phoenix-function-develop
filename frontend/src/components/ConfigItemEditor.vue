<template>
  <div class="config-item-editor">
    <!-- 标题栏 -->
    <el-header class="editor-header">
      <div class="header-left">
        <h3 class="editor-title">{{ title }}</h3>
      </div>
      <div class="header-right">
        <slot name="titleActions"></slot>
      </div>
    </el-header>
    
    <!-- 内容区域 -->
    <el-container class="editor-container">
      <!-- 左侧内容区域 -->
      <el-main class="editor-content">
        <slot></slot>
      </el-main>
      
      <!-- 收缩按钮（始终可见） -->
      <div 
        class="attributes-toggle" 
        @click="toggleAttributes"
        :style="{ right: attributesExpanded ? `${typeof attributesWidth === 'number' ? attributesWidth : parseInt(String(attributesWidth))}px` : '0' }"
      >
        <el-icon>
          <ArrowRight v-if="!attributesExpanded" />
          <ArrowLeft v-else />
        </el-icon>
      </div>
      
      <!-- 右侧属性区域 -->
      <el-aside 
        :width="attributesExpanded ? (typeof attributesWidth === 'number' ? `${attributesWidth}px` : attributesWidth) : '0'" 
        class="editor-attributes"
      >
        <div class="attributes-content" v-show="attributesExpanded">
          <slot name="attributes"></slot>
        </div>
      </el-aside>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue';

interface Props {
  title: string;
  attributesExpanded?: boolean;
  attributesWidth?: string | number;
  configKey?: string; // 用于状态持久化的key
}

const props = withDefaults(defineProps<Props>(), {
  attributesExpanded: false,
  attributesWidth: 300,
  configKey: '',
});

const emit = defineEmits<{
  'update:attributesExpanded': [value: boolean];
}>();

const attributesExpanded = ref(props.attributesExpanded);

// 切换属性面板
const toggleAttributes = () => {
  attributesExpanded.value = !attributesExpanded.value;
  emit('update:attributesExpanded', attributesExpanded.value);
  
  // 保存状态到 localStorage
  if (props.configKey) {
    localStorage.setItem(
      `config-editor-${props.configKey}-expanded`,
      String(attributesExpanded.value)
    );
  }
};

// 从 localStorage 恢复状态
const restoreState = () => {
  if (props.configKey) {
    const saved = localStorage.getItem(`config-editor-${props.configKey}-expanded`);
    if (saved !== null) {
      attributesExpanded.value = saved === 'true';
      emit('update:attributesExpanded', attributesExpanded.value);
    }
  }
};

// 监听 props 变化
watch(() => props.attributesExpanded, (newVal) => {
  attributesExpanded.value = newVal;
});

onMounted(() => {
  restoreState();
});
</script>

<style scoped>
.config-item-editor {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #fff;
}

.editor-header {
  height: 48px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
}

.editor-title {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.editor-container {
  flex: 1;
  overflow: hidden;
  display: flex;
  position: relative;
}

.editor-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  min-width: 0;
  width: 0; /* 确保 flex 子元素可以收缩 */
}

.editor-attributes {
  position: relative;
  background-color: #fafafa;
  border-left: 1px solid #e0e0e0;
  transition: width 0.3s ease;
  overflow: hidden;
  flex-shrink: 0;
}

.attributes-toggle {
  position: absolute;
  top: 20px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background-color: #fff;
  border: 1px solid #e0e0e0;
  border-left: none;
  border-radius: 0 4px 4px 0;
  z-index: 100;
  transition: right 0.3s ease;
  box-shadow: 2px 0 4px rgba(0, 0, 0, 0.1);
}

.attributes-toggle:hover {
  background-color: #f0f0f0;
  border-color: #409eff;
}

.attributes-content {
  padding: 20px;
  height: 100%;
  overflow-y: auto;
}

/* 响应式设计：小屏幕时自动收缩属性面板 */
@media (max-width: 768px) {
  .editor-attributes {
    position: absolute;
    right: 0;
    top: 0;
    bottom: 0;
    z-index: 100;
    box-shadow: -2px 0 8px rgba(0, 0, 0, 0.15);
  }
  
  .editor-attributes[style*="width: 0"] {
    display: none;
  }
}
</style>

