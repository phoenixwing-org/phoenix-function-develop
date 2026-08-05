import { service } from '/@/cool';

const PFD_MODULE_API_PREFIX = 'admin/phoenix-function-develop';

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

export type PfdFunctionEvaluationInput = Partial<{
  evaluatedAt: string;
  personMonths: number;
  outsourceCost: number;
  reason: string;
  status: 'draft' | 'archived';
}>;

export type PfdFunctionEvaluationReadResult = {
  evaluations: PfdFunctionEvaluationItem[];
  stats: { total: number; active: number; avgPersonMonths: number | null; avgOutsourceCost: number | null };
};

export async function pfdFetchFunctionEvaluations(functionId: number): Promise<PfdFunctionEvaluationReadResult> {
  return service.request({ url: `${PFD_MODULE_API_PREFIX}/evaluation/read`, method: 'GET', params: { functionId } }) as Promise<PfdFunctionEvaluationReadResult>;
}

export async function pfdCreateFunctionEvaluation(functionId: number, data: PfdFunctionEvaluationInput): Promise<PfdFunctionEvaluationItem> {
  return service.request({ url: `${PFD_MODULE_API_PREFIX}/evaluation/create`, method: 'POST', data: { functionId, data } }) as Promise<PfdFunctionEvaluationItem>;
}

export async function pfdUpdateFunctionEvaluation(id: number, data: PfdFunctionEvaluationInput): Promise<PfdFunctionEvaluationItem> {
  return service.request({ url: `${PFD_MODULE_API_PREFIX}/evaluation/update`, method: 'POST', data: { id, data } }) as Promise<PfdFunctionEvaluationItem>;
}

export async function pfdDeleteFunctionEvaluation(id: number): Promise<{ id: number; deleted: number }> {
  return service.request({ url: `${PFD_MODULE_API_PREFIX}/evaluation/delete`, method: 'POST', data: { id } }) as Promise<{ id: number; deleted: number }>;
}

export async function pfdAdoptFunctionEvaluation(functionId: number, evaluationId: number): Promise<{
  function: { id: number; personMonths: number; outsourceCost: number; adoptedEvaluationId: number };
  evaluation: PfdFunctionEvaluationItem;
}> {
  return service.request({ url: `${PFD_MODULE_API_PREFIX}/evaluation/adopt`, method: 'POST', data: { functionId, evaluationId } }) as Promise<{
    function: { id: number; personMonths: number; outsourceCost: number; adoptedEvaluationId: number };
    evaluation: PfdFunctionEvaluationItem;
  }>;
}
