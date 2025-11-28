<template>
  <PhoenixPage title="权限点管理">
    <template #main>
      <div class="permission-management">
        <div class="toolbar">
          <el-button type="primary" :loading="syncing" @click="handleSync">
            同步权限点
          </el-button>
          <span class="hint">（仅管理员可见，用于从后端代码注册表同步到数据库）</span>
        </div>

        <el-table
          v-loading="loading"
          :data="permissions"
          border
          stripe
          style="width: 100%;"
        >
          <el-table-column prop="code" label="权限代码" width="220" />
          <el-table-column prop="module" label="模块" width="120" />
          <el-table-column prop="action" label="动作" width="160" />
          <el-table-column prop="name" label="名称" width="220" />
          <el-table-column prop="description" label="说明" min-width="260" show-overflow-tooltip />
          <el-table-column prop="category" label="分类" width="120" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.category || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="priority" label="优先级" width="100" align="center">
            <template #default="{ row }">
              {{ row.priority ?? '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="version" label="版本" width="100" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.version || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="tags" label="标签" width="150" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag v-if="row.tags" size="small" style="margin-right: 4px;">{{ row.tags }}</el-tag>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column prop="createdAt" label="创建时间" width="180">
            <template #default="{ row }">
              {{ row.createdAt ? formatDate(row.createdAt) : '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="createdBy" label="创建人" width="120" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.createdBy || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="enabled" label="启用" width="100">
            <template #default="{ row }">
              <el-tag :type="row.enabled ? 'success' : 'info'">
                {{ row.enabled ? '是' : '否' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="updatedAt" label="最后更新时间" width="200">
            <template #default="{ row }">
              {{ formatDate(row.updatedAt) }}
            </template>
          </el-table-column>
        </el-table>
      </div>
    </template>
  </PhoenixPage>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { message } from '../utils/message';
import PhoenixPage from '../components/PhoenixPage.vue';
import { systemApi, type PermissionItem } from '../api/system';

const permissions = ref<PermissionItem[]>([]);
const loading = ref(false);
const syncing = ref(false);

const loadPermissions = async () => {
  loading.value = true;
  try {
    const res = await systemApi.getPermissions();
    if (res.data.code === 200 && Array.isArray(res.data.data)) {
      permissions.value = res.data.data;
    } else {
      message.error(res.data.message || '获取权限点列表失败');
    }
  } catch (error: any) {
    message.error(error.response?.data?.message || '获取权限点列表失败');
  } finally {
    loading.value = false;
  }
};

const handleSync = async () => {
  syncing.value = true;
  try {
    const res = await systemApi.syncPermissions();
    if (res.data.code === 200) {
      message.success(res.data.message || '同步权限点成功');
      await loadPermissions();
    } else {
      message.error(res.data.message || '同步权限点失败');
    }
  } catch (error: any) {
    message.error(error.response?.data?.message || '同步权限点失败');
  } finally {
    syncing.value = false;
  }
};

const formatDate = (date: string) => {
  if (!date) return '-';
  return new Date(date).toLocaleString('zh-CN');
};

onMounted(() => {
  loadPermissions();
});
</script>

<style scoped>
.permission-management {
  padding: 20px;
}

.toolbar {
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.hint {
  font-size: 12px;
  color: #999;
}
</style>


