import { Controller, Post, Get, Put, Delete, Body, Query, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { EvaluationService } from './evaluation.service';
import { EvaluationEntity } from '../database/entities/evaluation.entity';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserEntity } from '../database/entities/user.entity';

type EvaluationWithRealName = EvaluationEntity & { evaluatorRealName?: string };

@Controller('api/evaluations')
@UseGuards(AuthGuard) // 所有接口都需要认证
export class EvaluationController {
  constructor(private readonly evaluationService: EvaluationService) {}

  /**
   * 创建评估记录
   */
  @Post()
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以创建评估
  @Permissions('evaluation.create')
  async createEvaluation(
    @Body() body: {
      functionId: number;
      evaluator: string;
      evaluatedAt?: string;
      personMonths?: number;
      outsourceCost?: number;
      reason: string;
    },
    @CurrentUser() user: UserEntity,
  ): Promise<{ code: number; data: EvaluationEntity; message: string }> {
    const evaluation = await this.evaluationService.createEvaluation({
      functionId: body.functionId,
      evaluator: user.username,
      evaluatedAt: body.evaluatedAt ? new Date(body.evaluatedAt) : undefined,
      personMonths: body.personMonths !== null && body.personMonths !== undefined ? body.personMonths : 0,
      outsourceCost: body.outsourceCost !== null && body.outsourceCost !== undefined ? body.outsourceCost : 0,
      reason: body.reason,
    });

    return {
      code: 200,
      data: evaluation,
      message: '创建成功',
    };
  }

  /**
   * 获取功能的评估记录
   */
  @Get()
  @UseGuards(PermissionGuard)
  @Permissions('evaluation.view')
  async getEvaluations(@Query('functionId', ParseIntPipe) functionId: number): Promise<{ code: number; data: EvaluationWithRealName[]; message: string }> {
    const evaluations = await this.evaluationService.getEvaluationsByFunction(functionId);
    return {
      code: 200,
      data: evaluations,
      message: '查询成功',
    };
  }

  /**
   * 获取评估统计信息
   */
  @Get('stats')
  @UseGuards(PermissionGuard)
  @Permissions('evaluation.stats')
  async getEvaluationStats(@Query('functionId', ParseIntPipe) functionId: number): Promise<{
    code: number;
    data: {
      total: number;
      evaluators: string[];
      avgPersonMonths?: number;
      avgOutsourceCost?: number;
    };
    message: string;
  }> {
    const stats = await this.evaluationService.getEvaluationStats(functionId);
    return {
      code: 200,
      data: stats,
      message: '查询成功',
    };
  }

  /**
   * 更新评估记录
   */
  @Put(':id')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以更新评估
  @Permissions('evaluation.update')
  async updateEvaluation(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Partial<{
      evaluator: string;
      evaluatedAt: string;
      personMonths: number;
      outsourceCost: number;
      reason: string;
      status: string;
    }>,
  ): Promise<{ code: number; data: EvaluationEntity; message: string }> {
    const updateData: Partial<EvaluationEntity> = {};
    
    // 评估人是创建时由服务端认证上下文确定的审计身份，不允许通过更新请求改写。
    if (body.evaluatedAt !== undefined) {
      updateData.evaluatedAt = new Date(body.evaluatedAt);
    }
    if (body.personMonths !== undefined) {
      updateData.personMonths = body.personMonths !== null && body.personMonths !== undefined ? body.personMonths : 0;
    }
    if (body.outsourceCost !== undefined) {
      updateData.outsourceCost = body.outsourceCost !== null && body.outsourceCost !== undefined ? body.outsourceCost : 0;
    }
    if (body.reason !== undefined) {
      updateData.reason = body.reason;
    }
    if (body.status !== undefined) {
      updateData.status = body.status;
    }

    const evaluation = await this.evaluationService.updateEvaluation(id, updateData);
    return {
      code: 200,
      data: evaluation,
      message: '更新成功',
    };
  }

  /**
   * 删除评估记录
   */
  @Delete(':id')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以删除评估
  @Permissions('evaluation.delete')
  async deleteEvaluation(@Param('id', ParseIntPipe) id: number): Promise<{ code: number; data: null; message: string }> {
    await this.evaluationService.deleteEvaluation(id);
    return {
      code: 200,
      data: null,
      message: '删除成功',
    };
  }

  /**
   * 根据 ID 获取评估记录
   */
  @Get(':id')
  @UseGuards(PermissionGuard)
  @Permissions('evaluation.view')
  async getEvaluationById(@Param('id', ParseIntPipe) id: number): Promise<{ code: number; data: EvaluationWithRealName | null; message: string }> {
    const evaluation = await this.evaluationService.getEvaluationById(id);
    return {
      code: 200,
      data: evaluation,
      message: '查询成功',
    };
  }
}
