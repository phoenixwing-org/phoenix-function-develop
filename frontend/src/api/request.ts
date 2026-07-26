import axios, { AxiosError } from 'axios';
import type { Router } from 'vue-router';
import { useAuthStore } from '../stores/authStore';
import { message } from '../utils/message';

type PfdWindowWithRouter = Window & {
  __ROUTER__?: Router;
};

const pfdGetRouter = (): Router | undefined =>
  typeof window === 'undefined'
    ? undefined
    : (window as PfdWindowWithRouter).__ROUTER__;

// 创建 axios 实例
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:9201',
  timeout: 10000,
});

// 请求拦截器：自动添加 token
api.interceptors.request.use(
  (config) => {
    const authStore = useAuthStore();
    if (authStore.token && config.headers) {
      config.headers.Authorization = `Bearer ${authStore.token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器：处理错误
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError<any>) => {
    const url = error.config?.url || '';
    
    // 某些接口的错误由页面自己处理，不在这里显示
    const silentErrorUrls = [
      '/api/auth/login',
      '/api/auth/login-methods', // 获取登录方式
      '/api/plan/change-logs', // 历史变更记录
    ];
    
    if (silentErrorUrls.some(silentUrl => url.includes(silentUrl))) {
      return Promise.reject(error);
    }
    
    if (error.response) {
      const status = error.response.status;
      const errorMessage = error.response.data?.message || '请求失败';
      
      // 401 未授权，清除 token 并跳转到登录页
      if (status === 401) {
        const authStore = useAuthStore();
        // 检查是否是token过期（通过检查token是否存在且已过期）
        const isTokenExpired = authStore.token && (authStore as any).isTokenExpired();
        
        (authStore as any).clearToken();
        
        // 优先显示后端返回的错误消息，如果没有则根据情况显示不同消息
        if (errorMessage && errorMessage !== '请求失败') {
          message.error(errorMessage);
        } else if (isTokenExpired) {
          message.error('登录已过期，请重新登录');
        } else {
          message.error('登录已过期，请重新登录');
        }
        
        // 如果不在登录页，跳转到登录页
        const pfdRouter = pfdGetRouter();
        if (pfdRouter && pfdRouter.currentRoute.value.path !== '/login') {
          void pfdRouter.push('/login');
        }
      } else if (status === 403) {
        // 403 权限不足，尝试刷新权限（可能是权限被修改）
        const authStore = useAuthStore();
        const permissionsChanged = await (authStore as any).checkPermissionsChanged();
        if (permissionsChanged) {
          await (authStore as any).refreshPermissions();
          message.warning('您的权限已更新，请重试操作');
        } else {
          message.error(errorMessage || '权限不足');
        }
      } else {
        message.error(errorMessage);
      }
    } else {
      // 网络错误（后端未运行），只在开发环境显示警告
      if (import.meta.env.DEV) {
        console.warn('网络错误，后端服务可能未运行:', url);
      }
      // 不显示全局错误消息，让各个页面自己处理
    }
    return Promise.reject(error);
  }
);

export default api;
