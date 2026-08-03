import { Get, Inject, Provide } from '@midwayjs/core';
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
}
