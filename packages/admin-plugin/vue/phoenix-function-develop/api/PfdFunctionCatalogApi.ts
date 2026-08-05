import { service } from '/@/cool';

export type PfdFunctionCatalogItem = {
  id?: number;
  function: string;
  competitor: string;
  competitorMore?: string;
  targetYear: number;
  phase?: string;
  personMonths?: number | null;
  outsourceCost?: number | null;
  clientGroup: string;
  tag: string;
  developGroup: string;
  fatherFunctionId?: number;
  fatherFunction?: string;
  attributes?: Record<string, unknown>;
  remark?: string;
  requirementDetail?: string;
  adoptedEvaluationId?: number;
  adoptedEvaluator?: string;
  deletedAt?: string | null;
  updatedAt?: string | null;
};

export type PfdFunctionCatalogResponse = {
  functions: PfdFunctionCatalogItem[];
  functionListColumns?: Array<{
    prop: string;
    label: string;
    width?: number;
    fixed?: 'left' | 'right';
    visible?: boolean;
    sortable?: boolean;
  }>;
};

export type PfdFunctionMutationInput = Partial<Omit<PfdFunctionCatalogItem, 'id' | 'updatedAt' | 'deletedAt'>>;

const PFD_MODULE_API_PREFIX = 'admin/phoenix-function-develop';

/** 只读首纵切只调用与 Host capability 完全同名的 endpoint。 */
export async function pfdFetchFunctionCatalog(): Promise<PfdFunctionCatalogResponse> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/function/read`,
    method: 'GET',
  }) as Promise<PfdFunctionCatalogResponse>;
}

/** 写入端点和 Pah capability 严格按 colon → slash 映射。 */
export async function pfdCreateFunction(data: PfdFunctionMutationInput): Promise<PfdFunctionCatalogItem> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/function/create`,
    method: 'POST',
    data: { data },
  }) as Promise<PfdFunctionCatalogItem>;
}

export async function pfdUpdateFunction(
  id: number,
  data: PfdFunctionMutationInput,
): Promise<PfdFunctionCatalogItem & { _noChange?: boolean }> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/function/update`,
    method: 'POST',
    data: { id, data },
  }) as Promise<PfdFunctionCatalogItem & { _noChange?: boolean }>;
}

/** 旧产品的删除仍为软删除；调用者在 UI 侧完成明确确认。 */
export async function pfdDeleteFunctions(ids: readonly number[]): Promise<{ ids: number[]; deleted: number; deletedAt: string }> {
  return service.request({
    url: `${PFD_MODULE_API_PREFIX}/function/delete`,
    method: 'POST',
    data: { ids },
  }) as Promise<{ ids: number[]; deleted: number; deletedAt: string }>;
}
