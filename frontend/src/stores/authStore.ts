import { defineStore } from 'pinia';

export interface UserInfo {
  id?: number;
  username: string;
  realName?: string;
  role?: string;
  status?: string;
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: null as string | null,
    user: null as UserInfo | null,
    // 当前用户拥有的权限点列表（例如：['function.view', 'function.update', ...]）
    permissions: [] as string[],
  }),
  
  getters: {
    isAuthenticated: (state) => !!state.token,
    username: (state) => state.user?.username || null,
    userRole: (state) => state.user?.role || null,
    userStatus: (state) => state.user?.status || null,
    isAdmin: (state) => state.user?.role === 'admin',
    isEditor: (state) => state.user?.role === 'editor' || state.user?.role === 'admin',
    isViewer: (state) => state.user?.role === 'viewer' || state.user?.role === 'editor' || state.user?.role === 'admin',
    isPending: (state) => state.user?.status === 'pending',
    isActive: (state) => state.user?.status === 'active',
  },
  
  actions: {
    setToken(token: string) {
      this.token = token;
    },
    
    setUser(user: UserInfo) {
      this.user = user;
      // 根据后端的角色推导权限点集合（保持与后端 PermissionGuard 中的映射一致）
      this.permissions = this.computePermissionsFromRole(user.role);
    },
    
    setUsername(username: string) {
      // 兼容旧代码
      if (!this.user) {
        this.user = { username };
      } else {
        this.user.username = username;
      }
    },

    // 直接设置权限点列表（预留：未来可使用后端接口返回的 permissions）
    setPermissions(perms: string[]) {
      this.permissions = Array.isArray(perms) ? perms : [];
    },

    // 基于 role 推导当前用户的权限点列表
    // 注意：这里的映射需要与后端 PermissionGuard 中的逻辑保持一致
    computePermissionsFromRole(role?: string): string[] {
      if (role === 'admin') {
        // 简化实现：目前只维护常用权限点；如需完整 ALL_PERMISSIONS 可在前端单独维护常量
        return [
          // 功能数据
          'function.view',
          'function.create',
          'function.update',
          'function.delete',
          'function.import',
          // 计划排期
          'plan.view',
          'plan.save',
          'plan.saveChanges',
          // 配置
          'config.view',
          'config.update',
          // Excel
          'excel.import',
          'excel.export',
          // 评估
          'evaluation.view',
          'evaluation.stats',
          'evaluation.create',
          'evaluation.update',
          'evaluation.delete',
          // 用户
          'users.me',
          'users.list',
          'users.create',
          'users.update',
          'users.approve',
          'users.resetPassword',
          'users.delete',
          // 变更记录
          'actions.view',
          'actions.create',
          // 数据库
          'data.db.status',
          'data.db.init',
        ];
      }

      if (role === 'editor') {
        return [
          // 功能数据
          'function.view',
          'function.create',
          'function.update',
          'function.delete',
          'function.import',
          // 计划排期
          'plan.view',
          'plan.save',
          'plan.saveChanges',
          // 配置
          'config.view',
          'config.update',
          // Excel
          'excel.import',
          'excel.export',
          // 评估
          'evaluation.view',
          'evaluation.stats',
          'evaluation.create',
          'evaluation.update',
          'evaluation.delete',
          // 用户
          'users.me',
          // 变更记录只读
          'actions.view',
          // 数据库状态可见
          'data.db.status',
        ];
      }

      if (role === 'viewer') {
        return [
          // 功能只读
          'function.view',
          // 计划只读
          'plan.view',
          // 配置只读
          'config.view',
          // Excel 仅导出
          'excel.export',
          // 评估只读
          'evaluation.view',
          'evaluation.stats',
          // 用户
          'users.me',
          // 变更记录只读
          'actions.view',
          // 数据库状态可见
          'data.db.status',
        ];
      }

      // pending 或未知角色：仅允许最小权限
      return ['users.me'];
    },
    
    clearToken() {
      this.token = null;
      this.user = null;
      this.permissions = [];
    },
    
    logout() {
      this.clearToken();
    },
  },
  
  persist: {
    enabled: true,
    strategies: [
      {
        key: 'auth-store',
        storage: localStorage,
      },
    ],
  },
});

