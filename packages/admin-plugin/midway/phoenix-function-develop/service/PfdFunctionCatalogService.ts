import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { PfdFunctionConfigEntity } from '../entity/PfdFunctionConfigEntity';
import { PfdFunctionEntity } from '../entity/PfdFunctionEntity';
import {
  pfdFindMismatchedFunctionFields,
} from '../domain/PfdFunctionChangeSet';

export type PfdFunctionMutationInput = Partial<{
  function: string;
  competitor: string;
  competitorMore: string | null;
  targetYear: number | string | null;
  phase: string | null;
  personMonths: number | string | null;
  outsourceCost: number | string | null;
  clientGroup: string;
  tag: string | null;
  developGroup: string;
  fatherFunctionId: number | string | null;
  fatherFunction: string | null;
  attributes: Record<string, unknown> | null;
  remark: string | null;
  requirementDetail: string | null;
  adoptedEvaluationId: number | string | null;
}>;

type PfdCatalogItem = {
  id: number;
  function: string;
  competitor: string;
  competitorMore?: string;
  targetYear: number;
  phase?: string;
  personMonths: number;
  outsourceCost: number;
  clientGroup: string;
  tag: string;
  developGroup: string;
  fatherFunctionId: number;
  fatherFunction?: string;
  attributes: Record<string, unknown>;
  remark: string;
  requirementDetail: string;
  adoptedEvaluationId: number;
  updatedAt: string | null;
  deletedAt: string | null;
};

const pfdCurrentYear = () => new Date().getFullYear();

function pfdCleanNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function pfdCleanInteger(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function pfdCleanText(value: unknown): string | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  return String(value);
}

@Provide()
export class PfdFunctionCatalogService {
  @InjectEntityModel(PfdFunctionEntity)
  pfdFunctionEntity: Repository<PfdFunctionEntity>;

  @InjectEntityModel(PfdFunctionConfigEntity)
  pfdFunctionConfigEntity: Repository<PfdFunctionConfigEntity>;

  private pfdToCatalogItem(item: PfdFunctionEntity): PfdCatalogItem {
    return {
      id: item.id,
      function: item.functionName,
      competitor: item.competitor,
      competitorMore: item.competitorMore,
      targetYear: item.targetYear,
      phase: item.phase,
      personMonths: Number(item.personMonths ?? 0),
      outsourceCost: Number(item.outsourceCost ?? 0),
      clientGroup: item.clientGroup,
      tag: item.tag,
      developGroup: item.developGroup,
      fatherFunctionId: item.fatherFunctionId,
      fatherFunction: item.fatherFunctionName,
      attributes: item.attributes || {},
      remark: item.remark || '',
      requirementDetail: item.requirementDetail || '',
      adoptedEvaluationId: item.adoptedEvaluationId ?? 0,
      updatedAt: item.updatedAt?.toISOString() || null,
      deletedAt: item.deletedAt?.toISOString() || null,
    };
  }

  private pfdCreateEntity(input: PfdFunctionMutationInput): Partial<PfdFunctionEntity> {
    return {
      functionName: input.function || '',
      competitor: input.competitor || '',
      competitorMore: pfdCleanText(input.competitorMore),
      targetYear: pfdCleanInteger(input.targetYear, pfdCurrentYear()) || pfdCurrentYear(),
      phase: pfdCleanText(input.phase),
      personMonths: pfdCleanNumber(input.personMonths),
      outsourceCost: pfdCleanNumber(input.outsourceCost),
      clientGroup: input.clientGroup || '',
      tag: input.tag === null || input.tag === undefined ? '' : String(input.tag),
      developGroup: input.developGroup || '',
      fatherFunctionId: pfdCleanInteger(input.fatherFunctionId),
      fatherFunctionName: pfdCleanText(input.fatherFunction),
      attributes: input.attributes === null ? undefined : input.attributes,
      remark: pfdCleanText(input.remark) || '',
      requirementDetail: pfdCleanText(input.requirementDetail) || '',
      adoptedEvaluationId: pfdCleanInteger(input.adoptedEvaluationId),
      updatedAt: new Date(),
    };
  }

