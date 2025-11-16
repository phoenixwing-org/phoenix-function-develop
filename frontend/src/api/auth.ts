import api from './request';

export const authApi = {
  login: (password: string) =>
    api.post<{ code: number; message: string; data: { token: string } | null }>('/api/auth/login', { password }),
  
  verify: (token: string) =>
    api.post<{ code: number; message: string; data: { valid: boolean } | null }>('/api/auth/verify', { token }),
};

