import { ElMessage } from 'element-plus';
import { useOutputStore } from '../stores/outputStore';

/**
 * ElMessage 选项类型（从 ElMessage 方法参数推断）
 */
type MessageOptions = Parameters<typeof ElMessage.success>[1];

/**
 * 消息工具函数
 * 包装 ElMessage，同时输出到 output 面板
 */
export const message = {
  /**
   * 成功消息
   */
  success(message: string, options?: MessageOptions) {
    const outputStore = useOutputStore();
    outputStore.addOutput(message, 'success');
    return ElMessage.success(message, options);
  },

  /**
   * 错误消息
   */
  error(message: string, options?: MessageOptions) {
    const outputStore = useOutputStore();
    outputStore.addOutput(message, 'error');
    return ElMessage.error(message, options);
  },

  /**
   * 警告消息
   */
  warning(message: string, options?: MessageOptions) {
    const outputStore = useOutputStore();
    outputStore.addOutput(message, 'warning');
    return ElMessage.warning(message, options);
  },

  /**
   * 信息消息
   */
  info(message: string, options?: MessageOptions) {
    const outputStore = useOutputStore();
    outputStore.addOutput(message, 'info');
    return ElMessage.info(message, options);
  },
};

/**
 * 兼容性：导出 ElMessage 的其他方法（如 closeAll）
 */
export { ElMessage };

