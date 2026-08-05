import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { PfdFunctionEntity } from '../entity/PfdFunctionEntity';
import { PfdFunctionEvaluationEntity } from '../entity/PfdFunctionEvaluationEntity';

export type PfdFunctionEvaluationInput = Partial<{
  evaluatedAt: string;
  personMonths: number | string | null;
  outsourceCost: number | string | null;
  reason: string | null;
  status: 'draft' | 'archived';
}>;

export type PfdFunctionEvaluationItem = {
  id: number;
  functionId: number;
  evaluatorUserId: number;
  evaluatedAt: string;
  personMonths: number;
  outsourceCost: number;
  reason: string;
  status: 'draft' | 'archived';
  createdAt: string;
  updatedAt: string;
};

function pfdEvaluationId(value: unknown, label: string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error(`${label}必须为正整数`);
  return id;
}

function pfdEvaluationNumber(value: unknown, label: string, fallback = 0): number {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 1000000000) throw new Error(`${label}必须为 0 到 1000000000 之间的数字`);
  return number;
}

function pfdEvaluationDate(value: unknown): Date {
  if (value === undefined || value === null || value === '') return new Date();
  if (typeof value !== 'string') throw new Error('评估日期格式无效');
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new Error('评估日期格式无效');
  return date;
}

function pfdEvaluationReason(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') throw new Error('评估理由必须是文本');
  if (value.length > 20000) throw new Error('评估理由不能超过 20000 个字符');
  return value;
}

@Provide()
export class PfdFunctionEvaluationService {
  @InjectEntityModel(PfdFunctionEvaluationEntity)
  pfdEvaluationEntity: Repository<PfdFunctionEvaluationEntity>;

  @InjectEntityModel(PfdFunctionEntity)
  pfdFunctionEntity: Repository<PfdFunctionEntity>;

