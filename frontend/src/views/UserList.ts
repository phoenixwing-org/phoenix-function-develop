/**
 * UserList 业务逻辑
 * 从 UserList.vue 中提取的业务逻辑
 */

import { ref, reactive, computed, onMounted, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { message } from '../utils/message';
import { userApi, type User } from '../api/user.ts';
import { hasPermission, hasAnyPermission } from '../utils/permission';
import { useTableList } from '../composables/useTableList';
import { useUserListStore } from '../stores/userListStore';
import { formatDate as formatDateUtil } from '../utils/format';

export function useUserList() {
    const userListStore = useUserListStore();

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

    // 使用通用的表格列表 composable
    const { tableHeight, pagination, resetPagination, applyPagination } = useTableList({
        subtractHeight: 200,
        defaultPageSize: 20,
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

    // 属性栏展开的区块
    const activeAttributeSections = ref<string[]>([]);

    // 初始化属性栏展开状态
    const initAttributeSections = () => {
        const sections: string[] = [];
        if (userListStore.isAttributeSectionExpanded('stats')) sections.push('stats');
        if (userListStore.isAttributeSectionExpanded('filters')) sections.push('filters');
        activeAttributeSections.value = sections;
    };

    // 监听 activeAttributeSections 变化，同步到 store
    watch(activeAttributeSections, (newValue) => {
        userListStore.setAttributeSection('stats', newValue.includes('stats'));
        userListStore.setAttributeSection('filters', newValue.includes('filters'));
    }, { deep: true });

    // 初始化
    initAttributeSections();

    // 统计信息
    const activeUsersCount = computed(() =>
        users.value.filter(u => u.status === 'active').length
    );
    const pendingUsersCount = computed(() =>
        users.value.filter(u => u.status === 'pending').length
    );
    const disabledUsersCount = computed(() =>
        users.value.filter(u => u.status === 'disabled').length
    );
    const adminUsersCount = computed(() =>
        users.value.filter(u => u.role === 'admin').length
    );
    const editorUsersCount = computed(() =>
        users.value.filter(u => u.role === 'editor').length
    );
    const viewerUsersCount = computed(() =>
        users.value.filter(u => u.role === 'viewer').length
    );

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

        // 应用分页
        return applyPagination(result);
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
        resetPagination();
    };

    // 过滤
    const handleFilter = () => {
        resetPagination();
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

    // 初始化加载
    onMounted(() => {
        loadUsers();
    });

    return {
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
        loadUsers,
    };
}

