<template>
  <div class="phoenix-page">
    <!-- 顶部标题栏 -->
    <el-header class="phoenix-header">
      <div class="header-left">
        <h3 class="page-title">{{ title }}</h3>
      </div>
      <div class="header-center">
        <slot name="titleCenter"></slot>
      </div>
      <div class="header-right">
        <slot name="titleActions"></slot>
      </div>
    </el-header>

    <!-- 主体内容区域 -->
    <el-container class="phoenix-container">
      <!-- 左侧主内容区 -->
      <div class="phoenix-main">
        <slot name="main"></slot>
      </div>

      <Teleport
        v-if="pfdPrimaryReady && $slots.attributes"
        :key="pfdPrimaryHostRevision"
        :to="pfdPrimaryTarget"
      >
        <div class="pfd-page-primary-content">
          <slot name="attributes" :toggleSection="toggleSection" :isSectionExpanded="isSectionExpanded"></slot>
        </div>
      </Teleport>

      <!-- 没有 Pfd Primary Host 时继续使用原右侧属性栏 -->
      <div 
        v-if="!pfdPrimaryReady"
        class="attributes-toggle" 
        @click="toggleAttributes"
        :style="{ right: attributesExpanded ? `${props.attributesWidth}px` : '0' }"
      >
        <el-icon>
          <ArrowRight v-if="attributesExpanded" />
          <ArrowLeft v-else />
        </el-icon>
      </div>

      <!-- 右侧属性面板 -->
      <el-aside 
        v-if="!pfdPrimaryReady"
        :width="asideWidth"
        :style="{ '--el-aside-width': asideWidth }"
        class="phoenix-attributes"
      >
        <div class="attributes-content" v-show="attributesExpanded">
          <slot name="attributes" :toggleSection="toggleSection" :isSectionExpanded="isSectionExpanded"></slot>
        </div>
      </el-aside>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, computed, nextTick } from 'vue';
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue';

interface Props {
  title: string;
  attributesExpanded?: boolean;
  attributesWidth?: number;
  configKey?: string; // 用于状态持久化的key
  pfdPrimaryId?: string;
}

const props = withDefaults(defineProps<Props>(), {
  attributesExpanded: true,
  attributesWidth: 320,
  configKey: '',
});

const emit = defineEmits<{
  'update:attributesExpanded': [value: boolean];
}>();

const attributesExpanded = ref(props.attributesExpanded);
const pfdPrimaryReady = ref(false);
const pfdPrimaryHostRevision = ref(0);

const pfdPrimaryTarget = computed(() => `#pfd-primary-${props.pfdPrimaryId || ''}`);
let pfdPrimaryHostElement: Element | null = null;
let pfdPrimaryHostObserver: MutationObserver | undefined;

const pfdSyncPrimaryHost = async () => {
  await nextTick();
  const nextHost = props.pfdPrimaryId
    ? document.querySelector(pfdPrimaryTarget.value)
    : null;
  if (nextHost === pfdPrimaryHostElement) return;
  pfdPrimaryHostElement = nextHost;
  pfdPrimaryReady.value = Boolean(nextHost);
  pfdPrimaryHostRevision.value += 1;
};

// 区块展开/折叠状态（内部管理）
const sectionExpanded = ref<Record<string, boolean>>({});

// 计算属性面板宽度
const asideWidth = computed(() => {
  return attributesExpanded.value ? `${props.attributesWidth}px` : '0';
});

// 切换属性面板
const toggleAttributes = () => {
  attributesExpanded.value = !attributesExpanded.value;
  emit('update:attributesExpanded', attributesExpanded.value);
  
  // 保存状态到 localStorage
  if (props.configKey) {
    localStorage.setItem(
      `phoenix-page-${props.configKey}-expanded`,
      String(attributesExpanded.value)
    );
  }
};

// 切换区块展开/折叠（封装在组件内部）
const toggleSection = (sectionKey: string) => {
  sectionExpanded.value[sectionKey] = !sectionExpanded.value[sectionKey];
  
  // 保存区块状态到 localStorage
  if (props.configKey) {
    const key = `phoenix-page-${props.configKey}-section-${sectionKey}`;
    localStorage.setItem(key, String(sectionExpanded.value[sectionKey]));
  }
};

// 检查区块是否展开
const isSectionExpanded = (sectionKey: string, defaultExpanded: boolean = true): boolean => {
  if (!(sectionKey in sectionExpanded.value)) {
    // 从 localStorage 恢复状态
    if (props.configKey) {
      const key = `phoenix-page-${props.configKey}-section-${sectionKey}`;
      const saved = localStorage.getItem(key);
      sectionExpanded.value[sectionKey] = saved !== null ? saved === 'true' : defaultExpanded;
    } else {
      sectionExpanded.value[sectionKey] = defaultExpanded;
    }
  }
  return sectionExpanded.value[sectionKey] ?? defaultExpanded;
};

// 从 localStorage 恢复状态
const restoreState = () => {
  if (props.configKey) {
    const saved = localStorage.getItem(`phoenix-page-${props.configKey}-expanded`);
    if (saved !== null) {
      attributesExpanded.value = saved === 'true';
      emit('update:attributesExpanded', attributesExpanded.value);
    }
    
    // 恢复区块状态（延迟执行，确保组件已挂载）
    setTimeout(() => {
      // 预定义一些常见的区块key，从localStorage恢复
      const commonSections = ['stats', 'filters', 'columns'];
      commonSections.forEach(sectionKey => {
        const key = `phoenix-page-${props.configKey}-section-${sectionKey}`;
        const saved = localStorage.getItem(key);
        if (saved !== null) {
          sectionExpanded.value[sectionKey] = saved === 'true';
        }
      });
    }, 0);
  }
};

