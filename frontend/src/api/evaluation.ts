import api from './request';

export interface Evaluation {
  id: number;
  functionId: number;
  evaluator: string;
  evaluatorRealName?: string; // 评估人真实姓名（通过联表查询获取）
  evaluatedAt: string;
  personMonths?: number;
  outsourceCost?: number;
  reason?: string;
  status?: 'draft' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface CreateEvaluationParams {
  functionId: number;
  evaluator: string;
  evaluatedAt?: string;
  personMonths?: number;
  outsourceCost?: number;
  reason: string;
}

export interface UpdateEvaluationParams {
  evaluator?: string;
  evaluatedAt?: string;
  personMonths?: number;
  outsourceCost?: number;
  reason?: string;
  status?: 'draft' | 'archived';
}

export interface EvaluationStats {
  total: number;
  evaluators: string[];
  avgPersonMonths?: number;
  avgOutsourceCost?: number;
}

export const evaluationApi = {
  // 创建评估记录
  createEvaluation: (params: CreateEvaluationParams) =>
    api.post<{ code: number; data: Evaluation; message: string }>('/api/evaluations', params),

  // 获取功能的评估记录
  getEvaluations: (functionId: number) =>
    api.get<{ code: number; data: Evaluation[]; message: string }>('/api/evaluations', {
      params: { functionId },
    }),

  // 获取评估统计信息
  getEvaluationStats: (functionId: number) =>
    api.get<{ code: number; data: EvaluationStats; message: string }>('/api/evaluations/stats', {
      params: { functionId },
    }),

  // 更新评估记录
  updateEvaluation: (id: number, params: UpdateEvaluationParams) =>
    api.put<{ code: number; data: Evaluation; message: string }>(`/api/evaluations/${id}`, params),

  // 删除评估记录
  deleteEvaluation: (id: number) =>
    api.delete<{ code: number; data: null; message: string }>(`/api/evaluations/${id}`),

  // 根据 ID 获取评估记录
  getEvaluationById: (id: number) =>
    api.get<{ code: number; data: Evaluation | null; message: string }>(`/api/evaluations/${id}`),
};

