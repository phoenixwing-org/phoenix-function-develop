import api from './request';

export const authApi = {
  login: (username: string, password: string) =>
    api.post<{ code: number; message: string; data: { token: string } | null }>('/api/auth/login', { username, password }),
  
  verify: (token: string) =>
    api.post<{ code: number; message: string; data: { valid: boolean } | null }>('/api/auth/verify', { token }),
  
  canImportData: () =>
    api.get<{ code: number; message: string; data: { canImport: boolean } | null }>('/api/auth/can-import-data'),
};

