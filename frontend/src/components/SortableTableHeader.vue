<template>
  <div class="sortable-table-header" :class="{
    'dragging': dragging,
    'drag-over': dragOver,
    'fixed-column': fixed,
    'sortable': sortable
  }" :draggable="draggable" @dragstart="handleDragStart" @dragover="handleDragOver" @drop="handleDrop"
    @dragend="handleDragEnd" @dragleave="handleDragLeave" @click="handleClick">
    <span class="header-label">{{ label }}</span>
    <span v-if="sortable" class="sort-indicator">
      <!-- 文字版本：显示排序文字 -->
      <span v-if="showTextSort" class="sort-text">
        <span v-if="sortOrder === 'ascending'" class="sort-text-active">升序</span>
        <span v-else-if="sortOrder === 'descending'" class="sort-text-active">降序</span>
        <span v-else class="sort-text-placeholder">排序</span>
      </span>
      <!-- 图标版本：显示 Element Plus 排序图标 -->
      <span v-else class="sort-icons">
        <!-- 升序：显示 SortUp 图标 -->
        <el-icon v-if="sortOrder === 'ascending'" class="sort-icon active">
          <SortUp />
        </el-icon>
        <!-- 降序：显示 SortDown 图标 -->
        <el-icon v-else-if="sortOrder === 'descending'" class="sort-icon active">
          <SortDown />
        </el-icon>
        <!-- 无排序：显示 Sort 图标 -->
        <el-icon v-else class="sort-icon">
          <Sort />
        </el-icon>
      </span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { Sort, SortUp, SortDown } from '@element-plus/icons-vue';

interface Props {
  label: string;
  sortable?: boolean;
  sortOrder?: 'ascending' | 'descending' | null;
  draggable?: boolean;
  dragging?: boolean;
  dragOver?: boolean;
  fixed?: boolean;
  showTextSort?: boolean; // 是否显示文字版本的排序（默认 false，显示图标）
}

const props = withDefaults(defineProps<Props>(), {
  sortable: false,
  sortOrder: null,
  draggable: true,
  dragging: false,
  dragOver: false,
  fixed: false,
  showTextSort: false,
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

.sort-indicator {
  flex-shrink: 0;
  margin-left: 4px;
}

.sort-icons {
  display: flex;
  align-items: center;
  justify-content: center;
}

.sort-icon {
  font-size: 14px;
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

.sort-text {
  font-size: 12px;
  color: #c0c4cc;
  transition: color 0.2s;
  white-space: nowrap;
}

.sort-text-active {
  color: #409eff;
  font-weight: 500;
}

.sort-text-placeholder {
  color: #c0c4cc;
}

.sortable-table-header.sortable:hover .sort-text-placeholder {
  color: #909399;
}
</style>
