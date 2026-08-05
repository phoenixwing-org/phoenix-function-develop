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

export type PfdPlanScheduleAutoArrangeUpdate = {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
};

export type PfdPlanScheduleMutationInput = {
  name: string;
  startDate: string;
  endDate: string;
  functionId?: number;
  functionName?: string;
  targetYear?: number;
  developGroup?: string;
  status?: string;
  progress?: number;
  remark?: string;
  color?: string;
};

export type PfdPlanScheduleImportResult = {
  imported: number;
  skippedFunctionIds: number[];
  plans: PfdPlanScheduleItem[];
};
