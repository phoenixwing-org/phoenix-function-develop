<template>
  <PhoenixPage title="权限点管理" pfd-primary-id="permissions">
    <template #titleCenter>
      <span class="hint">（仅管理员可见，用于从后端代码注册表同步到数据库）</span>
    </template>

    <template #titleActions>
      <el-button type="primary" :loading="syncing" @click="handleSync">
        同步权限点
      </el-button>
      <!-- <RefreshButton @click="handleRefresh" :loading="loading" /> -->
    </template>

    <!-- 主体内容 -->
    <template #main>
      <!-- 表格容器 -->
      <el-table v-loading="loading" :data="permissions" border stripe style="width: 100%;">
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
    </template>

    <!-- 属性栏内容 -->
    <template #attributes>
      <el-collapse v-model="activeAttributeSections" class="attributes-collapse">
        <!-- 统计信息 -->
        <el-collapse-item name="stats" title="统计信息">
          <div class="stats-content">
            <div class="stat-item">
              <div class="stat-label">总权限点数</div>
              <div class="stat-value">{{ permissions.length }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">已启用</div>
              <div class="stat-value">{{ enabledCount }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">已禁用</div>
              <div class="stat-value">{{ disabledCount }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">模块数</div>
              <div class="stat-value">{{ moduleCount }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">动作类型数</div>
              <div class="stat-value">{{ actionTypeCount }}</div>
            </div>
          </div>
        </el-collapse-item>
        <el-divider />
        <!-- 模块统计 -->
        <el-collapse-item name="modules" title="模块统计">
          <div class="stats-content">
            <div v-for="(count, module) in moduleStats" :key="module" class="stat-item">
              <div class="stat-label">{{ module }}</div>
              <div class="stat-value">{{ count }}</div>
            </div>
            <div v-if="Object.keys(moduleStats).length === 0" class="no-filter">
              暂无数据
            </div>
          </div>
        </el-collapse-item>
        <el-divider />
        <!-- 动作统计 -->
        <el-collapse-item name="actions" title="动作统计">
          <div class="stats-content">
            <div v-for="(count, action) in actionStats" :key="action" class="stat-item">
              <div class="stat-label">{{ action }}</div>
              <div class="stat-value">{{ count }}</div>
            </div>
            <div v-if="Object.keys(actionStats).length === 0" class="no-filter">
              暂无数据
            </div>
          </div>
        </el-collapse-item>
      </el-collapse>
    </template>
  </PhoenixPage>
</template>

<script setup lang="ts">
import PhoenixPage from '../components/PhoenixPage.vue';
import { usePermissionManagement } from './PermissionManagementView';

const {
  permissions,
  loading,
  syncing,
  activeAttributeSections,
  enabledCount,
  disabledCount,
  moduleCount,
  actionTypeCount,
  moduleStats,
  actionStats,
  handleSync,
  formatDate,
} = usePermissionManagement();
</script>

<style scoped>
@import './PermissionManagementView.css';
</style>
