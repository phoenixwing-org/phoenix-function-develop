export type PfdFunctionImportItem = {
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
  attributes?: Record<string, unknown>;
  remark?: string;
  requirementDetail?: string;
  adoptedEvaluationId: number;
};

export type PfdFunctionImportPreview = {
  total: number;
  ids: number[];
  items: PfdFunctionImportItem[];
};

const PFD_IMPORT_MAX_ROWS = 5000;

function pfdImportText(value: unknown, field: string, row: number, required = false): string | undefined {
  if (value === null || value === undefined || value === '') {
    if (required) throw new Error(`第 ${row} 行缺少必填字段：${field}`);
    return undefined;
  }
  return String(value);
}

function pfdImportNumber(value: unknown, field: string, row: number, fallback = 0): number {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`第 ${row} 行字段 ${field} 必须是有效数字`);
  return parsed;
}

function pfdImportInteger(value: unknown, field: string, row: number, fallback = 0): number {
  const parsed = pfdImportNumber(value, field, row, fallback);
  if (!Number.isInteger(parsed)) throw new Error(`第 ${row} 行字段 ${field} 必须是整数`);
  return parsed;
}

function pfdImportObject(value: unknown, field: string, row: number): Record<string, unknown> | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error(`第 ${row} 行字段 ${field} 必须是对象`);
  return value as Record<string, unknown>;
}

/**
 * 与 Legacy 空库导入一致：ID 必须由源文件提供、不可重复；业务字段在写库前完整校验。
 * 该函数不访问数据库，实际“表必须为空”和事务由 service 负责。
 */
export function pfdBuildFunctionImportPreview(input: unknown): PfdFunctionImportPreview {
  if (!Array.isArray(input)) throw new Error('导入数据必须是 JSON 数组或等价 Excel 行数组');
  if (input.length === 0) throw new Error('导入数据不能为空');
  if (input.length > PFD_IMPORT_MAX_ROWS) throw new Error(`单次最多导入 ${PFD_IMPORT_MAX_ROWS} 条记录`);

  const ids = new Set<number>();
  const items = input.map((raw, index) => {
    const row = index + 1;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(`第 ${row} 行必须是对象`);
    const item = raw as Record<string, unknown>;
    const id = pfdImportInteger(item.id, 'id', row);
    if (id <= 0) throw new Error(`第 ${row} 行字段 id 必须大于 0`);
    if (ids.has(id)) throw new Error(`导入数据存在重复 ID：${id}`);
    ids.add(id);

    const targetYear = pfdImportInteger(item.targetYear, 'targetYear', row);
    if (targetYear <= 0) throw new Error(`第 ${row} 行字段 targetYear 必须大于 0`);
    return {
      id,
      function: pfdImportText(item.function, 'function', row, true)!,
      competitor: pfdImportText(item.competitor, 'competitor', row, true)!,
      competitorMore: pfdImportText(item.competitorMore, 'competitorMore', row),
      targetYear,
      phase: pfdImportText(item.phase, 'phase', row),
      personMonths: pfdImportNumber(item.personMonths, 'personMonths', row),
      outsourceCost: pfdImportNumber(item.outsourceCost, 'outsourceCost', row),
      clientGroup: pfdImportText(item.clientGroup, 'clientGroup', row, true)!,
      tag: pfdImportText(item.tag, 'tag', row, true)!,
      developGroup: pfdImportText(item.developGroup, 'developGroup', row, true)!,
      fatherFunctionId: pfdImportInteger(item.fatherFunctionId, 'fatherFunctionId', row),
      fatherFunction: pfdImportText(item.fatherFunction, 'fatherFunction', row),
      attributes: pfdImportObject(item.attributes, 'attributes', row),
      remark: pfdImportText(item.remark, 'remark', row),
      requirementDetail: pfdImportText(item.requirementDetail, 'requirementDetail', row),
      adoptedEvaluationId: pfdImportInteger(item.adoptedEvaluationId, 'adoptedEvaluationId', row),
    } satisfies PfdFunctionImportItem;
  });

  return { total: items.length, ids: [...ids].sort((left, right) => left - right), items };
}
