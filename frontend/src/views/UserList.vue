<template>
  <PhoenixPage title="用户列表">
    <template #titleActions>
      <el-button type="default" size="small" @click="handleRefresh" title="刷新">
        <el-icon>
          <Refresh />
        </el-icon>
        刷新
      </el-button>
      <el-button type="primary" @click="handleCreate" v-if="hasPermission('users.create')">
        <el-icon>
          <Plus />
        </el-icon>
        创建用户
      </el-button>
    </template>

    <template #main>
      <div class="user-list">
        <!-- 搜索栏 -->
        <div class="search-bar">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索用户名或真实姓名"
            style="width: 300px; margin-right: 10px;"
            clearable
            @input="handleSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-select
            v-model="filters.role"
            placeholder="角色"
            clearable
            style="width: 150px; margin-right: 10px;"
            @change="handleFilter"
          >
            <el-option label="管理员" value="admin" />
            <el-option label="编辑者" value="editor" />
            <el-option label="查看者" value="viewer" />
            <el-option label="待审批" value="pending" />
          </el-select>
          <el-select
            v-model="filters.status"
            placeholder="状态"
            clearable
            style="width: 150px; margin-right: 10px;"
            @change="handleFilter"
          >
            <el-option label="激活" value="active" />
            <el-option label="待审批" value="pending" />
            <el-option label="禁用" value="disabled" />
            <el-option label="已删除" value="deleted" />
          </el-select>
        </div>

        <!-- 表格容器 -->
        <div class="table-container">
          <el-table
            :data="filteredUsers"
            style="width: 100%;"
            :height="tableHeight"
            v-loading="loading"
            border
            stripe
          >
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
            <el-table-column prop="createdAt" label="创建时间" width="180">
              <template #default="{ row }">
                {{ formatDate(row.createdAt) }}
              </template>
            </el-table-column>
            <el-table-column prop="updatedAt" label="更新时间" width="180">
              <template #default="{ row }">
                {{ formatDate(row.updatedAt) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="300" fixed="right" v-if="hasAnyPermission(['users.update', 'users.approve', 'users.resetPassword', 'users.delete'])">
              <template #default="{ row }">
                <!-- 已删除的用户只显示恢复按钮 -->
                <template v-if="row.status === 'deleted'">
                  <el-button
                    v-if="hasPermission('users.update')"
                    type="success"
                    size="small"
                    @click="handleRestore(row)"
                  >
                    恢复
                  </el-button>
                </template>
                <!-- 未删除的用户显示正常操作按钮 -->
                <template v-else>
                  <el-button
                    v-if="hasPermission('users.approve') && row.status === 'pending'"
                    type="success"
                    size="small"
                    @click="handleApprove(row)"
                  >
                    审批
                  </el-button>
                  <el-button
                    v-if="hasPermission('users.update')"
                    type="primary"
                    size="small"
                    @click="handleEdit(row)"
                  >
                    编辑
                  </el-button>
                  <el-button
                    v-if="hasPermission('users.resetPassword')"
                    type="warning"
                    size="small"
                    @click="handleResetPassword(row)"
                  >
                    重置密码
                  </el-button>
                  <el-button
                    v-if="hasPermission('users.delete')"
                    type="danger"
                    size="small"
                    @click="handleDelete(row)"
                  >
                    删除
                  </el-button>
                </template>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 分页栏 -->
        <div class="pagination-container">
          <el-pagination
            v-model:current-page="pagination.page"
            v-model:page-size="pagination.pageSize"
            :total="pagination.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handlePageChange"
            @current-change="handlePageChange"
          />
        </div>
      </div>

      <!-- 创建/编辑用户对话框 -->
      <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="500px"
        @close="handleDialogClose"
      >
        <el-form
          :model="userForm"
          :rules="userFormRules"
          ref="userFormRef"
          label-width="100px"
        >
          <el-form-item label="用户名" prop="username">
            <el-input
              v-model="userForm.username"
              :disabled="isEdit"
              placeholder="请输入用户名"
            />
          </el-form-item>
          <el-form-item label="真实姓名" prop="realName">
            <el-input
              v-model="userForm.realName"
              placeholder="请输入真实姓名"
            />
          </el-form-item>
          <el-form-item label="密码" prop="password" v-if="!isEdit">
            <el-input
              v-model="userForm.password"
              type="password"
              placeholder="请输入密码"
              show-password
            />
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
      <el-dialog
        v-model="approveDialogVisible"
        title="审批用户"
        width="400px"
      >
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
      <el-dialog
        v-model="resetPasswordDialogVisible"
        title="重置密码"
        width="400px"
      >
        <el-form
          :model="passwordForm"
          :rules="passwordFormRules"
          ref="passwordFormRef"
          label-width="100px"
        >
          <el-form-item label="用户名">
            <span>{{ currentUser?.username }}</span>
          </el-form-item>
          <el-form-item label="新密码" prop="password">
            <el-input
              v-model="passwordForm.password"
              type="password"
              placeholder="请输入新密码"
              show-password
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="resetPasswordDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleResetPasswordSubmit" :loading="submitting">确定</el-button>
        </template>
      </el-dialog>
    </template>
  </PhoenixPage>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { message } from '../utils/message';
import { Plus, Refresh, Search } from '@element-plus/icons-vue';
import PhoenixPage from '../components/PhoenixPage.vue';
import { userApi, type User } from '../api/user.ts';
import { useAuthStore } from '../stores/authStore';
import { hasPermission, hasAnyPermission } from '../utils/permission';

const authStore = useAuthStore();
const users = ref<User[]>([]);
const loading = ref(false);
const submitting = ref(false);
const dialogVisible = ref(false);
const approveDialogVisible = ref(false);
const resetPasswordDialogVisible = ref(false);
const isEdit = ref(false);
const currentUser = ref<User | null>(null);
const approveRole = ref('editor');
const userFormRef = ref<FormInstance>();
const passwordFormRef = ref<FormInstance>();

const searchKeyword = ref('');
const filters = reactive({
  role: '',
  status: '',
});

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
});

