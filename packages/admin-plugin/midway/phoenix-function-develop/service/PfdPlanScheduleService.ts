import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { PfdFunctionConfigEntity } from '../entity/PfdFunctionConfigEntity';
import { PfdPlanEntity } from '../entity/PfdPlanEntity';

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

type PfdPlanScheduleConfig = Partial<{
  lastPlanId: number;
  currentYear: number;
  leftColumnWidth: number;
  viewMode: 'timeline' | 'list';
  tableWidth: number;
}>;

function pfdScheduleNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function pfdScheduleConfig(value: unknown): PfdPlanScheduleConfig {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as PfdPlanScheduleConfig
    : {};
}

@Provide()
export class PfdPlanScheduleService {
  @InjectEntityModel(PfdPlanEntity)
  pfdPlanEntity: Repository<PfdPlanEntity>;

  @InjectEntityModel(PfdFunctionConfigEntity)
  pfdFunctionConfigEntity: Repository<PfdFunctionConfigEntity>;

  private pfdToPlanItem(item: PfdPlanEntity): PfdPlanScheduleItem {
    return {
      id: item.planId,
      name: item.planName,
      startDate: item.startDate,
      endDate: item.endDate,
      functionId: item.functionId,
      functionName: item.functionName,
      targetYear: item.targetYear,
      developGroup: item.developGroup,
      status: item.status || '未开始',
      progress: Number(item.progress ?? 0),
      remark: item.remark,
      color: item.color,
      createdAt: item.createdAt?.toISOString(),
      updatedAt: item.updatedAt?.toISOString(),
    };
  }

  /** 保持 Legacy `/api/plan/load` 的字段与默认值；本纵切仅允许读取。 */
  async readSchedule(): Promise<PfdPlanScheduleData> {
    const [plans, configEntity] = await Promise.all([
      this.pfdPlanEntity.find({ where: { deletedAt: IsNull() }, order: { planId: 'ASC' } }),
      this.pfdFunctionConfigEntity.findOne({ where: { configKey: 'planSchedule' } }),
    ]);
    const config = pfdScheduleConfig(configEntity?.configValue);
    return {
      plans: plans.map(plan => this.pfdToPlanItem(plan)),
      lastPlanId: pfdScheduleNumber(config.lastPlanId, 0),
      currentYear: pfdScheduleNumber(config.currentYear, 2026),
      leftColumnWidth: pfdScheduleNumber(config.leftColumnWidth, 200),
      viewMode: config.viewMode === 'list' ? 'list' : 'timeline',
      tableWidth: pfdScheduleNumber(config.tableWidth, 1000),
    };
  }
}
