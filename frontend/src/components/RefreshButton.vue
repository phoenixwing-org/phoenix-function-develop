<template>
  <el-button 
    v-if="shouldShow"
    type="default" 
    size="small" 
    @click="handleClick" 
    :loading="loading"
    :title="title || '刷新'"
  >
    <el-icon>
      <Refresh />
    </el-icon>
    {{ text || '刷新' }}
  </el-button>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Refresh } from '@element-plus/icons-vue';
import { hasPermission } from '../utils/permission';
import type { PermissionCode } from '../types/permissions';

interface Props {
  /** 按钮文本 */
  text?: string;
  /** 按钮标题（tooltip） */
  title?: string;
  /** 是否显示加载状态 */
  loading?: boolean;
  /** 权限代码（如果提供，则检查权限） */
  permission?: PermissionCode | string;
  /** 是否显示权限检查（默认 true） */
  showPermission?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  text: '刷新',
  title: '刷新',
  loading: false,
  showPermission: true,
});

const emit = defineEmits<{
  click: [];
}>();

// 计算是否应该显示按钮
const shouldShow = computed(() => {
  if (!props.showPermission) return true;
  if (!props.permission) return true;
  return hasPermission(props.permission);
});

const handleClick = () => {
  emit('click');
};
</script>