// 表格高度
const windowHeight = ref(window.innerHeight);
const tableHeight = computed(() => {
  return windowHeight.value - 200; // 减去搜索栏、分页栏等高度
});

const userForm = reactive({
  username: '',
  realName: '',
  password: '',
  role: 'viewer',
  status: 'active',
});

const passwordForm = reactive({
  password: '',
});

const userFormRules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 1, max: 100, message: '用户名长度在1到100个字符', trigger: 'blur' },
  ],
  realName: [
    { required: true, message: '请输入真实姓名', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6个字符', trigger: 'blur' },
  ],
  role: [
    { required: true, message: '请选择角色', trigger: 'change' },
  ],
  status: [
    { required: true, message: '请选择状态', trigger: 'change' },
  ],
};

const passwordFormRules: FormRules = {
  password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6个字符', trigger: 'blur' },
  ],
};

const dialogTitle = computed(() => (isEdit.value ? '编辑用户' : '创建用户'));

// 过滤后的用户列表
const filteredUsers = computed(() => {
  let result = users.value;

  // 搜索过滤
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    result = result.filter(
      (user: User) =>
        user.username.toLowerCase().includes(keyword) ||
        user.realName.toLowerCase().includes(keyword)
    );
  }

      // 角色过滤
      if (filters.role) {
        result = result.filter((user: User) => user.role === filters.role);
      }

      // 状态过滤
      if (filters.status) {
        result = result.filter((user: User) => user.status === filters.status);
      }

  // 分页
  pagination.total = result.length;
  const start = (pagination.page - 1) * pagination.pageSize;
  const end = start + pagination.pageSize;
  return result.slice(start, end);
});

// 加载用户列表
const loadUsers = async () => {
  loading.value = true;
  try {
    const res = await userApi.getUserList();
    if (res.data.code === 200 && res.data.data) {
      users.value = res.data.data;
    } else {
      message.error(res.data.message || '获取用户列表失败');
    }
  } catch (error: any) {
    message.error(error.response?.data?.message || '获取用户列表失败');
  } finally {
    loading.value = false;
  }
};

// 刷新
const handleRefresh = () => {
  loadUsers();
};

// 搜索
const handleSearch = () => {
  pagination.page = 1;
};

// 过滤
const handleFilter = () => {
  pagination.page = 1;
};

// 分页变化
const handlePageChange = () => {
  // 分页逻辑已在 computed 中处理
};

// 创建用户
const handleCreate = () => {
  isEdit.value = false;
  Object.assign(userForm, {
    username: '',
    realName: '',
    password: '',
    role: 'viewer',
    status: 'active',
  });
  dialogVisible.value = true;
};

// 编辑用户
const handleEdit = (row: User) => {
  isEdit.value = true;
  currentUser.value = row;
  Object.assign(userForm, {
    username: row.username,
    realName: row.realName,
    role: row.role,
    status: row.status,
  });
  dialogVisible.value = true;
};

