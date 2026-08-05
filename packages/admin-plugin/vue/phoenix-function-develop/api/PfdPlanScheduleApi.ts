import { service } from '/@/cool';
import type { PfdPlanScheduleData, PfdPlanScheduleAutoArrangeUpdate, PfdPlanScheduleImportResult, PfdPlanScheduleMutationInput } from '../midway-types/PfdPlanScheduleTypes';

const PFD_MODULE_API_PREFIX = 'admin/phoenix-function-develop';

/** 与 `phoenix-function-develop:plan:read` 精确对应的计划只读入口。 */
export async function pfdFetchPlanSchedule(): Promise<PfdPlanScheduleData> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/plan/read`,
    method: 'GET',
  }) as Promise<PfdPlanScheduleData>;
}

/** 只保存自动排列草稿中的最小名称/日期补丁，不提交会软删除其他计划的全量快照。 */
export async function pfdSavePlanAutoArrange(updates: PfdPlanScheduleAutoArrangeUpdate[]): Promise<{ count: number }> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/plan/save`,
    method: 'POST',
    data: { updates },
  }) as Promise<{ count: number }>;
}

export async function pfdCreatePlan(data: PfdPlanScheduleMutationInput): Promise<PfdPlanScheduleData['plans'][number]> {
  return service.request({ url: `${PFD_MODULE_API_PREFIX}/plan/create`, method: 'POST', data: { data } }) as Promise<PfdPlanScheduleData['plans'][number]>;
}

export async function pfdUpdatePlan(id: number, data: PfdPlanScheduleMutationInput): Promise<PfdPlanScheduleData['plans'][number]> {
  return service.request({ url: `${PFD_MODULE_API_PREFIX}/plan/update`, method: 'POST', data: { id, data } }) as Promise<PfdPlanScheduleData['plans'][number]>;
}

export async function pfdDeletePlan(id: number): Promise<{ id: number }> {
  return service.request({ url: `${PFD_MODULE_API_PREFIX}/plan/delete`, method: 'POST', data: { id } }) as Promise<{ id: number }>;
}

/** Legacy“导入计划”：由服务端按当前功能资料和人月规则原子生成同年度计划。 */
export async function pfdImportPlans(targetYear: number, functionIds: number[]): Promise<PfdPlanScheduleImportResult> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/plan/import`,
    method: 'POST',
    data: { data: { targetYear, functionIds } },
  }) as Promise<PfdPlanScheduleImportResult>;
}
