import api from './request';

export interface LoginResponse {
  code: number;
  message: string;
  data: {
    token: string;
    user?: {
      id: number;
      username: string;
      realName: string;
      role: string;
      status: string;
    };
  } | null;
}

export interface VerifyResponse {
  code: number;
  message: string;
  data: {
    valid: boolean;
    user?: {
      id: number;
      username: string;
      realName: string;
      role: string;
      status: string;
    };
  } | null;
}

export interface PermissionsResponse {
  code: number;
  message: string;
  data: {
    permissions: string[];
  } | null;
}

export const authApi = {
  login: (username: string, password: string) =>
    api.post<LoginResponse>('/api/auth/login', { username, password }),
  
  verify: (token: string) =>
    api.post<VerifyResponse>('/api/auth/verify', { token }),
  
  canImportData: () =>
    api.get<{ code: number; message: string; data: { canImport: boolean } | null }>('/api/auth/can-import-data'),
  
  getLoginMethods: () =>
    api.get<{ code: number; message: string; data: { methods: string[] } | null }>('/api/auth/login-methods'),
  
  feishuLogin: (code: string) =>
    api.post<LoginResponse>('/api/auth/feishu-login', { code }),

  getMyPermissions: () =>
    api.get<PermissionsResponse>('/api/auth/me/permissions'),
};