// 提交表单
const handleSubmit = async () => {
  if (!userFormRef.value) return;

  await userFormRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true;
      try {
        if (isEdit.value && currentUser.value) {
          // 更新用户
          const res = await userApi.updateUser(currentUser.value.id, {
            realName: userForm.realName,
            role: userForm.role,
            status: userForm.status,
          });
          if (res.data.code === 200) {
            message.success('更新成功');
            dialogVisible.value = false;
            loadUsers();
          } else {
            message.error(res.data.message || '更新失败');
          }
        } else {
          // 创建用户
          const res = await userApi.createUser({
            username: userForm.username,
            realName: userForm.realName,
            password: userForm.password,
            role: userForm.role,
            status: userForm.status,
          });
          if (res.data.code === 200) {
            message.success('创建成功');
            dialogVisible.value = false;
            loadUsers();
          } else {
            message.error(res.data.message || '创建失败');
          }
        }
      } catch (error: any) {
        message.error(error.response?.data?.message || '操作失败');
      } finally {
        submitting.value = false;
      }
    }
  });
};

// 对话框关闭
const handleDialogClose = () => {
  if (userFormRef.value) {
    userFormRef.value.resetFields();
  }
};

// 审批用户
const handleApprove = (row: User) => {
  currentUser.value = row;
  approveRole.value = 'editor';
  approveDialogVisible.value = true;
};

// 提交审批
const handleApproveSubmit = async () => {
  if (!currentUser.value) return;

  submitting.value = true;
  try {
    const res = await userApi.approveUser(currentUser.value.id, approveRole.value);
    if (res.data.code === 200) {
      message.success('审批成功');
      approveDialogVisible.value = false;
      loadUsers();
    } else {
      message.error(res.data.message || '审批失败');
    }
  } catch (error: any) {
    message.error(error.response?.data?.message || '审批失败');
  } finally {
    submitting.value = false;
  }
};

// 重置密码
const handleResetPassword = (row: User) => {
  currentUser.value = row;
  passwordForm.password = '';
  resetPasswordDialogVisible.value = true;
};

// 提交重置密码
const handleResetPasswordSubmit = async () => {
  if (!passwordFormRef.value || !currentUser.value) return;

  await passwordFormRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true;
      try {
        const res = await userApi.resetPassword(currentUser.value!.id, passwordForm.password);
        if (res.data.code === 200) {
          message.success('重置密码成功');
          resetPasswordDialogVisible.value = false;
        } else {
          message.error(res.data.message || '重置密码失败');
        }
      } catch (error: any) {
        message.error(error.response?.data?.message || '重置密码失败');
      } finally {
        submitting.value = false;
      }
    }
  });
};

// 删除用户
const handleDelete = async (row: User) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户 "${row.username}" 吗？删除后可以通过筛选查看并恢复。`,
      '提示',
      {
        type: 'warning',
      }
    );
    const res = await userApi.deleteUser(row.id);
    if (res.data.code === 200) {
      message.success('删除成功');
      loadUsers();
    } else {
      message.error(res.data.message || '删除失败');
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      message.error(error.response?.data?.message || '删除失败');
    }
  }
};

// 恢复用户
const handleRestore = async (row: User) => {
  try {
    await ElMessageBox.confirm(
      `确定要恢复用户 "${row.username}" 吗？`,
      '提示',
      {
        type: 'warning',
      }
    );
    const res = await userApi.updateUser(row.id, { status: 'active' });
    if (res.data.code === 200) {
      message.success('恢复成功');
      loadUsers();
    } else {
      message.error(res.data.message || '恢复失败');
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      message.error(error.response?.data?.message || '恢复失败');
    }
  }
};

// 格式化日期
const formatDate = (date: string | Date) => {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleString('zh-CN');
};

// 获取角色名称
const getRoleName = (role: string) => {
  const roleMap: Record<string, string> = {
    admin: '管理员',
    editor: '编辑者',
    viewer: '查看者',
    pending: '待审批',
  };
  return roleMap[role] || role;
};

// 获取角色标签类型
const getRoleTagType = (role: string) => {
  const typeMap: Record<string, string> = {
    admin: 'danger',
    editor: 'success',
    viewer: 'info',
    pending: 'warning',
  };
  return typeMap[role] || undefined;
};

// 获取状态名称
const getStatusName = (status: string) => {
  const statusMap: Record<string, string> = {
    active: '激活',
    pending: '待审批',
    disabled: '禁用',
    deleted: '已删除',
  };
  return statusMap[status] || status;
};

// 获取状态标签类型
const getStatusTagType = (status: string) => {
  const typeMap: Record<string, string> = {
    active: 'success',
    pending: 'warning',
    disabled: 'danger',
    deleted: 'info',
  };
  return typeMap[status] || undefined;
};

// 监听窗口大小变化
const handleResize = () => {
  windowHeight.value = window.innerHeight;
};

onMounted(() => {
  loadUsers();
  window.addEventListener('resize', handleResize);
});

// 组件卸载时移除事件监听
import { onBeforeUnmount } from 'vue';
onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
});
</script>

<style scoped>
.user-list {
  padding: 20px;
}

.search-bar {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
}

.table-container {
  margin-bottom: 20px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
}
</style>

