import { service } from '/@/cool';
import type { PfdPlanScheduleData } from '../midway-types/PfdPlanScheduleTypes';

const PFD_MODULE_API_PREFIX = 'admin/phoenix-function-develop';

/** 与 `phoenix-function-develop:plan:read` 精确对应的计划只读入口。 */
export async function pfdFetchPlanSchedule(): Promise<PfdPlanScheduleData> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/plan/read`,
    method: 'GET',
  }) as Promise<PfdPlanScheduleData>;
}
