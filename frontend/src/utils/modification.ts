import type { FunctionItem } from '../api/data';

/**
 * 字段标签映射（中文标签）
 */
export const FIELD_LABELS: Record<string, string> = {
  function: '功能名称',
  competitor: '对标软件',
  competitorMore: '对标软件（更多）',
  targetYear: '目标年份',
  clientGroup: '自定义分组',
  tag: '标签',
  developGroup: '开发分组',
  phase: '阶段',
  personMonths: '人月数',
  outsourceCost: '外包费用（万元）',
  fatherFunctionId: '父功能ID',
  fatherFunction: '父功能',
  adoptedEvaluationId: '采纳评估ID',
};

/**
 * 可编辑的字段列表
 */
export const EDITABLE_FIELDS = [
  'function', 'competitor', 'competitorMore', 'targetYear', 'clientGroup',
  'tag', 'developGroup', 'phase', 'personMonths', 'outsourceCost',
  'fatherFunctionId', 'fatherFunction', 'adoptedEvaluationId'
] as const;

/**
 * 系统字段（不需要比较和显示）
 */
export const SYSTEM_FIELDS = [
  'id', 'createdAt', 'updatedAt', 'deletedAt', 'attributes', 'remark', 'requirementDetail'
] as const;

/**
 * 规范化值：统一处理空值
 * - 数字类型：null/undefined 视为 0
 * - 字符串类型：null/undefined/空字符串（trim 后）都视为空字符串 ""
 * - 其他类型：保持原样
 */
function normalizeEmptyValue(value: any, expectedType?: 'number' | 'string'): any {
  // 对于 null 和 undefined，根据期望类型处理
  if (value === null || value === undefined) {
    if (expectedType === 'number') return 0;
    if (expectedType === 'string') return '';
    // 如果原值是数字类型，返回 0
    if (typeof value === 'number') return 0;
    // 默认返回空字符串（字符串类型）
    return '';
  }
  
  // 对于字符串类型，trim 后处理
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' ? '' : trimmed;
  }
  
  // 其他类型保持原样
  return value;
}

/**
 * 判断两个值是否相等（处理 null、undefined、0、空字符串、对象等情况）
 * 注意：
 * - 数字类型：null、undefined 和 0 被视为相同
 * - 字符串类型：null、undefined 和空字符串（trim 后）被视为相同（都是 ""）
 * - 对象类型：使用 JSON.stringify 进行深度比较
 */
export function isValueChanged(oldValue: any, newValue: any): boolean {
  // 处理对象类型（包括数组）：使用 JSON.stringify 进行深度比较
  const isObjectType = (val: any) => val !== null && typeof val === 'object' && !Array.isArray(val);
  const isArrayType = Array.isArray;
  
  // 特殊处理：如果 oldValue 是对象，newValue 是 undefined 或 null，认为有变化
  if (isObjectType(oldValue) && (newValue === undefined || newValue === null)) {
    return true;
  }
  
  // 特殊处理：如果 oldValue 是 undefined 或 null，newValue 是对象，认为有变化
  if ((oldValue === undefined || oldValue === null) && isObjectType(newValue)) {
    return true;
  }
  
  if (isObjectType(oldValue) || isObjectType(newValue)) {
    // 如果一个是对象另一个不是，认为有变化
    if (isObjectType(oldValue) !== isObjectType(newValue)) {
      return true;
    }
    // 两个都是对象，使用 JSON.stringify 比较
    try {
      const oldStr = JSON.stringify(oldValue || {});
      const newStr = JSON.stringify(newValue || {});
      return oldStr !== newStr;
    } catch {
      // JSON.stringify 失败，回退到引用比较
      return oldValue !== newValue;
    }
  }
  
  if (isArrayType(oldValue) || isArrayType(newValue)) {
    // 如果一个是数组另一个不是，认为有变化
    if (isArrayType(oldValue) !== isArrayType(newValue)) {
      return true;
    }
    // 两个都是数组，使用 JSON.stringify 比较
    try {
      const oldStr = JSON.stringify(oldValue || []);
      const newStr = JSON.stringify(newValue || []);
      return oldStr !== newStr;
    } catch {
      // JSON.stringify 失败，回退到引用比较
      return oldValue !== newValue;
    }
  }
  
  // 判断期望的类型（如果原值或新值中有一个是数字，则按数字处理）
  const isNumberType = typeof oldValue === 'number' || typeof newValue === 'number';
  const isStringType = typeof oldValue === 'string' || typeof newValue === 'string';
  
  // 规范化值
  const normalizedOld = normalizeEmptyValue(oldValue, isNumberType ? 'number' : isStringType ? 'string' : undefined);
  const normalizedNew = normalizeEmptyValue(newValue, isNumberType ? 'number' : isStringType ? 'string' : undefined);
  
  // 数字类型：直接数值比较
  if (isNumberType && typeof normalizedOld === 'number' && typeof normalizedNew === 'number') {
    return normalizedOld !== normalizedNew;
  }
  
  // 字符串类型：直接字符串比较
  if (isStringType && typeof normalizedOld === 'string' && typeof normalizedNew === 'string') {
    return normalizedOld !== normalizedNew;
  }
  
  // 严格相等比较
  if (normalizedOld === normalizedNew) return false;
  
  // 类型不同，认为有变化
  if (typeof normalizedOld !== typeof normalizedNew) {
    return true;
  }
  
  // 其他情况，转换为字符串比较
  return String(normalizedOld) !== String(normalizedNew);
}

