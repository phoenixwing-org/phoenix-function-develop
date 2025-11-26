import api from './request';
import type { PlanItem } from '../stores/planScheduleStore';

export interface PlanScheduleData {
  plans: PlanItem[];
  lastPlanId: number;
  currentYear: number;
  leftColumnWidth: number;
  viewMode: 'timeline' | 'list';
  tableWidth: number;
}

export interface PlanChangeLogData {
  planId: number;
  planName: string;
  changes: {
    field: string;
    oldValue: any;
    newValue: any;
  }[];
  changeTime: string;
  changeUser?: string;
  tag?: '新增' | '删除' | '变更'; // 操作类型标签
}

export interface PlanChangeLogHistory {
  id: number;
  planId: number;
  planName: string;
  changes: {
    field: string;
    oldValue: any;
    newValue: any;
  }[];
  changeUser?: string;
  changeTime: string;
  createdAt: string;
  tag?: '新增' | '删除' | '变更'; // 操作类型标签
}

export const planScheduleApi = {
  // 保存计划排期数据到数据库
  savePlanSchedule: (data: PlanScheduleData) =>
    api.post<{ code: number; message: string; data: { count: number; lastPlanId?: number; currentYear?: number } }>('/api/data/plan-schedule/save', { data }),

  // 从数据库加载计划排期数据
  loadPlanSchedule: () =>
    api.get<{ code: number; message: string; data: PlanScheduleData | null }>('/api/data/plan-schedule/load'),

  // 保存变更日志到数据库
  saveChangeLogs: (logs: PlanChangeLogData[], changeUser?: string) =>
    api.post<{ code: number; message: string; data: { count: number } }>('/api/data/plan-schedule/save-changes', { logs, changeUser }),

  // 获取变更日志历史记录
  getChangeLogs: (planId?: number) =>
    api.get<{ code: number; message: string; data: PlanChangeLogHistory[] }>('/api/data/plan-schedule/change-logs', { params: planId ? { planId } : {} }),
};

