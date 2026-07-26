import api from './request';

export interface Action {
  id: number;
  module: string;
  targetId: number;
  actionType: string;
  changes: Record<string, [any | null, any | null]>;
  author?: string;
  authorRealName?: string; // 用户真实姓名（通过联表查询获取）
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateActionParams {
  module: string;
  targetId: number;
  actionType: string;
  changes: Record<string, [any | null, any | null]>;
  author?: string;
  description?: string;
}

export interface GetActionsParams {
  module: string;
  targetId?: number;
  actionType?: string;
  startDate?: string;
  endDate?: string;
  author?: string;
}

export const actionApi = {
  // 创建 Action 记录
  createAction: ({ author: _legacyAuthor, ...params }: CreateActionParams) =>
    api.post<{ code: number; data: Action; message: string }>('/api/actions', params),

  // 查询 Action 记录
  getActions: (params: GetActionsParams) =>
    api.get<{ code: number; data: Action[]; message: string }>('/api/actions', { params }),

  // 根据 ID 获取 Action
  getActionById: (id: number) =>
    api.get<{ code: number; data: Action | null; message: string }>(`/api/actions/${id}`),
};