/**
 * 格式化字段值用于显示
 */
export function formatFieldValue(key: string, value: any): string {
  if (value === null || value === undefined) {
    return '-';
  }

  // 外包费用转换为万元
  if (key === 'outsourceCost' && typeof value === 'number') {
    return (value / 10000).toFixed(2);
  }

  // 人月数显示
  if (key === 'personMonths' && typeof value === 'number') {
    return value.toString();
  }

  return String(value);
}

/**
 * 获取字段标签
 */
export function getFieldLabel(key: string): string {
  return FIELD_LABELS[key] || key;
}

/**
 * 计算单个功能的修改内容
 * @param originalItem 原始数据
 * @param updateData 修改后的数据
 * @returns 修改的字段列表，如果没有修改返回空数组
 */
export function calculateChanges(
  originalItem: FunctionItem | undefined,
  updateData: Partial<FunctionItem>
): Array<{
  key: string;
  label: string;
  oldValue: string;
  newValue: string;
}> {
  // 过滤掉不应该显示的字段
  const filteredUpdateData: Record<string, any> = {};
  for (const [key, value] of Object.entries(updateData)) {
    // 跳过系统字段和不需要显示的字段
    if (SYSTEM_FIELDS.includes(key as any)) {
      continue;
    }
    // 只包含可显示的字段
    if ((EDITABLE_FIELDS as readonly string[]).includes(key)) {
      filteredUpdateData[key] = value;
    }
  }

  if (!originalItem) {
    // 如果没有原始值，只显示过滤后的字段
    return Object.entries(filteredUpdateData).map(([key, value]) => ({
      key,
      label: getFieldLabel(key),
      oldValue: '-',
      newValue: formatFieldValue(key, value),
    }));
  }

  const changes: Array<{
    key: string;
    label: string;
    oldValue: string;
    newValue: string;
  }> = [];

  // 遍历过滤后的修改字段，只显示实际有变化的
  for (const [key, newValue] of Object.entries(filteredUpdateData)) {
    const oldValue = (originalItem as any)[key];

    // 比较值是否真的改变了
    if (isValueChanged(oldValue, newValue)) {
      changes.push({
        key,
        label: getFieldLabel(key),
        oldValue: formatFieldValue(key, oldValue),
        newValue: formatFieldValue(key, newValue),
      });
    }
  }

  return changes;
}

/**
 * 计算实际修改的字段（只包含真正变化的字段）
 * @param originalItem 原始数据
 * @param newData 新数据
 * @param options 选项配置
 * @param options.excludeFields 排除的字段列表（不参与比较和返回）
 * @param options.clearableStringFields 可清空的字符串字段列表（即使为空字符串也要传递）
 * @returns 修改的字段数据（Partial<FunctionItem>），如果没有修改返回空对象
 */
