import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { PfdFunctionConfigEntity } from '../entity/PfdFunctionConfigEntity';
import { PfdFunctionEntity } from '../entity/PfdFunctionEntity';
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

/** 自动排列只允许提交已存在计划的名称和日期补丁；不使用全量替换删除其他计划。 */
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

export type PfdPlanScheduleImportRequest = {
  targetYear: number;
  functionIds: number[];
};

export type PfdPlanScheduleImportResult = {
  imported: number;
  skippedFunctionIds: number[];
  plans: PfdPlanScheduleItem[];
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

function pfdIsLocalDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function pfdValidateAutoArrangeUpdates(value: unknown): PfdPlanScheduleAutoArrangeUpdate[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error('自动排列保存至少需要一条计划更新');
  const ids = new Set<number>();
  return value.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`第 ${index + 1} 条自动排列更新格式无效`);
    const candidate = item as Partial<PfdPlanScheduleAutoArrangeUpdate>;
    const id = candidate.id;
    if (!Number.isSafeInteger(id) || (id as number) <= 0 || ids.has(id as number)) {
      throw new Error(`第 ${index + 1} 条自动排列计划 ID 无效或重复`);
    }
    if (typeof candidate.name !== 'string' || !candidate.name.trim()) throw new Error(`第 ${index + 1} 条计划名称不能为空`);
    if (!pfdIsLocalDate(candidate.startDate) || !pfdIsLocalDate(candidate.endDate)) throw new Error(`第 ${index + 1} 条计划日期必须为 YYYY-MM-DD`);
    if (candidate.startDate > candidate.endDate) throw new Error(`第 ${index + 1} 条计划开始日期不能晚于结束日期`);
    const verifiedId = id as number;
    ids.add(verifiedId);
    return { id: verifiedId, name: candidate.name.trim(), startDate: candidate.startDate, endDate: candidate.endDate };
  });
}

function pfdOptionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') throw new Error(`${field} 必须是字符串`);
  return value.trim() || undefined;
}

function pfdPlanMutation(value: unknown): PfdPlanScheduleMutationInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('计划数据格式无效');
  const candidate = value as Partial<PfdPlanScheduleMutationInput>;
  if (typeof candidate.name !== 'string' || !candidate.name.trim()) throw new Error('计划名称不能为空');
  if (!pfdIsLocalDate(candidate.startDate) || !pfdIsLocalDate(candidate.endDate)) throw new Error('计划日期必须为 YYYY-MM-DD');
  if (candidate.startDate > candidate.endDate) throw new Error('计划开始日期不能晚于结束日期');
  if (candidate.functionId !== undefined && (!Number.isSafeInteger(candidate.functionId) || candidate.functionId <= 0)) throw new Error('关联功能 ID 必须为正整数');
  if (candidate.targetYear !== undefined && (!Number.isSafeInteger(candidate.targetYear) || candidate.targetYear < 2000 || candidate.targetYear > 2100)) throw new Error('目标年份无效');
  if (candidate.progress !== undefined && (!Number.isFinite(candidate.progress) || candidate.progress < 0 || candidate.progress > 100)) throw new Error('进度必须在 0 到 100 之间');
  return {
    name: candidate.name.trim(),
    startDate: candidate.startDate,
    endDate: candidate.endDate,
    functionId: candidate.functionId,
    functionName: pfdOptionalString(candidate.functionName, '关联功能名称'),
    targetYear: candidate.targetYear ?? Number(candidate.startDate.slice(0, 4)),
    developGroup: pfdOptionalString(candidate.developGroup, '开发分组'),
    status: pfdOptionalString(candidate.status, '状态') || '未开始',
    progress: candidate.progress ?? 0,
    remark: pfdOptionalString(candidate.remark, '备注'),
    color: pfdOptionalString(candidate.color, '颜色'),
  };
}

function pfdPlanImportRequest(value: unknown): PfdPlanScheduleImportRequest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('导入计划数据格式无效');
  const candidate = value as Partial<PfdPlanScheduleImportRequest>;
  if (!Number.isSafeInteger(candidate.targetYear) || (candidate.targetYear as number) < 2000 || (candidate.targetYear as number) > 2100) {
    throw new Error('导入计划的目标年份无效');
  }
  if (!Array.isArray(candidate.functionIds) || candidate.functionIds.length === 0 || candidate.functionIds.length > 100) {
    throw new Error('导入计划至少选择一条且不超过 100 条功能资料');
  }
  const functionIds = candidate.functionIds.map((id, index) => {
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error(`第 ${index + 1} 个功能 ID 无效`);
    return id;
  });
  if (new Set(functionIds).size !== functionIds.length) throw new Error('导入计划的功能 ID 不能重复');
  return { targetYear: candidate.targetYear as number, functionIds };
}

