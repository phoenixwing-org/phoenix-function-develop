<template>
  <el-card>
    <template #header>
      <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
        <span>操作日志</span>
        <el-button size="small" text @click="handleClear">
          <el-icon><Delete /></el-icon>
          清空
        </el-button>
      </div>
    </template>
    <el-scrollbar :height="height" ref="scrollbarRef">
      <div class="output-content" ref="outputRef">
        <div v-for="(line, index) in outputStore.outputLines" :key="index" :class="['output-line', `output-${line.type}`]">
          <span class="output-time">{{ line.time }}</span>
          <span class="output-message">{{ line.message }}</span>
        </div>
        <div v-if="outputStore.outputLines.length === 0" class="output-empty">暂无操作记录</div>
      </div>
    </el-scrollbar>
  </el-card>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { Delete } from '@element-plus/icons-vue';
import { useOutputStore } from '../stores/outputStore';

interface Props {
  height?: string;
  autoScroll?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  height: '300px',
  autoScroll: true,
});

const outputStore = useOutputStore();
const outputRef = ref<HTMLElement>();
const scrollbarRef = ref<any>();

// 自动滚动到底部
const scrollToBottom = () => {
  if (!props.autoScroll) return;
  nextTick(() => {
    if (scrollbarRef.value) {
      const scrollbarWrap = scrollbarRef.value.$el?.querySelector('.el-scrollbar__wrap') as HTMLElement;
      if (scrollbarWrap) {
        scrollbarWrap.scrollTop = scrollbarWrap.scrollHeight;
      }
    }
  });
};

// 监听输出变化，自动滚动
watch(
  () => outputStore.outputLines.length,
  () => {
    scrollToBottom();
  }
);

// 清空输出
const handleClear = () => {
  outputStore.clearOutput();
};
</script>

<style scoped>
.output-content {
  padding: 10px;
  font-family: 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.6;
}

.output-line {
  margin-bottom: 8px;
  word-break: break-all;
  white-space: pre-wrap;
}

.output-time {
  color: #909399;
  margin-right: 10px;
  font-size: 12px;
}

.output-success .output-message {
  color: #67c23a;
}

.output-error .output-message {
  color: #f56c6c;
}

.output-warning .output-message {
  color: #e6a23c;
}

.output-info .output-message {
  color: #409eff;
}

.output-empty {
  color: #909399;
  text-align: center;
  padding: 20px;
  font-style: italic;
}
</style>

