/**
 * FunctionDetailView 工具函数
 * 从 FunctionDetailView.vue 中提取的工具函数
 */

import type { FunctionItem } from '../api/data';

/**
 * 检查是否有未保存的更改
 */
export function hasUnsavedChanges(
  originalData: FunctionItem | null | undefined,
  currentData: Partial<FunctionItem>
): boolean {
  if (!originalData) return false;
  
  // 检查关键字段是否有变化
  const fieldsToCheck: Array<keyof FunctionItem> = [
    'function',
    'competitor',
    'competitorMore',
    'targetYear',
    'clientGroup',
    'tag',
    'developGroup',
    'phase',
    'fatherFunctionId',
    'fatherFunction',
    'remark',
    'requirementDetail',
    'outsourceCost',
    'attributes',
  ];

  for (const field of fieldsToCheck) {
    const oldValue = (originalData as any)[field];
    const newValue = (currentData as any)[field];
    
    if (oldValue !== newValue) {
      // 特殊处理：attributes 可能是对象，需要深度比较
      if (field === 'attributes') {
        if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
          return true;
        }
      } else {
        return true;
      }
    }
  }

  return false;
}

/**
 * 初始化表单数据
 */
export function initFormData(functionData: FunctionItem | null | undefined): Partial<FunctionItem> {
  if (!functionData) {
    return {
      function: '',
      competitor: '',
      competitorMore: '',
      targetYear: new Date().getFullYear(),
      clientGroup: '',
      tag: '',
      developGroup: '',
      phase: '',
      fatherFunctionId: undefined,
      fatherFunction: '',
      personMonths: undefined,
      outsourceCost: 0,
      remark: '',
      requirementDetail: '',
      attributes: null,
    };
  }

  return {
    ...functionData,
    outsourceCost: functionData.outsourceCost ?? 0,
    attributes: functionData.attributes ?? null,
  };
}

