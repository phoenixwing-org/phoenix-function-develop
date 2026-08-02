<template>
  <el-button type="default" size="small" :loading="loading" :title="title || '刷新'" @click="emit('click')">
    <el-icon><Refresh /></el-icon>{{ text || '刷新' }}
  </el-button>
</template>

<script setup lang="ts">
import { Refresh } from '@element-plus/icons-vue';

withDefaults(defineProps<{ text?: string; title?: string; loading?: boolean; permission?: string }>(), {
  text: '刷新',
  title: '刷新',
  loading: false,
  permission: '',
});

const emit = defineEmits<{ click: [] }>();
</script>
