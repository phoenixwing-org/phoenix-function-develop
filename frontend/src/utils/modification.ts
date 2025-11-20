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
 * 判断两个值是否相等（处理 null、undefined、0、空字符串等情况）
 */
export function isValueChanged(oldValue: any, newValue: any): boolean {
  // 如果两个值都是 undefined 或 null，认为没有变化
  if ((oldValue === undefined || oldValue === null) && (newValue === undefined || newValue === null)) {
    return false;
  }
  
  // 严格相等比较
  if (oldValue === newValue) return false;

  // 对于数字类型，进行数值比较（处理 0 和 null/undefined 的情况）
  if (typeof oldValue === 'number' && typeof newValue === 'number') {
    return oldValue !== newValue;
  }
  
  // 对于数字类型，处理 null/undefined 和 0 的情况
  if ((oldValue === null || oldValue === undefined) && newValue === 0) return false;
  if (oldValue === 0 && (newValue === null || newValue === undefined)) return false;

  // 对于字符串，进行字符串比较（处理空字符串和 null/undefined）
  const oldStr = String(oldValue ?? '');
  const newStr = String(newValue ?? '');
  if (oldStr === newStr) return false;
  
  // 如果都是空字符串或都是 '-'，认为没有变化
  if ((oldStr === '' || oldStr === '-') && (newStr === '' || newStr === '-')) return false;

  return true;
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
  }
): Partial<FunctionItem> {
  const excludeFields = options?.excludeFields || [];
  const clearableStringFields = options?.clearableStringFields || [];

  if (!originalItem) {
    // 如果没有原始值，返回所有可编辑字段（排除指定字段）
    const updateData: Partial<FunctionItem> = {};
    for (const key of EDITABLE_FIELDS) {
      if (excludeFields.includes(key)) {
        continue;
      }
      const value = (newData as any)[key];
      if (value !== undefined) {
        // 对于可清空的字符串字段，即使值为 undefined、null 或空字符串，也要传递
        if (clearableStringFields.includes(key)) {
          if (value === null || value === undefined || value === '') {
            updateData[key as keyof FunctionItem] = '' as any;
          } else {
            updateData[key as keyof FunctionItem] = value;
          }
        } else {
          updateData[key as keyof FunctionItem] = value;
        }
      }
    }
    return updateData;
  }

  const updateData: Partial<FunctionItem> = {};

  // 遍历可编辑字段，找出真正变化的字段
  for (const key of EDITABLE_FIELDS) {
    if (excludeFields.includes(key)) {
      continue;
    }
    
    const newValue = (newData as any)[key];
    const oldValue = (originalItem as any)[key];

    // 比较值是否真的改变了
    if (isValueChanged(oldValue, newValue)) {
      // 对于可清空的字符串字段，即使值为 undefined、null 或空字符串，也要传递
      if (clearableStringFields.includes(key)) {
        if (newValue === null || newValue === undefined || newValue === '') {
          updateData[key as keyof FunctionItem] = '' as any;
        } else {
          updateData[key as keyof FunctionItem] = newValue;
        }
      } else {
        updateData[key as keyof FunctionItem] = newValue;
      }
    }
  }

  // 检查是否有新增的字段（在 newData 中但不在 originalItem 中）
  for (const key in newData) {
    if (excludeFields.includes(key)) {
      continue;
    }
    
    if (!(key in originalItem) && (EDITABLE_FIELDS as readonly string[]).includes(key)) {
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

