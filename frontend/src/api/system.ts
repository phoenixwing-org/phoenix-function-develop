import api from './request';

export interface PermissionItem {
  id: number;
  code: string;
  module: string;
  action: string;
  name: string;
  description?: string | null;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export const systemApi = {
  // 获取当前数据库中的全部权限点（仅 admin 可调用）
  getPermissions: () =>
    api.get<{ code: number; message: string; data: PermissionItem[] }>('/api/system/permissions'),

  // 同步后端权限点定义到数据库（仅 admin 可调用）
  syncPermissions: () =>
    api.post<{ code: number; message: string; data: null }>('/api/system/permissions/sync'),
};

