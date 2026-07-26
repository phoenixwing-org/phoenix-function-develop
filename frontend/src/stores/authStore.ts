import { defineStore } from 'pinia';

export interface UserInfo {
  id?: number;
  username: string;
  realName?: string;
  role?: string;
  status?: string;
}

interface PfdSignedTokenPayload {
  v?: number;
  sub?: number;
  iat?: number;
  exp?: number;
}

const getTokenCheckInterval = (): number => {
  const envValue = import.meta.env.VITE_TOKEN_CHECK_INTERVAL_MINUTES;
  if (envValue) {
    const parsed = parseFloat(envValue);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed * 60 * 1000; // 转换为毫秒
    }
  }
  return 5 * 60 * 1000; // 默认5分钟（毫秒）
};

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: null as string | null,
    user: null as UserInfo | null,
    // 当前用户拥有的权限点列表（例如：['function.view', 'function.update', ...]）
    permissions: [] as string[],
    // 权限缓存时间戳（用于判断是否需要刷新）
    permissionsTimestamp: null as number | null,
    // 权限检查性能优化：使用 Map 缓存权限检查结果
    permissionsMap: null as Map<string, boolean> | null,
    // token过期检查定时器ID
    tokenCheckTimer: null as number | null,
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
      // 启动token过期检查定时器
      if (token) {
        (this as any).startTokenExpireCheck();
      } else {
        (this as any).stopTokenExpireCheck();
      }
    },
    
    setUser(user: UserInfo) {
      this.user = user;
      // 权限将从后端接口获取，不再从 role 推导
      // 如果后端接口失败，会使用 fallback 逻辑
    },
    
    setUsername(username: string) {
      // 兼容旧代码
      if (!this.user) {
        this.user = { username };
      } else {
        this.user.username = username;
      }
    },

    // 设置权限点列表（从后端接口获取）
    setPermissions(perms: string[]) {
      this.permissions = Array.isArray(perms) ? perms : [];
      // 更新权限 Map 缓存
      (this as any).updatePermissionsMap();
    },

    // 从后端获取权限列表
    async fetchPermissions(forceRefresh = false): Promise<void> {
      // 如果权限缓存未过期（5分钟内），且不是强制刷新，则使用缓存
      const CACHE_DURATION = 5 * 60 * 1000; // 5分钟
      if (!forceRefresh && this.permissionsTimestamp && this.permissions.length > 0) {
        const now = Date.now();
        if (now - this.permissionsTimestamp < CACHE_DURATION) {
          console.log('[authStore] 使用缓存的权限列表');
          return;
        }
      }

      try {
        const { authApi } = await import('../api/auth');
        const res = await authApi.getMyPermissions();
        if (res.data.code === 200 && res.data.data?.permissions) {
          (this as any).setPermissions(res.data.data.permissions);
          this.permissionsTimestamp = Date.now();
          // 更新权限 Map 缓存
          (this as any).updatePermissionsMap();
        } else {
          // 如果后端接口失败，使用 fallback 逻辑
          console.warn('[authStore] 获取权限失败，使用 fallback 逻辑');
          this.permissions = (this as any).computePermissionsFromRole(this.user?.role);
          this.permissionsTimestamp = Date.now();
          (this as any).updatePermissionsMap();
        }
      } catch (error) {
        console.error('[authStore] 获取权限异常:', error);
        // 如果后端接口失败，使用 fallback 逻辑
        this.permissions = (this as any).computePermissionsFromRole(this.user?.role);
        this.permissionsTimestamp = Date.now();
        (this as any).updatePermissionsMap();
      }
    },

    // 检查权限是否已变更（用于权限变更检测）
    async checkPermissionsChanged(): Promise<boolean> {
      try {
        const { authApi } = await import('../api/auth');
        const res = await authApi.getMyPermissions();
        if (res.data.code === 200 && res.data.data?.permissions) {
          const newPermissions = res.data.data.permissions;
          // 比较权限列表是否发生变化
          if (newPermissions.length !== this.permissions.length) {
            return true;
          }
          const sortedNew = [...newPermissions].sort();
          const sortedCurrent = [...this.permissions].sort();
          return JSON.stringify(sortedNew) !== JSON.stringify(sortedCurrent);
        }
        return false;
      } catch (error) {
        console.error('[authStore] 检查权限变更异常:', error);
        return false;
      }
    },

    // 更新权限 Map 缓存（性能优化）
    updatePermissionsMap() {
      // 确保总是创建新的 Map 实例，避免序列化问题
      this.permissionsMap = new Map<string, boolean>();
      this.permissions.forEach(perm => {
        this.permissionsMap!.set(perm, true);
      });
    },

    // 确保 permissionsMap 是有效的 Map 实例（用于修复可能的序列化问题）
    ensurePermissionsMap() {
      // 如果 permissionsMap 不是 Map 实例，重新构建
      if (this.permissions && (!this.permissionsMap || !(this.permissionsMap instanceof Map))) {
        (this as any).updatePermissionsMap();
      }
    },

    // 刷新权限（强制从后端获取）
    async refreshPermissions(): Promise<void> {
      await (this as any).fetchPermissions(true);
    },

    // 基于 role 推导当前用户的权限点列表（fallback 方法）
    // 注意：当后端接口失败时，使用此方法作为备用方案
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
          // 工时分析
          'work-hours.view',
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
          // 变更记录：允许业务编辑流程写入和查看
          'actions.view',
          'actions.create',
          // 数据库状态可见
          'data.db.status',
          // 工时分析
          'work-hours.view',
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
          // 工时分析
          'work-hours.view',
        ];
      }

      // pending 或未知角色：仅允许最小权限
      return ['users.me'];
    },
    
    /**
     * 解析服务端签名令牌的签发时间。
     * 前端只用该信息改善过期交互，真正的签名与身份校验始终由服务端完成。
     */
    parseTokenTimestamp(token: string): number | null {
      try {
        const parts = token.split('.');
        if (parts.length !== 3 || !parts[1]) {
          return null;
        }
        const normalized = parts[1]
          .replace(/-/g, '+')
          .replace(/_/g, '/');
        const padded = normalized.padEnd(
          Math.ceil(normalized.length / 4) * 4,
          '=',
        );
        const payload = JSON.parse(atob(padded)) as PfdSignedTokenPayload;
        return Number.isInteger(payload.iat) && (payload.iat ?? 0) > 0
          ? (payload.iat as number) * 1000
          : null;
      } catch {
        return null;
      }
    },

    parseTokenExpiresAt(token: string): number | null {
      try {
        const parts = token.split('.');
        if (parts.length !== 3 || !parts[1]) {
          return null;
        }
        const normalized = parts[1]
          .replace(/-/g, '+')
          .replace(/_/g, '/');
        const padded = normalized.padEnd(
          Math.ceil(normalized.length / 4) * 4,
          '=',
        );
        const payload = JSON.parse(atob(padded)) as PfdSignedTokenPayload;
        return (
          payload.v === 1
          && Number.isInteger(payload.sub)
          && Number.isInteger(payload.exp)
          && (payload.exp ?? 0) > 0
        )
          ? (payload.exp as number) * 1000
          : null;
      } catch {
        return null;
      }
    },

    /**
     * 根据服务端签发的 exp 检查 token 是否过期。
     * 无法识别的旧 Base64 token 会直接失效并要求重新登录。
     * @returns true表示已过期，false表示未过期
     */
    isTokenExpired(_tokenExpireHours?: number): boolean {
      if (!this.token) {
        return true;
      }

      const expiresAt = this.parseTokenExpiresAt(this.token);
      if (!expiresAt) {
        return true;
      }

      const now = Date.now();
      const isExpired = now >= expiresAt;

      if (isExpired) {
        console.log('[authStore] Token已过期', {
          expiresAt: new Date(expiresAt).toLocaleString(),
          now: new Date(now).toLocaleString(),
        });
      }

      return isExpired;
    },

    /**
     * 检查并处理token过期
     * @param tokenExpireHours token过期时间（小时），默认从环境变量读取，未配置则使用24小时
     * @returns true表示已过期并已处理，false表示未过期
     */
    checkAndHandleTokenExpired(_tokenExpireHours?: number): boolean {
      if (this.isTokenExpired()) {
        console.log('[authStore] Token已过期，清除token并跳转到登录页');
        this.clearToken();
        return true;
      }
      return false;
    },

    /**
     * 启动token过期检查定时器
     * @param checkInterval 检查间隔（毫秒），默认从环境变量读取，未配置则使用5分钟
     */
    startTokenExpireCheck(checkInterval?: number, _tokenExpireHours?: number) {
      // 清除之前的定时器
      this.stopTokenExpireCheck();

      if (!this.token) {
        return;
      }

      const interval = checkInterval ?? getTokenCheckInterval();

      // 立即检查一次
      if (this.checkAndHandleTokenExpired()) {
        // 如果已过期，跳转到登录页
        const router = (window as any).__ROUTER__;
        if (router) {
          router.push('/login');
        }
        return;
      }

      // 设置定时检查
      this.tokenCheckTimer = window.setInterval(() => {
        if (this.checkAndHandleTokenExpired()) {
          // 如果已过期，跳转到登录页
          const router = (window as any).__ROUTER__;
          if (router) {
            router.push('/login');
          }
          // 清除定时器
          this.stopTokenExpireCheck();
        }
      }, interval);

      console.log('[authStore] Token过期检查定时器已启动', {
        checkInterval: `${interval / 1000}秒`,
        expiresAt: this.token
          ? this.parseTokenExpiresAt(this.token)
          : null,
        source: '服务端签名令牌',
      });
    },

    /**
     * 停止token过期检查定时器
     */
    stopTokenExpireCheck() {
      if (this.tokenCheckTimer !== null) {
        clearInterval(this.tokenCheckTimer);
        this.tokenCheckTimer = null;
        console.log('[authStore] Token过期检查定时器已停止');
      }
    },

    clearToken() {
      this.token = null;
      this.user = null;
      this.permissions = [];
      this.permissionsTimestamp = null;
      this.permissionsMap = null;
      // 清除token检查定时器
      this.stopTokenExpireCheck();
    },
    
    logout() {
      (this as any).clearToken();
    },
  },
  
  persist: {
    enabled: true,
    strategies: [
      {
        key: 'auth-store',
        storage: localStorage,
        // 不持久化权限 Map 和时间戳，每次启动时重新构建
        pick: ['token', 'user', 'permissions'],
      },
    ],
  } as any,
});

// 开发环境：权限调试工具
if (import.meta.env.DEV) {
  (window as any).__PERMISSION_DEBUG__ = {
    getPermissions: () => {
      const auth = useAuthStore();
      return {
        permissions: auth.permissions,
        permissionsMap: auth.permissionsMap,
        user: auth.user,
        hasPermission: async (code: string) => {
          const { hasPermission } = await import('../utils/permission');
          return hasPermission(code);
        },
        refreshPermissions: async () => {
          const auth = useAuthStore();
          await (auth as any).refreshPermissions();
          console.log('权限已刷新:', auth.permissions);
        },
      };
    },
  };
}
