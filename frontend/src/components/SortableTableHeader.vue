<template>
  <div 
    class="sortable-table-header" 
    :class="{
      'dragging': dragging,
      'drag-over': dragOver,
      'fixed-column': fixed,
      'sortable': sortable
    }"
    :draggable="draggable"
    @dragstart="handleDragStart"
    @dragover="handleDragOver"
    @drop="handleDrop"
    @dragend="handleDragEnd"
    @dragleave="handleDragLeave"
    @click="handleClick"
  >
    <span class="header-label">{{ label }}</span>
    <span v-if="sortable" class="sort-icons">
      <!-- 升序：只显示上箭头 -->
      <el-icon 
        v-if="sortOrder === 'ascending'"
        class="sort-icon active"
      >
        <ArrowUp />
      </el-icon>
      <!-- 降序：只显示下箭头 -->
      <el-icon 
        v-else-if="sortOrder === 'descending'"
        class="sort-icon active"
      >
        <ArrowDown />
      </el-icon>
      <!-- 无排序：显示两个灰色箭头 -->
      <template v-else>
        <el-icon class="sort-icon">
          <ArrowUp />
        </el-icon>
        <el-icon class="sort-icon">
          <ArrowDown />
        </el-icon>
      </template>
    </span>
  </div>
</template>

<script setup lang="ts">
import { ArrowUp, ArrowDown } from '@element-plus/icons-vue';

interface Props {
  label: string;
  sortable?: boolean;
  sortOrder?: 'ascending' | 'descending' | null;
  draggable?: boolean;
  dragging?: boolean;
  dragOver?: boolean;
  fixed?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  sortable: false,
  sortOrder: null,
  draggable: true,
  dragging: false,
  dragOver: false,
  fixed: false,
});

const emit = defineEmits<{
  'sort': [order: 'ascending' | 'descending' | null];
  'dragstart': [event: DragEvent];
  'dragover': [event: DragEvent];
  'drop': [event: DragEvent];
  'dragend': [event: DragEvent];
  'dragleave': [event: DragEvent];
}>();

const handleClick = () => {
  if (!props.sortable) return;
  
  // 切换排序：null -> ascending -> descending -> null
  let newOrder: 'ascending' | 'descending' | null = null;
  if (props.sortOrder === null) {
    newOrder = 'ascending';
  } else if (props.sortOrder === 'ascending') {
    newOrder = 'descending';
  } else {
    newOrder = null;
  }
  
  emit('sort', newOrder);
};

const handleDragStart = (event: DragEvent) => {
  emit('dragstart', event);
};

const handleDragOver = (event: DragEvent) => {
  emit('dragover', event);
};

const handleDrop = (event: DragEvent) => {
  emit('drop', event);
};

const handleDragEnd = (event: DragEvent) => {
  emit('dragend', event);
};

const handleDragLeave = (event: DragEvent) => {
  emit('dragleave', event);
};
</script>

<style scoped>
.sortable-table-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: move;
  user-select: none;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;
  position: relative;
}

.sortable-table-header:hover {
  background-color: #f5f7fa;
}

.sortable-table-header.sortable {
  cursor: pointer;
}

.sortable-table-header.sortable:hover {
  background-color: #ecf5ff;
}

.sortable-table-header.dragging {
  opacity: 0.5;
  background-color: #e4e7ed;
}

.sortable-table-header.drag-over {
  background-color: #e3f2fd;
  border: 2px dashed #409eff;
}

.sortable-table-header.fixed-column {
  cursor: default;
}

.sortable-table-header.fixed-column:hover {
  background-color: transparent;
}

.header-label {
  flex: 1;
  text-align: center;
}

.sort-icons {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  flex-shrink: 0;
  margin-left: 4px;
}

.sort-icon {
  font-size: 12px;
  color: #c0c4cc;
  transition: color 0.2s;
  line-height: 1;
}

.sort-icon.active {
  color: #409eff;
}

.sortable-table-header.sortable:hover .sort-icon {
  color: #909399;
}
</style>

