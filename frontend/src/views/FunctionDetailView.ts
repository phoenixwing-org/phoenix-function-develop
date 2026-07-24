/**
 * FunctionDetailView 业务逻辑
 * 从 FunctionDetailView.vue 中提取的业务逻辑
 */

import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { ElForm } from 'element-plus';
import { message } from '../utils/message';
import type { FunctionItem } from '../api/data';
import { useConfigStore } from '../stores/configStore';
import { useOutputStore } from '../stores/outputStore';
import type { Evaluation } from '../api/evaluation';
import { hasPermission } from '../utils/permission';
import { formatOutsourceCost, formatDateTime } from '../utils/format';
import { useFunctionEvaluation } from '../composables/useFunctionEvaluation';
import { useFunctionActions } from '../composables/useFunctionActions';
import { calculateModifiedFields, isValueChanged } from '../utils/modification';
import { adjustHeadingLevels, markdownToHtml } from '../utils/markdown';
import {
  pfdCreateFunctionCreateRequest,
  pfdCreateFunctionSynchronizeRequest,
  pfdCreateFunctionUpdateRequest,
  pfdHasFunctionEditorChanges,
  type PfdFunctionEditorSaveRequest,
} from '../domain/PfdFunctionEditor';

export type PfdFunctionDetailSaveRequest = PfdFunctionEditorSaveRequest<
  FunctionItem,
  Partial<FunctionItem>
>;

export interface FunctionDetailViewProps {
  function?: FunctionItem | null;
  editMode?: boolean;
  isNew?: boolean;
}

export interface FunctionDetailViewEmits {
  save: [request: PfdFunctionDetailSaveRequest];
  close: [];
  'update:dirty': [value: boolean];
  'update:editMode': [value: boolean];
}

