import { Body, Get, Inject, Post, Provide } from '@midwayjs/core';
import { BaseController, CoolController } from '@cool-midway/core';
import { PfdPlanScheduleService } from '../../service/PfdPlanScheduleService';

@Provide()
@CoolController('/admin/phoenix-function-develop')
export class PfdPlanScheduleController extends BaseController {
  @Inject()
  pfdPlanScheduleService: PfdPlanScheduleService;

  /** phoenix-function-develop:plan:read -> /admin/phoenix-function-develop/plan/read。 */
  @Get('/plan/read', { summary: '读取年度计划与项目排期' })
  async read() {
    return this.ok(await this.pfdPlanScheduleService.readSchedule());
  }

  /** phoenix-function-develop:plan:save -> /admin/phoenix-function-develop/plan/save。 */
  @Post('/plan/save', { summary: '保存年度计划自动排列草稿' })
  async saveAutoArrange(@Body('updates') updates: unknown) {
    return this.ok(await this.pfdPlanScheduleService.saveAutoArrange(updates));
  }

  /** manifest capability: phoenix-function-develop:plan:create。 */
  @Post('/plan/create', { summary: '创建年度计划' })
  async create(@Body('data') data: unknown) {
    return this.ok(await this.pfdPlanScheduleService.createPlan(data));
  }

  /** manifest capability: phoenix-function-develop:plan:update。 */
  @Post('/plan/update', { summary: '更新年度计划' })
  async updatePlan(@Body('id') id: unknown, @Body('data') data: unknown) {
    return this.ok(await this.pfdPlanScheduleService.updatePlan(id, data));
  }

  /** manifest capability: phoenix-function-develop:plan:delete。 */
  @Post('/plan/delete', { summary: '软删除年度计划' })
  async deletePlan(@Body('id') id: unknown) {
    return this.ok(await this.pfdPlanScheduleService.deletePlan(id));
  }

  /** manifest capability: phoenix-function-develop:plan:import。 */
  @Post('/plan/import', { summary: '从 Function 基础资料批量导入年度计划' })
  async importPlans(@Body('data') data: unknown) {
    return this.ok(await this.pfdPlanScheduleService.importPlans(data));
  }
}
