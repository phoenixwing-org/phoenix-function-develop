import { defineStore } from 'pinia';
import { ref } from 'vue';

export interface OutputLine {
  time: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

export const useOutputStore = defineStore('output', () => {
  const outputLines = ref<OutputLine[]>([]);
  const maxLines = ref(1000); // 最大保留行数

  /**
   * 添加输出信息
   */
  const addOutput = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    const now = new Date();
    const time = now.toLocaleTimeString('zh-CN');
    outputLines.value.push({ time, type, message });
    
    // 如果超过最大行数，删除最旧的行
    if (outputLines.value.length > maxLines.value) {
      outputLines.value.shift();
    }
  };

  /**
   * 清空输出
   */
  const clearOutput = () => {
    outputLines.value = [];
  };

  /**
   * 设置最大行数
   */
  const setMaxLines = (max: number) => {
    maxLines.value = max;
  };

  return {
    outputLines,
    maxLines,
    addOutput,
    clearOutput,
    setMaxLines,
  };
});

