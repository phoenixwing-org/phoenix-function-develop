import { defineStore } from 'pinia';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: null as string | null,
    username: null as string | null,
  }),
  
  getters: {
    isAuthenticated: (state) => !!state.token,
  },
  
  actions: {
    setToken(token: string) {
      this.token = token;
    },
    
    setUsername(username: string) {
      this.username = username;
    },
    
    clearToken() {
      this.token = null;
      this.username = null;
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

