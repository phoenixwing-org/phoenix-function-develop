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
  // 保存计划排期数据到数据库
  savePlanSchedule: (data: PlanScheduleData) =>
    api.post<{ code: number; message: string; data: { count: number; lastPlanId?: number; currentYear?: number } }>('/api/data/plan-schedule/save', { data }),

  // 从数据库加载计划排期数据
  loadPlanSchedule: () =>
    api.get<{ code: number; message: string; data: PlanScheduleData | null }>('/api/data/plan-schedule/load'),
};

