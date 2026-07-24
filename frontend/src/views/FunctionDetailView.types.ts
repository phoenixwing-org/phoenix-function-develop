/**
 * FunctionDetailView 类型定义
 * 从 FunctionDetailView.vue 中提取的类型
 */

import type { FunctionItem } from '../api/data';
import type { Evaluation, CreateEvaluationParams } from '../api/evaluation';
import type { Action } from '../api/action';

export interface FunctionDetailViewProps {
  function?: FunctionItem | null;
  editMode?: boolean;
  isNew?: boolean;
}

export interface FunctionDetailViewEmits {
  save: [data: FunctionItem | Partial<FunctionItem>];
  close: [];
  'update:edit-mode': [value: boolean];
}

export interface FormData extends Omit<Partial<FunctionItem>, 'attributes'> {
  function: string;
  competitor?: string;
  competitorMore?: string;
  targetYear?: number;
  clientGroup?: string;
  tag?: string;
  developGroup?: string;
  phase?: string;
  fatherFunctionId?: number;
  fatherFunction?: string;
  personMonths?: number;
  outsourceCost?: number;
  remark?: string;
  requirementDetail?: string;
  attributes?: Record<string, any> | null;
}

export interface EvaluationFormData {
  personMonths?: number;
  outsourceCost?: number;
  reason: string;
}

export type { FunctionItem, Evaluation, CreateEvaluationParams, Action };
