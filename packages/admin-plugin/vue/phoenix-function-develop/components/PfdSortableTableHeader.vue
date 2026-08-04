<template>
  <div class="pfd-sortable-table-header" :class="{ sortable, dragging, 'drag-over': dragOver, 'fixed-column': fixed }" :draggable="draggable" @click="toggle" @dragstart="emit('dragstart', $event)" @dragover="emit('dragover', $event)" @drop="emit('drop', $event)" @dragend="emit('dragend', $event)" @dragleave="emit('dragleave', $event)">
    <span>{{ label }}</span>
    <span v-if="sortable" class="indicator">{{ sortOrder === 'ascending' ? '↑' : sortOrder === 'descending' ? '↓' : '↕' }}</span>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{ label: string; sortable?: boolean; sortOrder?: 'ascending' | 'descending' | null; draggable?: boolean; dragging?: boolean; dragOver?: boolean; fixed?: boolean }>(), { sortable: false, sortOrder: null, draggable: true, dragging: false, dragOver: false, fixed: false });
const emit = defineEmits<{ sort: [order: 'ascending' | 'descending' | null]; dragstart: [event: DragEvent]; dragover: [event: DragEvent]; drop: [event: DragEvent]; dragend: [event: DragEvent]; dragleave: [event: DragEvent] }>();
function toggle() {
  if (!props.sortable) return;
  emit('sort', props.sortOrder === null ? 'ascending' : props.sortOrder === 'ascending' ? 'descending' : null);
}
</script>

<style scoped>
.pfd-sortable-table-header { display: flex; justify-content: center; align-items: center; gap: 6px; padding: 4px 8px; border-radius: 4px; user-select: none; cursor: move; }
.pfd-sortable-table-header.sortable { cursor: pointer; }
.pfd-sortable-table-header.sortable:hover { background: var(--el-color-primary-light-9); }
.pfd-sortable-table-header.drag-over { border: 2px dashed var(--el-color-primary); background: var(--el-fill-color-light); }
.pfd-sortable-table-header.dragging { opacity: .5; }
.indicator { color: var(--el-color-primary); }
</style>