export function useFunctionDetailView(
  props: FunctionDetailViewProps,
  emit: {
    (event: 'save', request: PfdFunctionDetailSaveRequest): void;
    (event: 'close'): void;
    (event: 'update:dirty', value: boolean): void;
    (event: 'update:editMode', value: boolean): void;
  }
) {
  const configStore = useConfigStore();
  const attributesExpanded = ref(true);
  const formRef = ref<InstanceType<typeof ElForm>>();
  const evaluationFormRef = ref<InstanceType<typeof ElForm>>();

  // 使用评估相关 composable（使用 computed 使其响应式）
  const evaluationComposable = useFunctionEvaluation(computed(() => props.function?.id));
  const {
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
  } = evaluationComposable;

  // 使用操作记录相关 composable（使用 computed 使其响应式）
  const actionsComposable = useFunctionActions(computed(() => props.function?.id));
  const {
    actions,
    loadActions,
    getActionTypeLabel,
    getActionTypeTag,
    formatChangeValue,
  } = actionsComposable;

  const functionData = computed(() => props.function);

  // 扩展属性数量
  const attributesCount = computed(() => {
    if (!functionData.value?.attributes || typeof functionData.value.attributes !== 'object') {
      return 0;
    }
    return Object.keys(functionData.value.attributes).length;
  });

  // 操作记录数量
  const actionsCount = computed(() => actions.value.length);

  // 需求详情视图模式：source（源码）或 preview（预览）
  const requirementDetailViewMode = ref<'source' | 'preview'>('preview');

  // 监听编辑模式变化，进入编辑/新建模式时默认显示源码
  watch(
    () => [props.editMode, props.isNew],
    ([editMode, isNew]) => {
      if (editMode || isNew) {
        requirementDetailViewMode.value = 'source';
      } else {
        requirementDetailViewMode.value = 'preview';
      }
    },
    { immediate: true }
  );

  // 需求详情 HTML 预览（详情模式）
  const requirementDetailHtml = computed(() => {
    if (!functionData.value?.requirementDetail) {
      return '';
    }
    return markdownToHtml(functionData.value.requirementDetail);
  });

  // 需求详情 HTML 预览（编辑模式）
  const requirementDetailEditHtml = computed(() => {
    if (!formData.value.requirementDetail) {
      return '';
    }
    return markdownToHtml(formData.value.requirementDetail);
  });

  // 页面标题
  const pageTitle = computed(() => {
    return props.function?.function || '功能详情';
  });

  // 配置选项
  const configOptions = computed(() => ({
    clientGroups: configStore.config.clientGroups || [],
    competitors: configStore.config.competitors || [],
    tags: configStore.config.tags || [],
    developGroups: configStore.config.developGroups || [],
    phases: configStore.config.phases || [],
  }));

  // 表单数据
  const formData = ref<Partial<FunctionItem>>({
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
  });

  // 保存进入编辑模式时的原始数据副本（用于比较是否有修改）
  const originalFormData = ref<Partial<FunctionItem> | null>(null);

  // 扩展属性编辑相关
  const attributeKeys = ref<string[]>([]);
  const attributeValues = ref<string[]>([]);

  // 同步 attributes 到编辑数组
  const syncAttributesToEditArrays = () => {
    if (formData.value.attributes && typeof formData.value.attributes === 'object') {
      attributeKeys.value = Object.keys(formData.value.attributes);
      attributeValues.value = attributeKeys.value.map(key => {
        const value = (formData.value.attributes as any)[key];
        return typeof value === 'object' ? JSON.stringify(value) : String(value ?? '');
      });
    } else {
      attributeKeys.value = [];
      attributeValues.value = [];
    }
  };

  // 同步编辑数组到 attributes
  const syncEditArraysToAttributes = () => {
    const attrs: Record<string, any> = {};
    attributeKeys.value.forEach((key, index) => {
      if (key && key.trim()) {
        const value = attributeValues.value[index] ?? '';
        // 尝试解析为 JSON，如果失败则作为字符串
        try {
          attrs[key.trim()] = JSON.parse(value);
        } catch {
          attrs[key.trim()] = value;
        }
      }
    });
    formData.value.attributes = Object.keys(attrs).length > 0 ? attrs : undefined;
  };

  // 初始化表单数据
  const initFormData = () => {
    if (props.function) {
      formData.value = {
        ...props.function,
        outsourceCost: props.function.outsourceCost ?? 0,
        remark: props.function.remark ?? '',
        requirementDetail: props.function.requirementDetail ?? '',
      };

      // 如果进入编辑模式，保存原始数据副本（深拷贝所有字段，排除只读字段）
      if (props.editMode && !props.isNew) {
        const excludeFields = ['id', 'createdAt', 'updatedAt', 'deletedAt', 'personMonths', 'outsourceCost', 'adoptedEvaluationId'];
        originalFormData.value = {} as Partial<FunctionItem>;

        for (const key in formData.value) {
          if (!excludeFields.includes(key)) {
            const value = formData.value[key as keyof typeof formData.value];
            if (value !== null && value !== undefined) {
              (originalFormData.value as any)[key] = typeof value === 'object' && !Array.isArray(value)
                ? JSON.parse(JSON.stringify(value))
                : value;
            } else {
              (originalFormData.value as any)[key] = value;
            }
          }
        }
        (originalFormData.value as any).remark = props.function.remark ?? null;
        (originalFormData.value as any).requirementDetail = props.function.requirementDetail ?? null;
        if (props.function.attributes) {
          (originalFormData.value as any).attributes = JSON.parse(JSON.stringify(props.function.attributes));
        } else {
          (originalFormData.value as any).attributes = undefined;
        }
      }

      // 同步 attributes 到编辑数组
      if (props.editMode) {
        syncAttributesToEditArrays();
      }
    } else {
      // 新建时设置默认值
      updateFormDataDefaults();
      originalFormData.value = null;
    }
  };

  // 更新新建表单的默认值
  const updateFormDataDefaults = () => {
    if (!props.isNew || props.function || !props.editMode) {
      return;
    }

    const competitors = configOptions.value.competitors || [];
    const clientGroups = configOptions.value.clientGroups || [];
    const tags = configOptions.value.tags || [];
    const developGroups = configOptions.value.developGroups || [];
    const phases = configOptions.value.phases || [];

    if (competitors.length === 0 && clientGroups.length === 0 && tags.length === 0 &&
      developGroups.length === 0 && phases.length === 0) {
      return;
    }

    formData.value = {
      function: '',
      competitor: competitors.length > 0 ? competitors[0] : '',
      competitorMore: '',
      targetYear: new Date().getFullYear(),
      clientGroup: clientGroups.length > 0 ? clientGroups[0] : '',
      tag: tags.length > 0 ? tags[0] : '',
      developGroup: developGroups.length > 0 ? developGroups[0] : '',
      phase: phases.length > 0 ? phases[0] : '',
      fatherFunctionId: undefined,
      fatherFunction: '',
      personMonths: undefined,
      outsourceCost: 0,
      remark: '',
      requirementDetail: '',
    };
  };

  // 监听配置选项变化，在新建模式下更新默认值
  watch(
    () => configOptions.value,
    () => {
      if (props.isNew && !props.function && props.editMode) {
        updateFormDataDefaults();
      }
    },
    { deep: true, immediate: true }
  );

  // 监听 isNew 和 editMode 变化，进入新建模式时设置默认值
  watch(
    () => [props.isNew, props.editMode],
    ([isNew, editMode]) => {
      if (isNew && editMode && !props.function) {
        nextTick(() => {
          updateFormDataDefaults();
          const competitors = configOptions.value.competitors || [];
          if (competitors.length === 0) {
            setTimeout(() => {
              updateFormDataDefaults();
            }, 300);
          }
        });
      }
    },
    { immediate: true }
  );

  // 监听 function 变化，更新表单数据和刷新记录
  watch(() => props.function, (newFunction, oldFunction) => {
    if (newFunction) {
      const oldId = oldFunction?.id;
      const newId = newFunction.id;
      initFormData();
      if (newId) {
        if (oldId !== newId || (oldId === newId && !props.editMode)) {
          if (newId) {
            loadEvaluations();
            loadActions();
          }
        }
      }
    }
  }, { deep: true, immediate: false });

  // 包装 handleAdoptEvaluation 以支持 emit
  const handleAdoptEvaluationWrapper = async (evaluation: Evaluation) => {
    if (!props.function) return;
    const result = await handleAdoptEvaluation(evaluation, props.function, (data) => {
      if (typeof data.id === 'number') {
        emit('save', pfdCreateFunctionSynchronizeRequest({ ...data, id: data.id }));
      }
    });
    if (result.kind === 'complete' || result.kind === 'partial') {
      await loadActions();
    }
  };

  // 评估表单验证规则
  const evaluationFormRules = {
    evaluator: [{ required: true, message: '请输入评估人', trigger: 'blur' }],
    reason: [{ required: true, message: '请输入评估理由', trigger: 'blur' }],
    personMonths: [
      {
        validator: (_rule: any, _value: any, callback: any) => {
          const personMonths = evaluationForm.value.personMonths;
          if (personMonths !== undefined && personMonths !== null) {
            if (personMonths < 0) {
              callback(new Error('人月数不能小于0'));
              return;
            }
            if (personMonths > 10000) {
              callback(new Error('人月数不能超过10000'));
              return;
            }
          }
          callback();
        },
        trigger: 'blur'
      },
    ],
    outsourceCost: [
      {
        validator: (_rule: any, _value: any, callback: any) => {
          const costInYuan = evaluationForm.value.outsourceCost ?? 0;
          if (costInYuan < 0) {
            callback(new Error('外包费用不能小于0'));
          } else if (costInYuan > 10000000000) {
            callback(new Error('外包费用不能超过1000000万元（100亿元）'));
          } else {
            callback();
          }
        },
        trigger: 'blur'
      },
    ],
  };

  // 扩展属性编辑处理函数
  const handleAddAttribute = () => {
    const tempKey = `__temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    attributeKeys.value.push(tempKey);
    attributeValues.value.push('');
    syncEditArraysToAttributes();
  };

  const handleRemoveAttributeByIndex = (index: number) => {
    if (index >= 0 && index < attributeKeys.value.length) {
      attributeKeys.value.splice(index, 1);
      attributeValues.value.splice(index, 1);

      if (attributeKeys.value.length === 0) {
        formData.value.attributes = undefined;
      } else {
        syncEditArraysToAttributes();
      }
    }
  };

  const handleAttributeKeyInput = (_index: number) => {
    syncEditArraysToAttributes();
  };

  const handleAttributeKeyChange = (oldKey: string, index: number) => {
    const newKey = attributeKeys.value[index]?.trim();
    if (newKey && newKey !== oldKey) {
      syncEditArraysToAttributes();
    } else if (!newKey && oldKey && !oldKey.startsWith('__temp_')) {
      handleRemoveAttributeByIndex(index);
    } else if (!newKey) {
      syncEditArraysToAttributes();
    }
  };

  const handleAttributeValueChange = (_key: string, _index: number) => {
    syncEditArraysToAttributes();
  };

  // 优化需求详情格式
  const handleOptimizeRequirement = () => {
    if (!formData.value.requirementDetail) {
      message.warning('需求详情为空，无需优化');
      return;
    }

    const optimized = adjustHeadingLevels(formData.value.requirementDetail);
    formData.value.requirementDetail = optimized;
    message.success('已优化需求详情格式');
  };

  const handleEdit = () => {
    if (props.function && !props.isNew) {
      const excludeFields = ['id', 'createdAt', 'updatedAt', 'deletedAt', 'personMonths', 'outsourceCost', 'adoptedEvaluationId'];
      originalFormData.value = {} as Partial<FunctionItem>;

      for (const key in formData.value) {
        if (!excludeFields.includes(key)) {
          const value = formData.value[key as keyof typeof formData.value];
          if (value !== null && value !== undefined) {
            (originalFormData.value as any)[key] = typeof value === 'object' && !Array.isArray(value)
              ? JSON.parse(JSON.stringify(value))
              : value;
          } else {
            (originalFormData.value as any)[key] = value;
          }
        }
      }
      (originalFormData.value as any).remark = props.function.remark ?? null;
      (originalFormData.value as any).requirementDetail = props.function.requirementDetail ?? null;
      if (props.function.attributes) {
        (originalFormData.value as any).attributes = JSON.parse(JSON.stringify(props.function.attributes));
      } else {
        (originalFormData.value as any).attributes = undefined;
      }
    }
    syncAttributesToEditArrays();
    emit('update:editMode', true);
  };

  // 计算是否有修改
  const hasChanges = computed(() => pfdHasFunctionEditorChanges(
    originalFormData.value as Readonly<Record<string, unknown>> | null,
    formData.value as Readonly<Record<string, unknown>>,
    {
      isNew: Boolean(props.isNew),
      editMode: Boolean(props.editMode),
      excludeFields: [
        'id',
        'createdAt',
        'updatedAt',
        'deletedAt',
        'personMonths',
        'outsourceCost',
        'adoptedEvaluationId',
      ],
      isValueChanged,
    },
  ));

  watch(
    hasChanges,
    dirty => emit('update:dirty', dirty),
    { immediate: true },
  );

  // 检查单个字段是否有修改
  const isFieldChanged = (fieldName: string): boolean => {
    if (props.isNew || !originalFormData.value || !props.editMode) {
      return false;
    }

    const excludeFields = ['id', 'createdAt', 'updatedAt', 'deletedAt', 'personMonths', 'outsourceCost', 'adoptedEvaluationId'];
    if (excludeFields.includes(fieldName)) {
      return false;
    }

    const originalValue = originalFormData.value[fieldName as keyof typeof originalFormData.value];
    const currentValue = formData.value[fieldName as keyof typeof formData.value];

    return isValueChanged(originalValue, currentValue);
  };

  // 保存
  const handleSave = async () => {
    if (!formRef.value) return;

    try {
      await formRef.value.validate();
      syncEditArraysToAttributes();

      const excludeFields = ['id', 'createdAt', 'updatedAt', 'deletedAt', 'personMonths', 'outsourceCost', 'adoptedEvaluationId'];
      const clearableStringFields = ['tag', 'clientGroup', 'developGroup', 'phase', 'competitor', 'competitorMore'];

      let updateData: Partial<FunctionItem> = {};

      if (props.isNew) {
        for (const key in formData.value) {
          if (!excludeFields.includes(key)) {
            const value = formData.value[key as keyof typeof formData.value];

            if (clearableStringFields.includes(key)) {
              if (value === null || value === undefined || value === '') {
                updateData[key as keyof FunctionItem] = '' as any;
              } else {
                updateData[key as keyof FunctionItem] = value as any;
              }
            } else if (value !== undefined && value !== null) {
              if (key === 'remark' || key === 'requirementDetail') {
                updateData[key as keyof FunctionItem] = (value === '' ? '' : value) as any;
              } else {
                updateData[key as keyof FunctionItem] = value as any;
              }
            } else if (key === 'remark' || key === 'requirementDetail') {
              updateData[key as keyof FunctionItem] = '' as any;
            }
          }
        }
      } else if (originalFormData.value) {
        updateData = calculateModifiedFields(originalFormData.value as FunctionItem, formData.value, {
          excludeFields,
          clearableStringFields,
          onlyEditableFields: false,
        });

        const outputStore = useOutputStore();
        const changedFields = Object.keys(updateData);
        outputStore.addOutput(`🔍 修改检测: ${changedFields.join(', ')}`, 'info');

        const originalAttributes = originalFormData.value.attributes;
        const currentAttributes = formData.value.attributes;

        if (originalAttributes && (currentAttributes === undefined || currentAttributes === null)) {
          updateData.attributes = null as any;
        } else if (isValueChanged(originalAttributes, currentAttributes) && !('attributes' in updateData)) {
          updateData.attributes = (currentAttributes === undefined ? null : currentAttributes) as any;
        }

        if (Object.keys(updateData).length === 0) {
          message.info('没有修改任何内容');
          emit('update:editMode', false);
          return;
        }
      }

      const outputStore = useOutputStore();
      const updateFields = Object.keys(updateData).join(', ');
      outputStore.addOutput(`📤 发送更新数据 (${updateFields.length} 个字段): ${updateFields}`, 'info');

      if (props.isNew) {
        emit('save', pfdCreateFunctionCreateRequest<FunctionItem>(updateData));
      } else if (typeof props.function?.id === 'number') {
        emit(
          'save',
          pfdCreateFunctionUpdateRequest<FunctionItem>(props.function.id, updateData),
        );
      } else {
        message.error('无法获取功能ID');
      }
    } catch (error) {
      message.warning('请填写必填项');
    }
  };

  // 取消
  const handleCancel = () => {
    if (props.isNew) {
      emit('close');
    } else {
      initFormData();
      syncAttributesToEditArrays();
      emit('update:editMode', false);
    }
  };

  // 关闭
  const handleClose = () => {
    emit('close');
  };

  // 刷新
  const handleRefresh = async () => {
    if (props.function?.id) {
      await Promise.all([
        loadEvaluations(),
        loadActions(),
      ]);
      message.success('刷新成功');
    }
  };

  // 初始化
  onMounted(() => {
    if (props.function) {
      initFormData();
      if (props.function.id) {
        loadEvaluations();
        loadActions();
      }
    } else if (props.isNew && props.editMode) {
      initFormData();
    }
  });

  return {
    // Refs
    attributesExpanded,
    formRef,
    evaluationFormRef,
    requirementDetailViewMode,
    formData,
    attributeKeys,
    attributeValues,

    // Computed
    functionData,
    attributesCount,
    actionsCount,
    requirementDetailHtml,
    requirementDetailEditHtml,
    pageTitle,
    configOptions,
    hasChanges,

    // Evaluation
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
    evaluationFormRules,

    // Actions
    actions,
    getActionTypeLabel,
    getActionTypeTag,
    formatChangeValue,

    // Methods
    handleEdit,
    handleSave,
    handleCancel,
    handleClose,
    handleRefresh,
    handleAddAttribute,
    handleRemoveAttributeByIndex,
    handleAttributeKeyInput,
    handleAttributeKeyChange,
    handleAttributeValueChange,
    handleOptimizeRequirement,
    handleAdoptEvaluationWrapper,
    showEvaluationDialog,
    handleEditEvaluation,
    handleSaveEvaluation,
    handleDeleteEvaluation,
    handleArchiveEvaluation,
    showAdoptAverageDialog,
    handleCreateAverageEvaluation,
    loadActions,
    isFieldChanged,
    formatOutsourceCost,
    formatDateTime,
    hasPermission,
  };
}
