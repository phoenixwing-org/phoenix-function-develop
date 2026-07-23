<template>
  <PhoenixPage title="用户列表" pfd-primary-id="users" config-key="user-list">

    <template #titleCenter>
      <!-- 搜索栏 -->
      <el-input v-model="searchKeyword" placeholder="搜索用户名或真实姓名" style="width: 300px; margin-right: 10px;" clearable
        @input="handleSearch">
        <template #prefix>
          <el-icon>
            <Search />
          </el-icon>
        </template>
      </el-input>
      <el-select v-model="filters.role" placeholder="角色" clearable style="width: 150px; margin-right: 10px;"
        @change="handleFilter">
        <el-option label="管理员" value="admin" />
        <el-option label="编辑者" value="editor" />
        <el-option label="查看者" value="viewer" />
        <el-option label="待审批" value="pending" />
      </el-select>
      <el-select v-model="filters.status" placeholder="状态" clearable style="width: 150px; margin-right: 10px;"
        @change="handleFilter">
        <el-option label="激活" value="active" />
        <el-option label="待审批" value="pending" />
        <el-option label="禁用" value="disabled" />
        <el-option label="已删除" value="deleted" />
      </el-select>
    </template>

    <template #titleActions>
      <el-button type="primary" @click="handleCreate" v-if="hasPermission('users.create')">
        <el-icon>
          <Plus />
        </el-icon>
        创建用户
      </el-button>
      <RefreshButton @click="handleRefresh" :loading="loading" />
    </template>

    <!-- 主体内容 -->
    <template #main>
      <!-- 表格容器 -->
      <div class="table-container">
        <el-table :data="filteredUsers" style="width: 100%;" :height="tableHeight" v-loading="loading" border stripe>
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="username" label="用户名" width="150" />
          <el-table-column prop="realName" label="真实姓名" width="120" />
          <el-table-column prop="role" label="角色" width="120">
            <template #default="{ row }">
              <el-tag :type="getRoleTagType(row.role)">{{ getRoleName(row.role) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="120">
            <template #default="{ row }">
              <el-tag :type="getStatusTagType(row.status)">{{ getStatusName(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="email" label="邮箱" width="180" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.email || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="phone" label="电话" width="130" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.phone || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="department" label="部门" width="120" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.department || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="position" label="职位" width="120" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.position || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="lastLoginAt" label="最后登录时间" width="180">
            <template #default="{ row }">
              {{ row.lastLoginAt ? formatDateUtil(row.lastLoginAt) : '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="loginCount" label="登录次数" width="100" align="center">
            <template #default="{ row }">
              {{ row.loginCount ?? '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="createdAt" label="创建时间" width="180">
            <template #default="{ row }">
              {{ formatDateUtil(row.createdAt) }}
            </template>
          </el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" width="180">
            <template #default="{ row }">
              {{ formatDateUtil(row.updatedAt) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="300" fixed="right"
            v-if="hasAnyPermission(['users.update', 'users.approve', 'users.resetPassword', 'users.delete'])">
            <template #default="{ row }">
              <!-- 已删除的用户只显示恢复按钮 -->
              <template v-if="row.status === 'deleted'">
                <el-button v-if="hasPermission('users.update')" type="success" size="small" @click="handleRestore(row)">
                  恢复
                </el-button>
              </template>
              <!-- 未删除的用户显示正常操作按钮 -->
              <template v-else>
                <el-button v-if="hasPermission('users.approve') && row.status === 'pending'" type="success" size="small"
                  @click="handleApprove(row)">
                  审批
                </el-button>
                <el-button v-if="hasPermission('users.update')" type="primary" size="small" @click="handleEdit(row)">
                  编辑
                </el-button>
                <el-button v-if="hasPermission('users.resetPassword')" type="warning" size="small"
                  @click="handleResetPassword(row)">
                  重置密码
                </el-button>
                <el-button v-if="hasPermission('users.delete')" type="danger" size="small" @click="handleDelete(row)">
                  删除
                </el-button>
              </template>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页栏 -->
      <div class="pagination-container">
        <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize"
          :total="pagination.total" :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper"
          @size-change="handlePageChange" @current-change="handlePageChange" />
      </div>

      <!-- 创建/编辑用户对话框 -->
      <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px" @close="handleDialogClose">
        <el-form :model="userForm" :rules="userFormRules" ref="userFormRef" label-width="100px">
          <el-form-item label="用户名" prop="username">
            <el-input v-model="userForm.username" :disabled="isEdit" placeholder="请输入用户名" />
          </el-form-item>
          <el-form-item label="真实姓名" prop="realName">
            <el-input v-model="userForm.realName" placeholder="请输入真实姓名" />
          </el-form-item>
          <el-form-item label="密码" prop="password" v-if="!isEdit">
            <el-input v-model="userForm.password" type="password" placeholder="请输入密码" show-password />
          </el-form-item>
          <el-form-item label="角色" prop="role">
            <el-select v-model="userForm.role" placeholder="请选择角色">
              <el-option label="管理员" value="admin" />
              <el-option label="编辑者" value="editor" />
              <el-option label="查看者" value="viewer" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="userForm.status" placeholder="请选择状态">
              <el-option label="激活" value="active" />
              <el-option label="待审批" value="pending" />
              <el-option label="禁用" value="disabled" />
            </el-select>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit" :loading="submitting">确定</el-button>
        </template>
      </el-dialog>

      <!-- 审批对话框 -->
      <el-dialog v-model="approveDialogVisible" title="审批用户" width="400px">
        <el-form label-width="100px">
          <el-form-item label="用户名">
            <span>{{ currentUser?.username }}</span>
          </el-form-item>
          <el-form-item label="真实姓名">
            <span>{{ currentUser?.realName }}</span>
          </el-form-item>
          <el-form-item label="角色" required>
            <el-select v-model="approveRole" placeholder="请选择角色">
              <el-option label="管理员" value="admin" />
              <el-option label="编辑者" value="editor" />
              <el-option label="查看者" value="viewer" />
            </el-select>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="approveDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleApproveSubmit" :loading="submitting">确定</el-button>
        </template>
      </el-dialog>

      <!-- 重置密码对话框 -->
      <el-dialog v-model="resetPasswordDialogVisible" title="重置密码" width="400px">
        <el-form :model="passwordForm" :rules="passwordFormRules" ref="passwordFormRef" label-width="100px">
          <el-form-item label="用户名">
            <span>{{ currentUser?.username }}</span>
          </el-form-item>
          <el-form-item label="新密码" prop="password">
            <el-input v-model="passwordForm.password" type="password" placeholder="请输入新密码" show-password />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="resetPasswordDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleResetPasswordSubmit" :loading="submitting">确定</el-button>
        </template>
      </el-dialog>
    </template>

    <!-- 属性栏内容 -->
    <template #attributes>
      <el-collapse v-model="activeAttributeSections" class="attributes-collapse">
        <!-- 统计信息 -->
        <el-collapse-item name="stats" title="统计信息">
          <div class="stats-content">
            <div class="stat-item">
              <div class="stat-label">总用户数</div>
              <div class="stat-value">{{ users.length }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">激活用户</div>
              <div class="stat-value">{{ activeUsersCount }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">待审批</div>
              <div class="stat-value">{{ pendingUsersCount }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">已禁用</div>
              <div class="stat-value">{{ disabledUsersCount }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">管理员</div>
              <div class="stat-value">{{ adminUsersCount }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">编辑者</div>
              <div class="stat-value">{{ editorUsersCount }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">查看者</div>
              <div class="stat-value">{{ viewerUsersCount }}</div>
            </div>
          </div>
        </el-collapse-item>
        
        <el-divider />
        <!-- 当前筛选 -->
        <el-collapse-item name="filters" title="当前筛选">
          <div class="filters-content">
            <div class="filter-item" v-if="searchKeyword">
              <span class="filter-label">搜索关键词：</span>
              <el-tag size="small" closable @close="searchKeyword = ''; handleSearch()">
                {{ searchKeyword }}
              </el-tag>
            </div>
            <div class="filter-item" v-if="filters.role">
              <span class="filter-label">角色：</span>
              <el-tag size="small" closable @close="filters.role = ''; handleFilter()">
                {{ getRoleName(filters.role) }}
              </el-tag>
            </div>
            <div class="filter-item" v-if="filters.status">
              <span class="filter-label">状态：</span>
              <el-tag size="small" closable @close="filters.status = ''; handleFilter()">
                {{ getStatusName(filters.status) }}
              </el-tag>
            </div>
            <div v-if="!searchKeyword && !filters.role && !filters.status" class="no-filter">
              暂无筛选条件
            </div>
          </div>
        </el-collapse-item>
      </el-collapse>
    </template>
  </PhoenixPage>
</template>

<script setup lang="ts">
import { Plus, Search } from '@element-plus/icons-vue';
import PhoenixPage from '../components/PhoenixPage.vue';
import RefreshButton from '../components/RefreshButton.vue';
import { useUserList } from './UserList';

const {
  // 状态
  users,
  loading,
  submitting,
  dialogVisible,
  approveDialogVisible,
  resetPasswordDialogVisible,
  isEdit,
  currentUser,
  approveRole,
  userFormRef,
  passwordFormRef,
  searchKeyword,
  filters,
  tableHeight,
  pagination,
  userForm,
  passwordForm,
  userFormRules,
  passwordFormRules,
  dialogTitle,
  activeAttributeSections,
  // 计算属性
  activeUsersCount,
  pendingUsersCount,
  disabledUsersCount,
  adminUsersCount,
  editorUsersCount,
  viewerUsersCount,
  filteredUsers,
  // 方法
  handleRefresh,
  handleSearch,
  handleFilter,
  handlePageChange,
  handleCreate,
  handleEdit,
  handleSubmit,
  handleDialogClose,
  handleApprove,
  handleApproveSubmit,
  handleResetPassword,
  handleResetPasswordSubmit,
  handleDelete,
  handleRestore,
  getRoleName,
  getRoleTagType,
  getStatusName,
  getStatusTagType,
  formatDateUtil,
  hasPermission,
  hasAnyPermission,
} = useUserList();
</script>

<style scoped>
@import './UserList.css';
</style>
