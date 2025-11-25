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

export const planScheduleApi = {
  // 保存计划排期数据到后台 JSON 文件（文件名格式：plan-schedule+时间戳）
  savePlanSchedule: (data: PlanScheduleData) =>
    api.post<{ code: number; message: string; data: { jsonFile?: string; jsonPath?: string; count: number; fileSize?: number } }>('/api/data/plan-schedule/save', { data }),

  // 从后台加载计划排期数据（通过文件名）
  loadPlanSchedule: (filename?: string) =>
    api.get<{ code: number; message: string; data: PlanScheduleData | null }>('/api/data/plan-schedule/load', { params: filename ? { filename } : {} }),

  // 获取最新的计划排期数据文件名列表
  getPlanScheduleFiles: () =>
    api.get<{ code: number; message: string; data: string[] }>('/api/data/plan-schedule/files'),
};

