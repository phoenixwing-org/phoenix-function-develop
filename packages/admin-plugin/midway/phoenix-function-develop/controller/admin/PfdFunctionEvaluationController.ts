import { Body, Get, Inject, Post, Provide, Query } from '@midwayjs/core';
import { BaseController, CoolController } from '@cool-midway/core';
import { Context } from '@midwayjs/koa';
import { PfdFunctionEvaluationService, type PfdFunctionEvaluationInput } from '../../service/PfdFunctionEvaluationService';

@Provide()
@CoolController('/admin/phoenix-function-develop')
export class PfdFunctionEvaluationController extends BaseController {
  @Inject()
  pfdFunctionEvaluationService: PfdFunctionEvaluationService;

  @Inject()
  ctx: Context;

  /** phoenix-function-develop:evaluation:read -> /evaluation/read。 */
  @Get('/evaluation/read', { summary: '读取功能评估记录和统计' })
  async read(@Query('functionId') functionId: number) {
    return this.ok(await this.pfdFunctionEvaluationService.readEvaluations(functionId));
  }

  /** 当前评估人只从 Host session 读取，客户端不能传入或覆盖用户 ID。 */
  @Post('/evaluation/create', { summary: '创建功能评估记录' })
  async create(@Body('functionId') functionId: number, @Body('data') data: PfdFunctionEvaluationInput) {
    return this.ok(await this.pfdFunctionEvaluationService.createEvaluation(functionId, Number(this.ctx.admin.userId), data));
  }

  @Post('/evaluation/update', { summary: '更新或归档功能评估记录' })
  async updateEvaluation(@Body('id') id: number, @Body('data') data: PfdFunctionEvaluationInput) {
    return this.ok(await this.pfdFunctionEvaluationService.updateEvaluation(id, data));
  }

  @Post('/evaluation/delete', { summary: '删除未归档功能评估记录' })
  async deleteEvaluation(@Body('id') id: number) {
    return this.ok(await this.pfdFunctionEvaluationService.deleteEvaluation(id));
  }

  /** 采纳会原子写回功能的人月/外包费并归档来源评估。 */
  @Post('/evaluation/adopt', { summary: '采纳功能评估记录' })
  async adopt(@Body('functionId') functionId: number, @Body('evaluationId') evaluationId: number) {
    return this.ok(await this.pfdFunctionEvaluationService.adoptEvaluation(functionId, evaluationId));
  }
}
