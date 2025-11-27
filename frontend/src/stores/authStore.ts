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
    },
    
    setUsername(username: string) {
      // 兼容旧代码
      if (!this.user) {
        this.user = { username };
      } else {
        this.user.username = username;
      }
    },
    
    clearToken() {
      this.token = null;
      this.user = null;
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