/** 保持 Legacy 导入规则：1 人月 = 1 个月，空/非正值按 1 个月。 */
function pfdImportedPlanDates(personMonths: unknown, year: number): Pick<PfdPlanScheduleMutationInput, 'startDate' | 'endDate'> {
  const parsed = Number(personMonths);
  const months = Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : 1;
  const end = new Date(Date.UTC(year, months, 0));
  return {
    startDate: `${year}-01-01`,
    endDate: end.toISOString().slice(0, 10),
  };
}

@Provide()
export class PfdPlanScheduleService {
  @InjectEntityModel(PfdPlanEntity)
  pfdPlanEntity: Repository<PfdPlanEntity>;

  @InjectEntityModel(PfdFunctionConfigEntity)
  pfdFunctionConfigEntity: Repository<PfdFunctionConfigEntity>;

  @InjectEntityModel(PfdFunctionEntity)
  pfdFunctionEntity: Repository<PfdFunctionEntity>;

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

  /**
   * 保存 Legacy 自动排列产生的最小补丁。
   * 不接受全量计划快照，因而不会因前端筛选或并发遗漏软删除其他计划。
   */
  async saveAutoArrange(updates: unknown): Promise<{ count: number }> {
    const normalized = pfdValidateAutoArrangeUpdates(updates);
    const queryRunner = this.pfdPlanEntity.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const planIds = normalized.map(item => item.id);
      const entities = await queryRunner.manager.find(PfdPlanEntity, {
        where: { planId: In(planIds), deletedAt: IsNull() },
      });
      const byPlanId = new Map(entities.map(item => [item.planId, item]));
      for (const update of normalized) {
        const entity = byPlanId.get(update.id);
        if (!entity) throw new Error(`计划 ${update.id} 不存在或已删除，自动排列未保存`);
        entity.planName = update.name;
        entity.startDate = update.startDate;
        entity.endDate = update.endDate;
      }
      await queryRunner.manager.save(PfdPlanEntity, entities);
      await queryRunner.commitTransaction();
      return { count: normalized.length };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private pfdApplyPlanMutation(entity: PfdPlanEntity, input: PfdPlanScheduleMutationInput) {
    entity.planName = input.name;
    entity.startDate = input.startDate;
    entity.endDate = input.endDate;
    entity.functionId = input.functionId;
    entity.functionName = input.functionName;
    entity.targetYear = input.targetYear;
    entity.developGroup = input.developGroup;
    entity.status = input.status;
    entity.progress = input.progress;
    entity.remark = input.remark;
    entity.color = input.color;
  }

  /** Legacy “添加计划” 的单条创建语义；不接受或覆盖其他计划。 */
  async createPlan(input: unknown): Promise<PfdPlanScheduleItem> {
    const normalized = pfdPlanMutation(input);
    return this.pfdPlanEntity.manager.transaction(async manager => {
      const planRepository = manager.getRepository(PfdPlanEntity);
      const configRepository = manager.getRepository(PfdFunctionConfigEntity);
      const [latest, config] = await Promise.all([
        planRepository.find({ order: { planId: 'DESC' }, take: 1 }),
        configRepository.findOne({ where: { configKey: 'planSchedule' } }),
      ]);
      const persistedConfig = pfdScheduleConfig(config?.configValue);
      const nextPlanId = Math.max(pfdScheduleNumber(persistedConfig.lastPlanId, 0), latest[0]?.planId || 0) + 1;
      const entity = planRepository.create({ planId: nextPlanId });
      this.pfdApplyPlanMutation(entity, normalized);
      const saved = await planRepository.save(entity);
      const configEntity = config || configRepository.create({ configKey: 'planSchedule', configValue: {} });
      configEntity.configValue = { ...persistedConfig, lastPlanId: nextPlanId };
      await configRepository.save(configEntity);
      return this.pfdToPlanItem(saved);
    });
  }

  /** Legacy “编辑计划” 的单条更新语义；不会用页面筛选集替换其他计划。 */
  async updatePlan(id: unknown, input: unknown): Promise<PfdPlanScheduleItem> {
    const planId = Number(id);
    if (!Number.isSafeInteger(planId) || planId <= 0) throw new Error('计划 ID 无效');
    const normalized = pfdPlanMutation(input);
    return this.pfdPlanEntity.manager.transaction(async manager => {
      const repository = manager.getRepository(PfdPlanEntity);
      const entity = await repository.findOne({ where: { planId, deletedAt: IsNull() } });
      if (!entity) throw new Error(`计划 ${planId} 不存在或已删除`);
      this.pfdApplyPlanMutation(entity, normalized);
      return this.pfdToPlanItem(await repository.save(entity));
    });
  }

  /** Legacy 删除按钮的软删除语义；历史记录与物理清理保持独立能力。 */
  async deletePlan(id: unknown): Promise<{ id: number }> {
    const planId = Number(id);
    if (!Number.isSafeInteger(planId) || planId <= 0) throw new Error('计划 ID 无效');
    await this.pfdPlanEntity.manager.transaction(async manager => {
      const repository = manager.getRepository(PfdPlanEntity);
      const entity = await repository.findOne({ where: { planId, deletedAt: IsNull() } });
      if (!entity) throw new Error(`计划 ${planId} 不存在或已删除`);
      entity.deletedAt = new Date();
      await repository.save(entity);
    });
    return { id: planId };
  }

  /**
   * 从当前 Function 基础资料批量生成年度计划。只接收 ID 和年份；名称、分组和人月
   * 始终以数据库中的功能资料为准，已有同年度计划按 Legacy 语义跳过。
   */
  async importPlans(value: unknown): Promise<PfdPlanScheduleImportResult> {
    const request = pfdPlanImportRequest(value);
    return this.pfdPlanEntity.manager.transaction(async manager => {
      const functionRepository = manager.getRepository(PfdFunctionEntity);
      const planRepository = manager.getRepository(PfdPlanEntity);
      const configRepository = manager.getRepository(PfdFunctionConfigEntity);
      const functions = await functionRepository.find({
        where: { id: In(request.functionIds), deletedAt: IsNull() },
        order: { id: 'ASC' },
      });
      if (functions.length !== request.functionIds.length) throw new Error('所选功能包含不存在或已删除的记录');
      const mismatched = functions.find(item => item.targetYear !== request.targetYear);
      if (mismatched) throw new Error(`功能 ${mismatched.id} 的目标年份与当前导入年份不一致`);

      const existingPlans = await planRepository.find({
        where: { functionId: In(request.functionIds), targetYear: request.targetYear, deletedAt: IsNull() },
      });
      const existingFunctionIds = new Set(existingPlans.map(item => item.functionId).filter((id): id is number => Boolean(id)));
      const importable = functions.filter(item => !existingFunctionIds.has(item.id));
      if (!importable.length) return { imported: 0, skippedFunctionIds: request.functionIds, plans: [] };

      const [latest, config] = await Promise.all([
        planRepository.find({ order: { planId: 'DESC' }, take: 1 }),
        configRepository.findOne({ where: { configKey: 'planSchedule' } }),
      ]);
      const persistedConfig = pfdScheduleConfig(config?.configValue);
      let nextPlanId = Math.max(pfdScheduleNumber(persistedConfig.lastPlanId, 0), latest[0]?.planId || 0);
      const now = new Date();
      const entities = importable.map(item => {
        nextPlanId += 1;
        const dates = pfdImportedPlanDates(item.personMonths, request.targetYear);
        return planRepository.create({
          planId: nextPlanId,
          planName: item.functionName || `功能 ${item.id}`,
          ...dates,
          functionId: item.id,
          functionName: item.functionName,
          targetYear: request.targetYear,
          developGroup: item.developGroup,
          status: '未开始',
          progress: 0,
          remark: `从功能导入，人月数：${Number(item.personMonths || 0) || '-'}`,
          createdAt: now,
          updatedAt: now,
        });
      });
      const saved = await planRepository.save(entities);
      const configEntity = config || configRepository.create({ configKey: 'planSchedule', configValue: {} });
      configEntity.configValue = { ...persistedConfig, lastPlanId: nextPlanId };
      await configRepository.save(configEntity);
      return {
        imported: saved.length,
        skippedFunctionIds: request.functionIds.filter(id => existingFunctionIds.has(id)),
        plans: saved.map(item => this.pfdToPlanItem(item)),
      };
    });
  }
}
