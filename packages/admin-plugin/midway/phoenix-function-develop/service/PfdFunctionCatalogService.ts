import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { PfdFunctionConfigEntity } from '../entity/PfdFunctionConfigEntity';
import { PfdFunctionEntity } from '../entity/PfdFunctionEntity';
import {
  pfdFindMismatchedFunctionFields,
} from '../domain/PfdFunctionChangeSet';
import {
  pfdBuildFunctionImportPreview,
  type PfdFunctionImportItem,
} from '../domain/PfdFunctionImport';
import {
  pfdBuildLegacyFunctionBackupPreview,
  type PfdLegacyFunctionBackupPreview,
} from '../domain/PfdLegacyFunctionBackup';
import { pfdBuildFunctionBackupExport } from '../domain/PfdFunctionBackupExport';

type PfdFunctionImportFile = { data: Buffer; filename?: string };
type PfdFunctionImportRuntime = {
  pfdBuildFunctionFileImportPreview(file: PfdFunctionImportFile): Promise<ReturnType<typeof pfdBuildFunctionImportPreview>>;
};
const pfdFunctionImportRuntime = require('../runtime/PfdFunctionImportExcelRuntime.cjs') as PfdFunctionImportRuntime;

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

type PfdLegacyFunctionBackupImportPreview = {
  dryRun: true;
  total: number;
  ids: number[];
  canCommit: boolean;
  existingCount: number;
  sample: PfdFunctionImportItem[];
  source: PfdLegacyFunctionBackupPreview['source'];
  schemaVersion: number | null;
  producer: PfdLegacyFunctionBackupPreview['producer'];
  createdAt: string | null;
  integrity: PfdLegacyFunctionBackupPreview['normalizedIntegrity'];
  corrections: PfdLegacyFunctionBackupPreview['corrections'];
};

const pfdCurrentYear = () => new Date().getFullYear();
/** 与 manifest 同步；导出的 functions-only 备份必须标记实际插件版本。 */
const PFD_FUNCTION_PLUGIN_VERSION = '0.2.1-admin.20';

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

  /**
   * Legacy 的删除语义是软删除。批量操作先在同一事务中核对所有目标仍为
   * 活跃记录，避免把部分成功误报为完整归档；不删除评估、计划或 Host 数据。
   */
  async deleteFunctions(inputIds: readonly number[]) {
    const ids = [...new Set(inputIds.map(id => Number(id)).filter(id => Number.isInteger(id) && id > 0))];
    if (!ids.length) throw new Error('请选择至少一条功能资料');
    return this.pfdFunctionEntity.manager.transaction(async manager => {
      const repository = manager.getRepository(PfdFunctionEntity);
      const targets = await repository.find({ where: ids.map(id => ({ id, deletedAt: IsNull() })) });
      if (targets.length !== ids.length) throw new Error('部分功能资料不存在或已归档，请刷新后重试');
      const deletedAt = new Date();
      for (const target of targets) Object.assign(target, { deletedAt, updatedAt: deletedAt });
      await repository.save(targets);
      return { ids, deleted: targets.length, deletedAt: deletedAt.toISOString() };
    });
  }

  async previewFunctionImport(input: unknown, file?: PfdFunctionImportFile) {
    const preview = file ? await pfdFunctionImportRuntime.pfdBuildFunctionFileImportPreview(file) : pfdBuildFunctionImportPreview(input);
    const existingCount = await this.pfdFunctionEntity.count();
    return {
      dryRun: true,
      total: preview.total,
      ids: preview.ids,
      canCommit: existingCount === 0,
      existingCount,
      sample: preview.items.slice(0, 20),
    };
  }

  /**
   * 保持 Legacy 的安全导入语义：仅空库、保留源 ID、同一事务内全量插入。
   * 不提供覆盖/合并模式；旧库迁移应由受控运维流程先生成 JSON/XLSX，再走此入口。
   */
  async importFunctions(input: unknown, file?: PfdFunctionImportFile) {
    const preview = file ? await pfdFunctionImportRuntime.pfdBuildFunctionFileImportPreview(file) : pfdBuildFunctionImportPreview(input);
    return this.pfdImportFunctionItems(preview.items, preview.total, preview.ids);
  }

  /**
   * 版本化备份包的只读预览。仅 functions 数据集可通过领域层白名单；
   * 不接收 plan/config/evaluation/action/user/permission，也不写入数据库。
   */
  async previewLegacyFunctionBackup(input: unknown): Promise<PfdLegacyFunctionBackupImportPreview> {
    const preview = pfdBuildLegacyFunctionBackupPreview(input);
    const existingCount = await this.pfdFunctionEntity.count();
    return {
      dryRun: true,
      total: preview.total,
      ids: preview.ids,
      canCommit: existingCount === 0,
      existingCount,
      sample: preview.items.slice(0, 20),
      source: preview.source,
      schemaVersion: preview.schemaVersion,
      producer: preview.producer,
      createdAt: preview.createdAt,
      integrity: preview.normalizedIntegrity,
      corrections: preview.corrections,
    };
  }

  /**
   * 只读导出当前可见功能资料为 functions-only v1 包。
   * 用户、权限、字典、计划、配置、评估和历史不属于该数据集。
   */
  async exportLegacyFunctionBackup() {
    const functions = await this.pfdFunctionEntity.find({
      where: { deletedAt: IsNull() },
      order: { id: 'ASC' },
    });
    return pfdBuildFunctionBackupExport(
      functions.map(item => this.pfdToCatalogItem(item)),
      PFD_FUNCTION_PLUGIN_VERSION,
      new Date().toISOString(),
    );
  }

  /**
   * 仅向空库恢复已预览的 functions-only 备份包；调用方 capability 由 Pah
   * 强制，领域校验和数据库空表检查分别在事务前、事务内重复执行。
   */
  async restoreLegacyFunctionBackup(input: unknown) {
    const preview = pfdBuildLegacyFunctionBackupPreview(input);
    return this.pfdImportFunctionItems(preview.items, preview.total, preview.ids);
  }

  private async pfdImportFunctionItems(
    items: readonly PfdFunctionImportItem[],
    total: number,
    ids: number[],
  ) {
    return this.pfdFunctionEntity.manager.transaction(async manager => {
      const repository = manager.getRepository(PfdFunctionEntity);
      const existingCount = await repository.count();
      if (existingCount > 0) throw new Error(`数据库已有 ${existingCount} 条功能资料；仅允许向空库导入`);

      const now = new Date();
      const entities = items.map(item => Object.assign(new PfdFunctionEntity(), {
        id: item.id,
        ...this.pfdCreateEntity(item),
        updatedAt: now,
      }));
      await repository.save(entities);
      await manager.query(
        "SELECT setval(pg_get_serial_sequence('phoenix_function', 'id'), COALESCE((SELECT MAX(id) FROM phoenix_function), 1), true)",
      );
      return { total, inserted: total, updated: 0, ids };
    });
  }
}