export function calculateModifiedFields(
  originalItem: FunctionItem | undefined,
  newData: Partial<FunctionItem>,
  options?: {
    excludeFields?: string[];
    clearableStringFields?: string[];
    onlyEditableFields?: boolean;
  }
): Partial<FunctionItem> {
  const excludeFields = options?.excludeFields || [];
  const clearableStringFields = options?.clearableStringFields || [];
  const onlyEditableFields = options?.onlyEditableFields ?? false;

  if (!originalItem) {
    // 如果没有原始值，返回所有字段（排除指定字段）
    const updateData: Partial<FunctionItem> = {};
    const fieldsToCheck = onlyEditableFields 
      ? EDITABLE_FIELDS 
      : Object.keys(newData) as Array<keyof FunctionItem>;
    
    for (const key of fieldsToCheck) {
      if (excludeFields.includes(key as string)) {
        continue;
      }
      const value = (newData as any)[key];
      if (value !== undefined) {
        // 对于可清空的字符串字段，即使值为 undefined、null 或空字符串，也要传递
        if (clearableStringFields.includes(key as string)) {
          if (value === null || value === undefined || value === '') {
            updateData[key] = '' as any;
          } else {
            updateData[key] = value;
          }
        } else {
          updateData[key] = value;
        }
      }
    }
    return updateData;
  }

  const updateData: Partial<FunctionItem> = {};

  // 确定要检查的字段列表
  // 注意：如果 newData 中某个字段是 undefined，Object.keys 不会包含它，所以需要显式检查 attributes
  const baseFields = onlyEditableFields 
    ? [...EDITABLE_FIELDS] as Array<keyof FunctionItem>
    : [...new Set([...Object.keys(originalItem), ...Object.keys(newData)])] as Array<keyof FunctionItem>;
  
  // 确保 attributes 字段被包含（即使 newData 中没有，因为可能是 undefined）
  const fieldsToCheck: Array<keyof FunctionItem> = baseFields.includes('attributes' as keyof FunctionItem) 
    ? baseFields 
    : [...baseFields, 'attributes' as keyof FunctionItem];

  // 遍历字段，找出真正变化的字段
  for (const key of fieldsToCheck) {
    if (excludeFields.includes(key as string)) {
      continue;
    }
    
    const newValue = (newData as any)[key];
    const oldValue = (originalItem as any)[key];

    // 比较值是否真的改变了
    if (isValueChanged(oldValue, newValue)) {
      // 对于可清空的字符串字段，即使值为 undefined、null 或空字符串，也要传递
      if (clearableStringFields.includes(key as string)) {
        if (newValue === null || newValue === undefined || newValue === '') {
          updateData[key] = '' as any;
        } else {
          updateData[key] = newValue;
        }
      } else if (key === 'attributes') {
        // 特殊处理 attributes：如果从有值变为 undefined，传递 null 给后端
        if (oldValue && (newValue === undefined || newValue === null)) {
          updateData[key] = null as any;
        } else {
          updateData[key] = newValue;
        }
      } else {
        updateData[key] = newValue;
      }
    }
  }

  // 检查是否有新增的字段（在 newData 中但不在 originalItem 中）
  for (const key in newData) {
    if (excludeFields.includes(key)) {
      continue;
    }
    
    // 如果 onlyEditableFields 为 true，只检查 EDITABLE_FIELDS 中的字段
    if (onlyEditableFields && !(EDITABLE_FIELDS as readonly string[]).includes(key)) {
      continue;
    }
    
    if (!(key in originalItem)) {
      const currentValue = (newData as any)[key];
      if (currentValue !== undefined) {
        if (clearableStringFields.includes(key)) {
          if (currentValue === null || currentValue === undefined || currentValue === '') {
            updateData[key as keyof FunctionItem] = '' as any;
          } else {
            updateData[key as keyof FunctionItem] = currentValue;
          }
        } else {
          updateData[key as keyof FunctionItem] = currentValue;
        }
      }
    }
  }

  return updateData;
}

/**
 * 批量计算修改内容（以 id 为 key）
 * @param modifications 修改数据映射，key 为 id，value 为修改后的数据
 * @param getOriginalItem 获取原始数据的函数
 * @returns 修改内容映射，key 为 id，value 为修改的字段列表
 */
export function calculateBatchChanges(
  modifications: Map<number, Partial<FunctionItem>> | Record<number, Partial<FunctionItem>>,
  getOriginalItem: (id: number) => FunctionItem | undefined
): Record<number, Array<{
  key: string;
  label: string;
  oldValue: string;
  newValue: string;
}>> {
  const result: Record<number, Array<{
    key: string;
    label: string;
    oldValue: string;
    newValue: string;
  }>> = {};

  // 处理 Map 或 Record
  const entries: Array<[number, Partial<FunctionItem>]> = modifications instanceof Map 
    ? Array.from(modifications.entries())
    : Object.entries(modifications).map(([id, data]) => [Number(id), data as Partial<FunctionItem>]);

  for (const [id, updateData] of entries) {
    const originalItem = getOriginalItem(id);
    const changes = calculateChanges(originalItem, updateData);
    if (changes.length > 0) {
      result[id] = changes;
    }
  }

  return result;
}

/**
 * 批量计算实际修改的字段（以 id 为 key）
 * @param modifications 修改数据映射，key 为 id，value 为修改后的数据
 * @param getOriginalItem 获取原始数据的函数
 * @returns 实际修改的字段映射，key 为 id，value 为修改的字段数据
 */
export function calculateBatchModifiedFields(
  modifications: Map<number, Partial<FunctionItem>> | Record<number, Partial<FunctionItem>>,
  getOriginalItem: (id: number) => FunctionItem | undefined
): Record<number, Partial<FunctionItem>> {
  const result: Record<number, Partial<FunctionItem>> = {};

  // 处理 Map 或 Record
  const entries: Array<[number, Partial<FunctionItem>]> = modifications instanceof Map 
    ? Array.from(modifications.entries())
    : Object.entries(modifications).map(([id, data]) => [Number(id), data as Partial<FunctionItem>]);

  for (const [id, updateData] of entries) {
    const originalItem = getOriginalItem(id);
    const modifiedFields = calculateModifiedFields(originalItem, updateData);
    if (Object.keys(modifiedFields).length > 0) {
      result[id] = modifiedFields;
    }
  }

  return result;
}

