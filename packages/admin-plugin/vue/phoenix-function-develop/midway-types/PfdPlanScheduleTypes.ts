export type PfdPlanScheduleItem = {
  id: number;
  name?: string;
  startDate: string;
  endDate: string;
  functionId?: number;
  functionName?: string;
  targetYear?: number;
  developGroup?: string;
  status: string;
  progress: number;
  remark?: string;
  color?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type PfdPlanScheduleData = {
  plans: PfdPlanScheduleItem[];
  lastPlanId: number;
  currentYear: number;
  leftColumnWidth: number;
  viewMode: 'timeline' | 'list';
  tableWidth: number;
};
