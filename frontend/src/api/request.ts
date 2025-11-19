import axios, { AxiosError } from 'axios';
import { useAuthStore } from '../stores/authStore';
import { ElMessage } from 'element-plus';
import router from '../router';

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
  (error: AxiosError<any>) => {
    if (error.response) {
      const status = error.response.status;
      const message = error.response.data?.message || '请求失败';
      const url = error.config?.url || '';
      
      // 登录接口的错误由登录页面自己处理，不在这里显示
      if (url.includes('/api/auth/login')) {
        return Promise.reject(error);
      }
      
      // 401 未授权，清除 token 并跳转到登录页
      if (status === 401) {
        const authStore = useAuthStore();
        (authStore as any).clearToken();
        // 优先显示后端返回的错误消息，如果没有则显示默认消息
        if (message && message !== '请求失败') {
          ElMessage.error(message);
        } else {
          ElMessage.error('登录已过期，请重新登录');
        }
        router.push('/login');
      } else {
        ElMessage.error(message);
      }
    } else {
      ElMessage.error('网络错误，请检查网络连接');
    }
    return Promise.reject(error);
  }
);

export default api;