  private pfdUpdateEntity(input: PfdFunctionMutationInput): Partial<PfdFunctionEntity> {
    const next: Partial<PfdFunctionEntity> = {};
    if (input.function !== undefined) next.functionName = input.function || '';
    if (input.competitor !== undefined) next.competitor = input.competitor || '';
    if (input.competitorMore !== undefined) next.competitorMore = pfdCleanText(input.competitorMore);
    if (input.targetYear !== undefined) next.targetYear = pfdCleanInteger(input.targetYear, pfdCurrentYear()) || pfdCurrentYear();
    if (input.phase !== undefined) next.phase = pfdCleanText(input.phase);
    if (input.personMonths !== undefined) next.personMonths = pfdCleanNumber(input.personMonths);
    if (input.outsourceCost !== undefined) next.outsourceCost = pfdCleanNumber(input.outsourceCost);
    if (input.clientGroup !== undefined) next.clientGroup = input.clientGroup || '';
    if (input.tag !== undefined) next.tag = input.tag === null ? '' : String(input.tag);
    if (input.developGroup !== undefined) next.developGroup = input.developGroup || '';
    if (input.fatherFunctionId !== undefined) next.fatherFunctionId = pfdCleanInteger(input.fatherFunctionId);
    if (input.fatherFunction !== undefined) next.fatherFunctionName = pfdCleanText(input.fatherFunction);
    if (input.attributes !== undefined) next.attributes = input.attributes || undefined;
    if (input.remark !== undefined) next.remark = pfdCleanText(input.remark) || '';
    if (input.requirementDetail !== undefined) next.requirementDetail = pfdCleanText(input.requirementDetail) || '';
    if (input.adoptedEvaluationId !== undefined) next.adoptedEvaluationId = pfdCleanInteger(input.adoptedEvaluationId);
    return next;
  }

  async readCatalog() {
    const functions = await this.pfdFunctionEntity.find({
      where: { deletedAt: IsNull() },
      order: { id: 'ASC' },
    });
    const config = await this.pfdFunctionConfigEntity.findOne({
      where: { configKey: 'functionListColumns' },
    });
    return {
      functions: functions.map(item => this.pfdToCatalogItem(item)),
      functionListColumns: Array.isArray(config?.configValue)
        ? config?.configValue
        : undefined,
    };
  }

  async createFunction(input: PfdFunctionMutationInput) {
    if (!input || typeof input !== 'object') throw new Error('数据不能为空');
    const saved = await this.pfdFunctionEntity.save(this.pfdCreateEntity(input));
    return this.pfdToCatalogItem(saved);
  }

  async updateFunction(id: number, input: PfdFunctionMutationInput) {
    if (!Number.isInteger(id) || id <= 0) throw new Error('ID 不能为空');
    if (!input || typeof input !== 'object') throw new Error('数据不能为空');
    const existing = await this.pfdFunctionEntity.findOne({ where: { id, deletedAt: IsNull() } });
    if (!existing) throw new Error(`未找到 ID 为 ${id} 的记录`);
    const patch = this.pfdUpdateEntity(input);
    if (Object.keys(patch).length === 0) return { ...this.pfdToCatalogItem(existing), _noChange: true };
    const current = this.pfdToCatalogItem(existing) as Record<string, unknown>;
    const next = this.pfdToCatalogItem({ ...existing, ...patch } as PfdFunctionEntity) as Record<string, unknown>;
    const changed = pfdFindMismatchedFunctionFields(current, next);
    if (changed.length === 0) return { ...this.pfdToCatalogItem(existing), _noChange: true };
    Object.assign(existing, patch, { updatedAt: new Date() });
    const saved = await this.pfdFunctionEntity.save(existing);
    return this.pfdToCatalogItem(saved);
  }
}