  private pfdToItem(item: PfdFunctionEvaluationEntity): PfdFunctionEvaluationItem {
    return {
      id: item.id,
      functionId: item.functionId,
      evaluatorUserId: item.evaluatorUserId,
      evaluatedAt: item.evaluatedAt.toISOString(),
      personMonths: Number(item.personMonths ?? 0),
      outsourceCost: Number(item.outsourceCost ?? 0),
      reason: item.reason || '',
      status: item.status || 'draft',
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  }

  private async pfdAssertActiveFunction(functionId: number) {
    const functionItem = await this.pfdFunctionEntity.findOne({ where: { id: functionId, deletedAt: IsNull() } });
    if (!functionItem) throw new Error('功能资料不存在或已归档');
    return functionItem;
  }

  async readEvaluations(functionIdInput: unknown) {
    const functionId = pfdEvaluationId(functionIdInput, '功能 ID');
    const evaluations = await this.pfdEvaluationEntity.find({ where: { functionId }, order: { evaluatedAt: 'DESC', id: 'DESC' } });
    const valid = evaluations.filter(item => item.status !== 'archived');
    const averages = (field: 'personMonths' | 'outsourceCost') => {
      const values = valid.map(item => Number(item[field] ?? 0)).filter(value => value > 0);
      return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;
    };
    return {
      evaluations: evaluations.map(item => this.pfdToItem(item)),
      stats: {
        total: evaluations.length,
        active: valid.length,
        avgPersonMonths: averages('personMonths'),
        avgOutsourceCost: averages('outsourceCost'),
      },
    };
  }

  async createEvaluation(functionIdInput: unknown, evaluatorUserIdInput: unknown, input: PfdFunctionEvaluationInput) {
    const functionId = pfdEvaluationId(functionIdInput, '功能 ID');
    const evaluatorUserId = pfdEvaluationId(evaluatorUserIdInput, '当前登录用户 ID');
    await this.pfdAssertActiveFunction(functionId);
    const now = new Date();
    const saved = await this.pfdEvaluationEntity.save(Object.assign(new PfdFunctionEvaluationEntity(), {
      functionId,
      evaluatorUserId,
      evaluatedAt: pfdEvaluationDate(input?.evaluatedAt),
      personMonths: pfdEvaluationNumber(input?.personMonths, '人月'),
      outsourceCost: pfdEvaluationNumber(input?.outsourceCost, '外包费用'),
      reason: pfdEvaluationReason(input?.reason),
      status: 'draft' as const,
      createdAt: now,
      updatedAt: now,
    }));
    return this.pfdToItem(saved);
  }

  async updateEvaluation(idInput: unknown, input: PfdFunctionEvaluationInput) {
    const id = pfdEvaluationId(idInput, '评估 ID');
    const evaluation = await this.pfdEvaluationEntity.findOne({ where: { id } });
    if (!evaluation) throw new Error('评估记录不存在');
    if (evaluation.status === 'archived' && input?.status !== 'archived') throw new Error('已归档的评估记录不可修改');
    if (input?.evaluatedAt !== undefined) evaluation.evaluatedAt = pfdEvaluationDate(input.evaluatedAt);
    if (input?.personMonths !== undefined) evaluation.personMonths = pfdEvaluationNumber(input.personMonths, '人月');
    if (input?.outsourceCost !== undefined) evaluation.outsourceCost = pfdEvaluationNumber(input.outsourceCost, '外包费用');
    if (input?.reason !== undefined) evaluation.reason = pfdEvaluationReason(input.reason);
    if (input?.status !== undefined) {
      if (input.status !== 'archived' && input.status !== 'draft') throw new Error('评估状态无效');
      if (input.status === 'draft' && evaluation.status === 'archived') throw new Error('已归档的评估记录不可恢复');
      evaluation.status = input.status;
    }
    evaluation.updatedAt = new Date();
    return this.pfdToItem(await this.pfdEvaluationEntity.save(evaluation));
  }

  async deleteEvaluation(idInput: unknown) {
    const id = pfdEvaluationId(idInput, '评估 ID');
    const evaluation = await this.pfdEvaluationEntity.findOne({ where: { id } });
    if (!evaluation) throw new Error('评估记录不存在');
    if (evaluation.status === 'archived') throw new Error('已归档的评估记录不可删除');
    await this.pfdEvaluationEntity.delete(id);
    return { id, deleted: 1 };
  }

  /**
   * 延续旧详情“采纳即写回人月/外包费并归档评估”的业务语义，改为一个事务，
   * 不再把部分成功误报成完整采纳。
   */
  async adoptEvaluation(functionIdInput: unknown, evaluationIdInput: unknown) {
    const functionId = pfdEvaluationId(functionIdInput, '功能 ID');
    const evaluationId = pfdEvaluationId(evaluationIdInput, '评估 ID');
    return this.pfdEvaluationEntity.manager.transaction(async manager => {
      const functionRepository = manager.getRepository(PfdFunctionEntity);
      const evaluationRepository = manager.getRepository(PfdFunctionEvaluationEntity);
      const functionItem = await functionRepository.findOne({ where: { id: functionId, deletedAt: IsNull() } });
      if (!functionItem) throw new Error('功能资料不存在或已归档');
      const evaluation = await evaluationRepository.findOne({ where: { id: evaluationId, functionId } });
      if (!evaluation) throw new Error('评估记录不存在或不属于当前功能');
      if (evaluation.status === 'archived') throw new Error('已归档的评估记录不可采纳');
      const now = new Date();
      functionItem.personMonths = Number(evaluation.personMonths ?? 0);
      functionItem.outsourceCost = Number(evaluation.outsourceCost ?? 0);
      functionItem.adoptedEvaluationId = evaluation.id;
      functionItem.updatedAt = now;
      evaluation.status = 'archived';
      evaluation.updatedAt = now;
      await functionRepository.save(functionItem);
      await evaluationRepository.save(evaluation);
      return {
        function: {
          id: functionItem.id,
          personMonths: Number(functionItem.personMonths ?? 0),
          outsourceCost: Number(functionItem.outsourceCost ?? 0),
          adoptedEvaluationId: functionItem.adoptedEvaluationId,
        },
        evaluation: this.pfdToItem(evaluation),
      };
    });
  }
}
