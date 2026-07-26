import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EvaluationEntity } from '../database/entities/evaluation.entity';
import { UserEntity } from '../database/entities/user.entity';
import { PHOENIX_TABLE } from '../database/constants';

@Injectable()
export class EvaluationService {
  constructor(
    @InjectRepository(EvaluationEntity)
    private readonly evaluationRepository: Repository<EvaluationEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  /**
   * 创建评估记录
   */
  async createEvaluation(params: {
    functionId: number;
    evaluator: string;
    evaluatedAt?: Date;
    personMonths?: number;
    outsourceCost?: number;
    reason: string;
    status?: string;
  }): Promise<EvaluationEntity> {
    const evaluation = this.evaluationRepository.create({
      functionId: params.functionId,
      evaluator: params.evaluator,
      evaluatedAt: params.evaluatedAt || new Date(),
      personMonths: params.personMonths,
      outsourceCost: params.outsourceCost,
      reason: params.reason,
      status: params.status || 'draft',
    });

    return await this.evaluationRepository.save(evaluation);
  }

  /**
   * 获取某个功能的所有评估记录（联表查询用户真实姓名）
   */
  async getEvaluationsByFunction(functionId: number): Promise<(EvaluationEntity & { evaluatorRealName?: string })[]> {
    const queryRunner = this.evaluationRepository.manager.connection.createQueryRunner();
    try {
      const results = await queryRunner.query(
        `
        SELECT 
          e.id,
          e."functionId" as "functionId",
          e.evaluator,
          e."evaluatedAt" as "evaluatedAt",
          e."personMonths" as "personMonths",
          e."outsourceCost" as "outsourceCost",
          e.reason,
          e.status,
          e."createdAt" as "createdAt",
          e."updatedAt" as "updatedAt",
          u."realName" as "evaluatorRealName"
        FROM ${PHOENIX_TABLE.EVALUATION} e
        LEFT JOIN ${PHOENIX_TABLE.USER} u ON u.username = e.evaluator
        WHERE e."functionId" = $1
        ORDER BY e."evaluatedAt" DESC
        `,
        [functionId],
      );

      return results.map((row: any) => ({
        id: row.id,
        functionId: row.functionId,
        evaluator: row.evaluator,
        evaluatedAt: row.evaluatedAt,
        personMonths: row.personMonths,
        outsourceCost: row.outsourceCost,
        reason: row.reason,
        status: row.status,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        evaluatorRealName: row.evaluatorRealName || null,
      }));
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * 更新评估记录
   */
  async updateEvaluation(id: number, params: Partial<EvaluationEntity>): Promise<EvaluationEntity> {
    const existing = await this.evaluationRepository.findOne({
      where: { id },
    });
    if (!existing) {
      throw new Error('评估记录不存在');
    }
    
    // 如果状态为 archived，不允许修改
    if (existing.status === 'archived' && params.status !== 'archived') {
      throw new Error('已归档的评估记录不可修改');
    }
    
    await this.evaluationRepository.update(id, params);
    const evaluation = await this.evaluationRepository.findOne({
      where: { id },
    });
    if (!evaluation) {
      throw new Error('评估记录不存在');
    }
    return evaluation;
  }

  /**
   * 删除评估记录
   */
  async deleteEvaluation(id: number): Promise<void> {
    const evaluation = await this.evaluationRepository.findOne({
      where: { id },
    });
    if (!evaluation) {
      throw new Error('评估记录不存在');
    }
    if (evaluation.status === 'archived') {
      throw new Error('已归档的评估记录不可删除');
    }
    await this.evaluationRepository.delete(id);
  }

  /**
   * 获取评估统计信息
   */
  async getEvaluationStats(functionId: number): Promise<{
    total: number;
    evaluators: string[];
    avgPersonMonths?: number;
    avgOutsourceCost?: number;
  }> {
    const evaluations = await this.getEvaluationsByFunction(functionId);

    const evaluators = [...new Set(evaluations.map((e) => e.evaluator))];
    // 只基于不为0的记录计算平均值（排除 null、undefined 和 0）
    const personMonthsValues = evaluations
      .map((e) => e.personMonths)
      .filter((v): v is number => v != null && Number(v) !== 0);
    const outsourceCostValues = evaluations
      .map((e) => e.outsourceCost)
      .filter((v): v is number => v != null && Number(v) !== 0);

    let avgPersonMonths: number | undefined;
    if (personMonthsValues.length > 0) {
      avgPersonMonths = personMonthsValues.reduce((sum, val) => sum + Number(val), 0) / personMonthsValues.length;
    }

    let avgOutsourceCost: number | undefined;
    if (outsourceCostValues.length > 0) {
      avgOutsourceCost = outsourceCostValues.reduce((sum, val) => sum + Number(val), 0) / outsourceCostValues.length;
    }

    return {
      total: evaluations.length,
      evaluators,
      avgPersonMonths,
      avgOutsourceCost,
    };
  }

  /**
   * 根据 ID 获取评估记录（联表查询用户真实姓名）
   */
  async getEvaluationById(id: number): Promise<(EvaluationEntity & { evaluatorRealName?: string }) | null> {
    const queryRunner = this.evaluationRepository.manager.connection.createQueryRunner();
    try {
      const results = await queryRunner.query(
        `
        SELECT 
          e.id,
          e."functionId" as "functionId",
          e.evaluator,
          e."evaluatedAt" as "evaluatedAt",
          e."personMonths" as "personMonths",
          e."outsourceCost" as "outsourceCost",
          e.reason,
          e.status,
          e."createdAt" as "createdAt",
          e."updatedAt" as "updatedAt",
          u."realName" as "evaluatorRealName"
        FROM ${PHOENIX_TABLE.EVALUATION} e
        LEFT JOIN ${PHOENIX_TABLE.USER} u ON u.username = e.evaluator
        WHERE e.id = $1
        LIMIT 1
        `,
        [id],
      );

      if (results.length === 0) {
        return null;
      }

      const row = results[0];
      return {
        id: row.id,
        functionId: row.functionId,
        evaluator: row.evaluator,
        evaluatedAt: row.evaluatedAt,
        personMonths: row.personMonths,
        outsourceCost: row.outsourceCost,
        reason: row.reason,
        status: row.status,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        evaluatorRealName: row.evaluatorRealName || null,
      };
    } finally {
      await queryRunner.release();
    }
  }
}

