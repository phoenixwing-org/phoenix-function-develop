import api from './request';

export interface User {
  id: number;
  username: string;
  realName: string;
  role: string;
  status: string;
  feishuUserId?: string;
  feishuOpenId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserDto {
  username: string;
  realName: string;
  password?: string;
  role?: string;
  status?: string;
}

export interface UpdateUserDto {
  realName?: string;
  role?: string;
  status?: string;
}

export const userApi = {
  getUserList: () =>
    api.get<{ code: number; message: string; data: User[] | null }>('/api/users'),
  
  getUserById: (id: number) =>
    api.get<{ code: number; message: string; data: User | null }>(`/api/users/${id}`),
  
  getCurrentUser: (token: string) =>
    api.post<{ code: number; message: string; data: User | null }>('/api/users/me', { token }),
  
  createUser: (dto: CreateUserDto) =>
    api.post<{ code: number; message: string; data: User | null }>('/api/users', dto),
  
  updateUser: (id: number, dto: UpdateUserDto) =>
    api.put<{ code: number; message: string; data: User | null }>(`/api/users/${id}`, dto),
  
  approveUser: (id: number, role: string) =>
    api.put<{ code: number; message: string; data: User | null }>(`/api/users/${id}/approve`, { role }),
  
  resetPassword: (id: number, password: string) =>
    api.put<{ code: number; message: string; data: null }>(`/api/users/${id}/reset-password`, { password }),
  
  deleteUser: (id: number) =>
    api.delete<{ code: number; message: string; data: null }>(`/api/users/${id}`),
};