// 监听 props 变化
watch(() => props.attributesExpanded, (newVal) => {
  attributesExpanded.value = newVal;
});

// 监听 attributesWidth 变化，确保响应式更新
watch(() => props.attributesWidth, () => {
  // 触发 computed 重新计算
});

onMounted(() => {
  restoreState();
  void pfdSyncPrimaryHost();
  if (typeof MutationObserver !== 'undefined' && document.body) {
    pfdPrimaryHostObserver = new MutationObserver(() => {
      void pfdSyncPrimaryHost();
    });
    pfdPrimaryHostObserver.observe(document.body, { childList: true, subtree: true });
  }
});

onBeforeUnmount(() => {
  pfdPrimaryHostObserver?.disconnect();
});
</script>

<style scoped>
.phoenix-page {
  height: 100%;
  width: 100%;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  background-color: var(--pfd-workbench-surface, var(--el-bg-color, #fff));
  color: var(--pfd-workbench-text, var(--el-text-color-primary, #303133));
  overflow: hidden;
}

/* 顶部标题栏样式 */
.phoenix-header {
  height: 48px;
  background-color: var(--pfd-workbench-bg, var(--el-fill-color-light, #f5f7fa));
  border-bottom: 1px solid var(--pfd-workbench-border, var(--el-border-color, #e0e0e0));
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  flex-shrink: 0;
  z-index: 10;
}

.header-left {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
}

.page-title {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: var(--pfd-workbench-text, var(--el-text-color-primary, #303133));
  white-space: nowrap;
}

.header-center {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 20px;
  overflow-x: auto;
  scrollbar-width: none;
}

.header-center::-webkit-scrollbar {
  display: none;
}

.header-right {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 10px;
}

/* 主体容器样式 */
.phoenix-container {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  overflow: hidden;
  position: relative;
}

/* 左侧主内容区样式 */
.phoenix-main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  padding: 20px;
  overflow-y: auto;
  overflow-x: hidden;
  background-color: var(--pfd-workbench-surface, var(--el-bg-color, #fff));
  box-sizing: border-box;
}

/* 注意：不在此处添加通用的 grid/flex 布局修复规则
 * 原因：
 * 1. 避免干扰其他不需要处理的子元素
 * 2. 不同页面的布局结构不同，需要精确控制
 * 3. 各页面可以根据自己的布局结构添加特定的修复规则
 * 例如：ConfigManagement.vue 中的 .config-grid、.config-row 等
 */

/* 右侧属性面板样式 */
.phoenix-attributes {
  position: relative;
  background-color: var(--pfd-workbench-bg, var(--el-fill-color-light, #f5f5f5));
  border-left: 1px solid var(--pfd-workbench-border, var(--el-border-color, #e0e0e0));
  transition: width 0.3s ease, --el-aside-width 0.3s ease;
  overflow: hidden;
  flex-shrink: 0 !important; /* 防止被压缩 */
  flex-grow: 0 !important; /* 防止被拉伸 */
  height: 100%;
  max-height: 100%;
  --el-aside-width: v-bind('asideWidth');
  width: v-bind('asideWidth') !important; /* 直接设置宽度，确保优先级 */
  display: flex;
  flex-direction: column;
}

.attributes-content {
  padding: 20px;
  padding-left: 20px;
  flex: 1;
  min-height: 0;
  overflow-y: auto !important;
  overflow-x: auto !important;
  width: 100%;
  box-sizing: border-box;
  position: relative;
}

.attributes-content h2 {
  margin: 0 0 20px 0;
  font-size: 18px;
  font-weight: 500;
  color: var(--pfd-workbench-text, var(--el-text-color-primary, #303133));
}

.attributes-content h3 {
  margin: 0 0 10px 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--pfd-workbench-text, var(--el-text-color-primary, #303133));
}

.pfd-page-primary-content {
  box-sizing: border-box;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  min-height: 0;
  padding: 2px 0;
}

/* 收缩按钮样式 */
.attributes-toggle {
  position: absolute;
  top: 20px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background-color: var(--pfd-workbench-surface, var(--el-bg-color, #fff));
  border: 1px solid var(--pfd-workbench-border, var(--el-border-color, #e0e0e0));
  border-left: none;
  border-radius: 0 4px 4px 0;
  z-index: 100;
  transition: right 0.3s ease;
  box-shadow: 2px 0 4px rgba(0, 0, 0, 0.1);
}

.attributes-toggle:hover {
  background-color: var(--el-fill-color, #f0f0f0);
  border-color: #409eff;
}

/* 响应式设计：小屏幕时自动收缩属性面板 */
@media (max-width: 768px) {
  .phoenix-attributes {
    position: absolute;
    right: 0;
    top: 0;
    bottom: 0;
    z-index: 100;
    box-shadow: -2px 0 8px rgba(0, 0, 0, 0.15);
  }
  
  .phoenix-attributes[style*="width: 0"] {
    display: none;
  }
}
</style>
