/**
 * 功能评估相关逻辑 Composable
 * 从 FunctionDetailView.vue 中提取
 */

import { ref, computed, watch, type MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import { message } from '../utils/message';
import { evaluationApi, type Evaluation, type CreateEvaluationParams } from '../api/evaluation';
import { useAuthStore } from '../stores/authStore';
import type { FunctionItem } from '../api/data';
import {
  pfdCreateCancelledEvaluationAdoption,
  pfdExecuteEvaluationAdoption,
  type PfdEvaluationAdoptionOutcome,
} from '../domain/PfdEvaluationAdoption';

export function useFunctionEvaluation(functionId: MaybeRefOrGetter<number | undefined>) {
  const authStore = useAuthStore();
  
  const evaluations = ref<Evaluation[]>([]);
  const evaluationDialogVisible = ref(false);
  const editingEvaluationId = ref<number | null>(null);
  const adoptAverageDialogVisible = ref(false);
  const pfdAdoptionBusy = ref(false);
  
  // 响应式的 functionId
  const currentFunctionId = computed(() => toValue(functionId));
  
  const evaluationForm = ref<CreateEvaluationParams>({
    functionId: currentFunctionId.value || 0,
    evaluator: authStore.user?.username || '用户',
    evaluatedAt: new Date().toISOString(),
    personMonths: 6,
    outsourceCost: 0,
    reason: '',
  });
  const evaluationFormEvaluatorLabel = computed(() => {
    if (editingEvaluationId.value) {
      const evaluation = evaluations.value.find(
        item => item.id === editingEvaluationId.value,
      );
      return evaluation?.evaluatorRealName
        || evaluation?.evaluator
        || evaluationForm.value.evaluator
        || '未知';
    }
    return authStore.user?.realName
      || authStore.user?.username
      || evaluationForm.value.evaluator
      || '未知';
  });

  // 外包费用万元输入的计算属性
  const evaluationFormOutsourceCostWan = computed({
    get: () => {
      const cost = evaluationForm.value.outsourceCost ?? 0;
      return cost / 10000;
    },
    set: (value: number) => {
      evaluationForm.value.outsourceCost = value * 10000;
    }
  });

  // 加载评估记录
  const loadEvaluations = async () => {
    const id = currentFunctionId.value;
    if (!id) {
      evaluations.value = []; // 清空评估记录
      return;
    }
    try {
      const res = await evaluationApi.getEvaluations(id);
      if (res.data.code === 200) {
        evaluations.value = res.data.data;
      }
    } catch (error) {
      console.error('加载评估记录失败:', error);
      evaluations.value = []; // 出错时也清空
    }
  };

  // 监听 functionId 变化，自动重新加载评估记录
  watch(currentFunctionId, (newId, oldId) => {
    // 当 functionId 变化时，清空旧数据并重新加载
    if (newId !== oldId) {
      evaluations.value = []; // 先清空，避免显示错误的评估记录
      if (newId) {
        loadEvaluations();
      }
    } else if (newId && oldId === undefined) {
      // 初始化时，如果 functionId 有值，也要加载
      loadEvaluations();
    }
  }, { immediate: true }); // 立即执行，确保初始化时也能加载

  // 显示评估对话框
  const showEvaluationDialog = () => {
    const id = currentFunctionId.value;
    if (!id) {
      message.warning('功能ID不存在');
      return;
    }
    editingEvaluationId.value = null;
    const now = new Date();
    evaluationForm.value = {
      functionId: id,
      evaluator: authStore.user?.username || '用户',
      evaluatedAt: now.toISOString(),
      personMonths: 6,
      outsourceCost: 0,
      reason: '',
    };
    evaluationDialogVisible.value = true;
  };

  // 编辑评估
  const handleEditEvaluation = (evaluation: Evaluation) => {
    if (evaluation.status === 'archived') {
      message.warning('已归档的评估记录不可编辑');
      return;
    }

    editingEvaluationId.value = evaluation.id;

    const personMonths = evaluation.personMonths
      ? (typeof evaluation.personMonths === 'string' ? parseFloat(evaluation.personMonths) : Number(evaluation.personMonths))
      : undefined;
    const outsourceCost = evaluation.outsourceCost
      ? (typeof evaluation.outsourceCost === 'string' ? parseFloat(evaluation.outsourceCost) : Number(evaluation.outsourceCost))
      : undefined;

    evaluationForm.value = {
      functionId: evaluation.functionId,
      evaluator: evaluation.evaluator || '用户',
      evaluatedAt: evaluation.evaluatedAt,
      personMonths: personMonths,
      outsourceCost: outsourceCost,
      reason: evaluation.reason || '',
    };
    evaluationDialogVisible.value = true;
  };

  // 保存评估
  const handleSaveEvaluation = async (formRef: any) => {
    if (!formRef) return;

    try {
      await formRef.validate();

      // 验证人月数范围
      if (evaluationForm.value.personMonths !== undefined && evaluationForm.value.personMonths !== null) {
        if (evaluationForm.value.personMonths < 0) {
          message.error('人月数不能小于0');
          return;
        }
        if (evaluationForm.value.personMonths > 10000) {
          message.error('人月数不能超过10000');
          return;
        }
      }

      // 验证外包费用范围（单位：元）
      if (evaluationForm.value.outsourceCost !== undefined && evaluationForm.value.outsourceCost !== null) {
        if (evaluationForm.value.outsourceCost < 0) {
          message.error('外包费用不能小于0');
          return;
        }
        if (evaluationForm.value.outsourceCost > 10000000000) { // 100亿元
          message.error('外包费用不能超过1000000万元（100亿元）');
          return;
        }
      }

      if (!evaluationForm.value.personMonths && !evaluationForm.value.outsourceCost) {
        message.warning('请至少填写人月数或外包费用');
        return;
      }

      const id = currentFunctionId.value;
      if (!id) {
        message.warning('功能ID不存在');
        return;
      }

      if (editingEvaluationId.value) {
        // 检查是否已归档
        const editingEvaluation = evaluations.value.find(e => e.id === editingEvaluationId.value);
        if (editingEvaluation?.status === 'archived') {
          message.warning('已归档的评估记录不可修改');
          return;
        }

        // 更新
        const res = await evaluationApi.updateEvaluation(editingEvaluationId.value, {
          evaluatedAt: evaluationForm.value.evaluatedAt,
          personMonths: evaluationForm.value.personMonths,
          outsourceCost: evaluationForm.value.outsourceCost,
          reason: evaluationForm.value.reason,
        });
        if (res.data.code === 200) {
          message.success('更新成功');
          evaluationDialogVisible.value = false;
          await loadEvaluations();
        } else {
          message.error(res.data.message || '更新失败');
        }
      } else {
        // 创建
        const res = await evaluationApi.createEvaluation(evaluationForm.value);
        if (res.data.code === 200) {
          message.success('创建成功');
          evaluationDialogVisible.value = false;
          await loadEvaluations();
        } else {
          message.error(res.data.message || '创建失败');
        }
      }
    } catch (error: any) {
      if (error.message !== 'validation failed') {
        message.error(error.response?.data?.message || '保存失败');
      }
    }
  };

  // 删除评估
  const handleDeleteEvaluation = async (id: number) => {
    try {
      // 检查是否已归档
      const evaluation = evaluations.value.find(e => e.id === id);
      if (evaluation?.status === 'archived') {
        message.warning('已归档的评估记录不可删除');
        return;
      }

      const { ElMessageBox } = await import('element-plus');
      await ElMessageBox.confirm('确定要删除这条评估记录吗？', '确认删除', {
        type: 'warning',
      });
      
      const res = await evaluationApi.deleteEvaluation(id);
      if (res.data.code === 200) {
        message.success('删除成功');
        await loadEvaluations();
      } else {
        message.error(res.data.message || '删除失败');
      }
    } catch (error: any) {
      if (error !== 'cancel') {
        message.error(error.response?.data?.message || '删除失败');
      }
    }
  };

  // 采纳评估
  const pfdPerformAdoptEvaluation = async (
    evaluation: Evaluation,
    functionItem: FunctionItem,
    onSave?: (data: FunctionItem) => void,
  ): Promise<PfdEvaluationAdoptionOutcome<FunctionItem>> => {
    const id = currentFunctionId.value;
    if (typeof id !== 'number' || functionItem.id !== id) {
      message.warning('功能ID不存在或与当前详情不一致');
      return {
        kind: 'failed',
        failedStep: 'update-function',
        error: new Error('功能ID不存在或与当前详情不一致'),
      };
    }

    const evaluatorName = evaluation.evaluatorRealName || evaluation.evaluator || '未知';
    const confirmMessage = `确定要采纳 ${evaluatorName} 的评估吗？\n\n` +
      (evaluation.personMonths ? `人月数：${evaluation.personMonths}\n` : '') +
      (evaluation.outsourceCost ? `外包费用：${(evaluation.outsourceCost / 10000).toFixed(2)}万元\n` : '') +
      (evaluation.reason ? `\n评估理由：${evaluation.reason}` : '');

    try {
      const { ElMessageBox } = await import('element-plus');
      await ElMessageBox.confirm(
        confirmMessage.trim(),
        '确认采纳评估',
        {
          type: 'warning',
          confirmButtonText: '确定采纳',
          cancelButtonText: '取消',
        },
      );
    } catch (error) {
      if (error === 'cancel' || error === 'close') {
        return pfdCreateCancelledEvaluationAdoption();
      }
      message.error('无法确认采纳操作');
      return {
        kind: 'failed',
        failedStep: 'update-function',
        error,
      };
    }

    const { dataApi } = await import('../api/data');
    const outcome = await pfdExecuteEvaluationAdoption(
      functionItem,
      evaluation,
      {
        updateFunction: async (functionId, patch) =>
          (await dataApi.updateFunction(functionId, patch)).data,
        archiveEvaluation: async evaluationId =>
          (await evaluationApi.updateEvaluation(evaluationId, { status: 'archived' })).data,
      },
    );

    if (outcome.kind === 'complete' || outcome.kind === 'partial') {
      onSave?.(outcome.item);
      await loadEvaluations();
    }

    if (outcome.kind === 'complete') {
      message.success('采纳成功');
    } else if (outcome.kind === 'partial') {
      console.error('功能已更新，但评估归档失败:', outcome.error);
      message.error('功能已更新，但评估归档失败');
    } else if (outcome.kind === 'failed') {
      const errorText = outcome.error instanceof Error
        ? outcome.error.message
        : '采纳失败';
      message.error(errorText || '采纳失败');
    }

    return outcome;
  };

  const handleAdoptEvaluation = async (
    evaluation: Evaluation,
    functionItem: FunctionItem,
    onSave?: (data: FunctionItem) => void,
  ): Promise<PfdEvaluationAdoptionOutcome<FunctionItem>> => {
    if (pfdAdoptionBusy.value) {
      message.info('采纳操作正在进行');
      return { kind: 'blocked', reason: 'busy' };
    }

    pfdAdoptionBusy.value = true;
    try {
      return await pfdPerformAdoptEvaluation(evaluation, functionItem, onSave);
    } finally {
      pfdAdoptionBusy.value = false;
    }
  };

  // 归档评估
  const handleArchiveEvaluation = async (evaluation: Evaluation) => {
    try {
      const id = currentFunctionId.value;
      if (!id) {
        message.warning('功能ID不存在');
        return;
      }

      if (evaluation.status === 'archived') {
        message.warning('该评估记录已归档');
        return;
      }

      const evaluatorName = evaluation.evaluatorRealName || evaluation.evaluator || '未知';
      const { ElMessageBox } = await import('element-plus');
      await ElMessageBox.confirm(
        `确定要归档 ${evaluatorName} 的评估吗？\n\n归档后，该评估记录将不可编辑或删除。`,
        '确认归档',
        {
          type: 'warning',
          confirmButtonText: '确定归档',
          cancelButtonText: '取消'
        }
      );

      // 归档评估记录
      try {
        await evaluationApi.updateEvaluation(evaluation.id, {
          status: 'archived',
        });

        // 记录归档Action
        try {
          const { actionApi } = await import('../api/action');
          await actionApi.createAction({
            module: 'function',
            targetId: id,
            actionType: 'edit',
            changes: {},
            description: `归档评估：${evaluation.evaluator}的评估`,
          });
        } catch (error) {
          console.error('记录Action失败:', error);
        }

        message.success('归档成功');

        // 重新加载评估记录
        await loadEvaluations();
      } catch (error: any) {
        message.error(error.response?.data?.message || '归档失败');
      }
    } catch (error: any) {
      if (error !== 'cancel') {
        message.error(error.response?.data?.message || '归档失败');
      }
    }
  };

  // 计算人月平均值（只基于不为0的记录）
  const calculatePersonMonthsAverage = (): { average: number | null; count: number } => {
    const validValues = evaluations.value
      .map(e => {
        const val = e.personMonths;
        if (val === null || val === undefined) return null;
        const num = typeof val === 'string' ? parseFloat(val) : Number(val);
        return isNaN(num) ? null : num;
      })
      .filter((v): v is number => v !== null && v !== 0); // 排除 null、undefined 和 0

    if (validValues.length === 0) return { average: null, count: 0 };
    const sum = validValues.reduce((acc, val) => acc + val, 0);
    return { average: parseFloat((sum / validValues.length).toFixed(1)), count: validValues.length };
  };

  // 计算费用平均值（只基于不为0的记录）
  const calculateOutsourceCostAverage = (): { average: number | null; count: number } => {
    const validValues = evaluations.value
      .map(e => {
        const val = e.outsourceCost;
        if (val === null || val === undefined) return null;
        const num = typeof val === 'string' ? parseFloat(val) : Number(val);
        return isNaN(num) ? null : num;
      })
      .filter((v): v is number => v !== null && v !== 0); // 排除 null、undefined 和 0

    if (validValues.length === 0) return { average: null, count: 0 };
    const sum = validValues.reduce((acc, val) => acc + val, 0);
    return { average: Math.round(sum / validValues.length), count: validValues.length };
  };

  const avgPersonMonths = computed(() => calculatePersonMonthsAverage().average);
  const avgOutsourceCost = computed(() => calculateOutsourceCostAverage().average);
  const personMonthsCount = computed(() => calculatePersonMonthsAverage().count);
  const outsourceCostCount = computed(() => calculateOutsourceCostAverage().count);

  // 显示采纳平均值对话框
  const showAdoptAverageDialog = () => {
    const id = currentFunctionId.value;
    if (!id) {
      message.warning('功能ID不存在');
      return;
    }

    if (evaluations.value.length === 0) {
      message.warning('没有评估记录');
      return;
    }

    if (evaluations.value.length <= 1) {
      message.warning('至少需要2条评估记录才能计算平均值');
      return;
    }

    const personMonthsResult = calculatePersonMonthsAverage();
    const outsourceCostResult = calculateOutsourceCostAverage();

    if (personMonthsResult.average === null && outsourceCostResult.average === null) {
      message.warning('没有可用的评估数据');
      return;
    }

    adoptAverageDialogVisible.value = true;
  };

  // 创建平均值评估记录
  const handleCreateAverageEvaluation = async () => {
    try {
      const id = currentFunctionId.value;
      if (!id) {
        message.warning('功能ID不存在');
        return;
      }

      const personMonthsResult = calculatePersonMonthsAverage();
      const outsourceCostResult = calculateOutsourceCostAverage();

      if (personMonthsResult.average === null && outsourceCostResult.average === null) {
        message.warning('没有可用的评估数据');
        return;
      }

      const res = await evaluationApi.createEvaluation({
        functionId: id,
        evaluator: authStore.user?.username || '系统',
        evaluatedAt: new Date().toISOString(),
        personMonths: personMonthsResult.average ?? undefined,
        outsourceCost: outsourceCostResult.average ?? undefined,
        reason: `平均值评估（人月：${personMonthsResult.count}条，费用：${outsourceCostResult.count}条）`,
      });

      if (res.data.code === 200) {
        message.success('平均值评估记录创建成功，可以继续采纳');
        adoptAverageDialogVisible.value = false;
        await loadEvaluations();
      } else {
        message.error(res.data.message || '创建失败');
      }
    } catch (error: any) {
      message.error(error.response?.data?.message || '创建失败');
    }
  };

  return {
    evaluations,
    evaluationDialogVisible,
    editingEvaluationId,
    adoptAverageDialogVisible,
    pfdAdoptionBusy,
    evaluationForm,
    evaluationFormEvaluatorLabel,
    evaluationFormOutsourceCostWan,
    avgPersonMonths,
    avgOutsourceCost,
    personMonthsCount,
    outsourceCostCount,
    loadEvaluations,
    showEvaluationDialog,
    handleEditEvaluation,
    handleSaveEvaluation,
    handleDeleteEvaluation,
    handleAdoptEvaluation,
    handleArchiveEvaluation,
    showAdoptAverageDialog,
    handleCreateAverageEvaluation,
    calculatePersonMonthsAverage,
    calculateOutsourceCostAverage,
  };
}
