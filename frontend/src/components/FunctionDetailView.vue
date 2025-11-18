<template>
  <PhoenixPage
    :title="pageTitle"
    :attributes-expanded="attributesExpanded"
    :attributes-width="400"
    config-key="function-detail"
    @update:attributes-expanded="attributesExpanded = $event"
    class="function-detail-page"
  >
    <template #titleActions>
      <template v-if="!editMode">
        <el-button type="primary" @click="handleEdit">
          <el-icon><Edit /></el-icon>
          编辑
        </el-button>
        <el-button @click="handleClose">
          <el-icon><Close /></el-icon>
          关闭
        </el-button>
      </template>
      <template v-else>
        <el-button type="primary" @click="handleSave">
          <el-icon><Check /></el-icon>
          确定
        </el-button>
        <el-button @click="handleCancel">
          <el-icon><Close /></el-icon>
          取消
        </el-button>
      </template>
    </template>

    <template #main>
      <!-- 详情模式 -->
      <div v-if="!editMode" class="detail-view">
        <el-tabs v-model="activeTab" class="detail-tabs">
          <!-- 基本信息 -->
          <el-tab-pane label="基本信息" name="info">
            <!-- 备注 -->
            <el-card class="info-card" shadow="never">
              <template #header>
                <div class="card-header">
                  <span class="card-title">备注</span>
                </div>
              </template>
              <div class="remark-content">{{ functionData?.remark || '暂无备注' }}</div>
            </el-card>

            <!-- 需求详情 -->
            <el-card class="info-card" shadow="never">
              <template #header>
                <div class="card-header">
                  <span class="card-title">需求详情</span>
                  <span class="card-hint">（Markdown 格式）</span>
                </div>
              </template>
              <el-input
                v-if="functionData?.requirementDetail"
                :model-value="functionData.requirementDetail"
                type="textarea"
                :rows="10"
                readonly
                class="requirement-detail-readonly"
              />
              <div v-else class="empty-content">暂无需求详情</div>
            </el-card>
          </el-tab-pane>

          <!-- 评估记录 -->
          <el-tab-pane label="评估记录" name="evaluations">
            <el-card class="info-card" shadow="never">
              <template #header>
                <div class="card-header">
                  <span class="card-title">评估记录</span>
                  <el-button type="primary" size="small" @click="showEvaluationDialog">
                    <el-icon><Plus /></el-icon>
                    进行评估
                  </el-button>
                </div>
              </template>
              <div v-if="evaluations.length === 0" class="empty-content">暂无评估记录</div>
              <el-table v-else :data="evaluations" border>
                <el-table-column type="index" label="序号" width="60" />
                <el-table-column prop="evaluator" label="评估人" width="120" />
                <el-table-column prop="evaluatedAt" label="评估时间" width="180">
                  <template #default="{ row }">
                    {{ formatDateTime(row.evaluatedAt) }}
                  </template>
                </el-table-column>
                <el-table-column prop="personMonths" label="人月数" width="100">
                  <template #default="{ row }">
                    {{ row.personMonths ?? '-' }}
                  </template>
                </el-table-column>
                <el-table-column prop="outsourceCost" label="外包费用（万元）" width="140">
                  <template #default="{ row }">
                    {{ row.outsourceCost ? (row.outsourceCost / 10000).toFixed(2) : '-' }}
                  </template>
                </el-table-column>
                <el-table-column prop="reason" label="评估理由" min-width="200" show-overflow-tooltip />
                <el-table-column label="操作" width="120" fixed="right">
                  <template #default="{ row }">
                    <el-button link type="primary" size="small" @click="handleEditEvaluation(row)">编辑</el-button>
                    <el-button link type="danger" size="small" @click="handleDeleteEvaluation(row.id)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </el-tab-pane>

          <!-- 操作记录 -->
          <el-tab-pane label="操作记录" name="actions">
            <el-card class="info-card" shadow="never">
              <template #header>
                <div class="card-header">
                  <span class="card-title">操作记录</span>
                </div>
              </template>
              <div v-if="actions.length === 0" class="empty-content">暂无操作记录</div>
              <el-timeline v-else>
                <el-timeline-item
                  v-for="action in actions"
                  :key="action.id"
                  :timestamp="formatDateTime(action.createdAt)"
                  placement="top"
                >
                  <el-card>
                    <div class="action-header">
                      <el-tag :type="getActionTypeTag(action.actionType)" size="small">
                        {{ getActionTypeLabel(action.actionType) }}
                      </el-tag>
                      <span class="action-author">{{ action.author || '未知' }}</span>
                    </div>
                    <div v-if="action.description" class="action-description">{{ action.description }}</div>
                    <el-collapse v-if="Object.keys(action.changes).length > 0" class="action-changes">
                      <el-collapse-item title="查看变更详情" name="changes">
                        <div v-for="(change, field) in action.changes" :key="field" class="change-item">
                          <div class="change-field">{{ field }}:</div>
                          <div class="change-values">
                            <span class="change-old">{{ formatChangeValue(change[0]) }}</span>
                            <el-icon><ArrowRight /></el-icon>
                            <span class="change-new">{{ formatChangeValue(change[1]) }}</span>
                          </div>
                        </div>
                      </el-collapse-item>
                    </el-collapse>
                  </el-card>
                </el-timeline-item>
              </el-timeline>
            </el-card>
          </el-tab-pane>
        </el-tabs>
      </div>

      <!-- 编辑模式 -->
      <div v-else class="edit-view">
        <el-form :model="formData" label-width="120px" :rules="formRules" ref="formRef">
          <el-form-item label="功能名称" prop="function">
            <el-input v-model="formData.function" placeholder="请输入功能名称" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input
              v-model="formData.remark"
              type="textarea"
              :rows="6"
              placeholder="请输入备注信息"
            />
          </el-form-item>
          <el-form-item label="需求详情（Markdown 格式）">
            <el-input
              v-model="formData.requirementDetail"
              type="textarea"
              :rows="15"
              placeholder="请输入需求详情（Markdown格式）"
            />
          </el-form-item>
        </el-form>
      </div>
    </template>

    <template #attributes>
      <!-- 详情模式 -->
      <template v-if="!editMode">
        <!-- ID -->
        <div class="attributes-section">
          <div class="info-item-row">
            <span class="info-label">ID：</span>
            <span class="info-value">{{ functionData?.id || '-' }}</span>
          </div>
        </div>

        <el-divider />

        <!-- 对标软件 -->
        <div class="attributes-section">
          <div class="info-item-row">
            <span class="info-label">对标软件：</span>
            <span class="info-value">{{ functionData?.competitor || '-' }}</span>
          </div>
          <div class="info-item-row" v-if="functionData?.competitorMore">
            <span class="info-label">多个竞争方：</span>
            <span class="info-value">{{ functionData.competitorMore }}</span>
          </div>
        </div>

        <el-divider />

        <!-- 目标年份 -->
        <div class="attributes-section">
          <div class="info-item-row">
            <span class="info-label">目标年份：</span>
            <span class="info-value">{{ functionData?.targetYear || '-' }}</span>
          </div>
        </div>

        <el-divider />

        <!-- 分类标签 -->
        <div class="attributes-section">
          <div class="info-item-row">
            <span class="info-label">标签：</span>
            <el-tag v-if="functionData?.tag" size="small">{{ functionData.tag }}</el-tag>
            <span v-else class="info-value">-</span>
          </div>
          <div class="info-item-row">
            <span class="info-label">自定义分组：</span>
            <el-tag v-if="functionData?.clientGroup" type="success" size="small">{{ functionData.clientGroup }}</el-tag>
            <span v-else class="info-value">-</span>
          </div>
          <div class="info-item-row">
            <span class="info-label">开发分组：</span>
            <el-tag v-if="functionData?.developGroup" type="warning" size="small">{{ functionData.developGroup }}</el-tag>
            <span v-else class="info-value">-</span>
          </div>
          <div class="info-item-row" v-if="functionData?.phase">
            <span class="info-label">阶段：</span>
            <el-tag type="info" size="small">{{ functionData.phase }}</el-tag>
          </div>
        </div>

        <el-divider />

        <!-- 成本信息 -->
        <div class="attributes-section">
          <div class="info-item-row">
            <span class="info-label">人月数：</span>
            <span class="info-value">{{ functionData?.personMonths ?? '-' }}</span>
          </div>
          <div class="info-item-row">
            <span class="info-label">外包费用：</span>
            <span class="info-value">{{ formatOutsourceCost(functionData?.outsourceCost) }}</span>
          </div>
        </div>

        <el-divider />

        <!-- 关联信息 -->
        <div class="attributes-section" v-if="functionData?.fatherFunctionId || functionData?.fatherFunction">
          <div class="info-item-row" v-if="functionData?.fatherFunctionId">
            <span class="info-label">父功能ID：</span>
            <span class="info-value">{{ functionData.fatherFunctionId }}</span>
          </div>
          <div class="info-item-row" v-if="functionData?.fatherFunction">
            <span class="info-label">父功能名称：</span>
            <span class="info-value">{{ functionData.fatherFunction }}</span>
          </div>
        </div>

        <el-divider v-if="functionData?.attributes && Object.keys(functionData.attributes).length > 0" />

        <!-- 扩展属性 -->
        <div class="attributes-section" v-if="functionData?.attributes && Object.keys(functionData.attributes).length > 0">
          <el-collapse>
            <el-collapse-item title="扩展属性" name="attributes">
              <pre class="json-content">{{ JSON.stringify(functionData.attributes, null, 2) }}</pre>
            </el-collapse-item>
          </el-collapse>
        </div>
      </template>

      <!-- 编辑模式 -->
      <template v-else>
        <el-form :model="formData" label-width="100px" size="small" label-position="left" class="edit-form">
          <div class="attributes-section">
            <el-form-item label="ID：" v-if="functionData?.id" class="edit-form-item-row">
              <el-input :value="functionData.id" disabled size="small" />
            </el-form-item>
          </div>

          <el-divider />

          <div class="attributes-section">
            <el-form-item label="对标软件：" class="edit-form-item-row">
              <el-select v-model="formData.competitor" filterable allow-create placeholder="请选择或输入" style="width: 100%;" size="small">
                <el-option
                  v-for="item in configOptions.competitors"
                  :key="item"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="多个竞争方：" class="edit-form-item-row">
              <el-input v-model="formData.competitorMore" placeholder="多个竞争方，用逗号分隔" size="small" />
            </el-form-item>
          </div>

          <el-divider />

          <div class="attributes-section">
            <el-form-item label="目标年份：" class="edit-form-item-row">
              <el-input-number v-model="formData.targetYear" :min="2000" :max="2100" style="width: 100%;" size="small" />
            </el-form-item>
          </div>

          <el-divider />

          <div class="attributes-section">
            <el-form-item label="标签：" class="edit-form-item-row">
              <el-select v-model="formData.tag" filterable allow-create placeholder="请选择或输入" style="width: 100%;" size="small">
                <el-option
                  v-for="item in configOptions.tags"
                  :key="item"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="自定义分组：" class="edit-form-item-row">
              <el-select v-model="formData.clientGroup" filterable allow-create placeholder="请选择或输入" style="width: 100%;" size="small">
                <el-option
                  v-for="item in configOptions.clientGroups"
                  :key="item"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="开发分组：" class="edit-form-item-row">
              <el-select v-model="formData.developGroup" filterable allow-create placeholder="请选择或输入" style="width: 100%;" size="small">
                <el-option
                  v-for="item in configOptions.developGroups"
                  :key="item"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="阶段：" class="edit-form-item-row">
              <el-select v-model="formData.phase" filterable allow-create placeholder="请选择或输入" style="width: 100%;" size="small">
                <el-option
                  v-for="item in configOptions.phases"
                  :key="item"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>
          </div>

          <el-divider />

          <div class="attributes-section">
            <el-form-item label="人月数：" class="edit-form-item-row">
              <el-input-number v-model="formData.personMonths" :min="0" :precision="1" placeholder="人月数" style="width: 100%;" size="small" />
            </el-form-item>

            <el-form-item label="外包费用（万元）：" class="edit-form-item-row">
              <el-input-number v-model="formDataOutsourceCostWan" :min="0" :precision="1" placeholder="外包费用（万元）" style="width: 100%;" size="small" />
            </el-form-item>
          </div>

          <el-divider v-if="formData.fatherFunctionId || formData.fatherFunction" />

          <div class="attributes-section" v-if="formData.fatherFunctionId || formData.fatherFunction">
            <el-form-item label="父功能ID：" class="edit-form-item-row">
              <el-input-number v-model="formData.fatherFunctionId" :min="0" placeholder="父功能ID" style="width: 100%;" size="small" />
            </el-form-item>

            <el-form-item label="父功能名称：" class="edit-form-item-row">
              <el-input v-model="formData.fatherFunction" placeholder="父功能名称" size="small" />
            </el-form-item>
          </div>
        </el-form>
      </template>
    </template>
  </PhoenixPage>

  <!-- 评估表单对话框 -->
  <el-dialog
    v-model="evaluationDialogVisible"
    :title="editingEvaluationId ? '编辑评估' : '进行评估'"
    width="600px"
  >
    <el-form
      ref="evaluationFormRef"
      :model="evaluationForm"
      :rules="evaluationFormRules"
      label-width="100px"
    >
      <el-form-item label="评估人" prop="evaluator">
        <el-input v-model="evaluationForm.evaluator" placeholder="请输入评估人姓名" />
      </el-form-item>
      <el-form-item label="评估时间">
        <el-date-picker
          v-model="evaluationForm.evaluatedAt"
          type="datetime"
          placeholder="选择评估时间"
          format="YYYY-MM-DD HH:mm:ss"
          value-format="YYYY-MM-DDTHH:mm:ss.SSSZ"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="人月数">
        <el-input-number
          v-model="evaluationForm.personMonths"
          :min="0"
          :precision="1"
          placeholder="请输入人月数"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="外包费用（万元）">
        <el-input-number
          v-model="evaluationFormOutsourceCostWan"
          :min="0"
          :precision="2"
          placeholder="请输入外包费用（万元）"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="评估理由" prop="reason">
        <el-input
          v-model="evaluationForm.reason"
          type="textarea"
          :rows="4"
          placeholder="请输入评估理由"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="evaluationDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSaveEvaluation">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { ElMessage, ElForm, ElMessageBox } from 'element-plus';
import { Edit, Close, Check, Plus, ArrowRight } from '@element-plus/icons-vue';
import type { FunctionItem } from '../api/data';
import { useConfigStore } from '../stores/configStore';
import { useAuthStore } from '../stores/authStore';
import { evaluationApi, type Evaluation, type CreateEvaluationParams } from '../api/evaluation';
import { actionApi, type Action } from '../api/action';
import PhoenixPage from './PhoenixPage.vue';

interface Props {
  function?: FunctionItem | null;
  editMode?: boolean;
  isNew?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  function: null,
  editMode: false,
  isNew: false,
});

const emit = defineEmits<{
  save: [data: Partial<FunctionItem>];
  cancel: [];
  close: [];
  'update:editMode': [value: boolean];
}>();

const configStore = useConfigStore();
const authStore = useAuthStore();
const attributesExpanded = ref(true);
const formRef = ref<InstanceType<typeof ElForm>>();
const activeTab = ref('info');

// 评估相关
const evaluations = ref<Evaluation[]>([]);
const evaluationDialogVisible = ref(false);
const evaluationFormRef = ref<InstanceType<typeof ElForm>>();
const evaluationForm = ref<CreateEvaluationParams>({
  functionId: 0,
  evaluator: '',
  personMonths: undefined,
  outsourceCost: undefined,
  reason: '',
});
const editingEvaluationId = ref<number | null>(null);

// 外包费用万元输入的计算属性
const evaluationFormOutsourceCostWan = computed({
  get: () => {
    const cost = evaluationForm.value.outsourceCost ?? 0;
    return cost / 10000;
  },
  set: (value: number) => {
    evaluationForm.value.outsourceCost = value ? value * 10000 : undefined;
  }
});

// Action 相关
const actions = ref<Action[]>([]);

const functionData = computed(() => props.function);

// 页面标题
const pageTitle = computed(() => {
  if (props.isNew) {
    return '新建功能';
  }
  if (props.editMode) {
    return props.function?.function ? `编辑功能：${props.function.function}` : '编辑功能';
  }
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

// 表单验证规则
const formRules = {
  function: [
    { required: true, message: '请输入功能名称', trigger: 'blur' },
  ],
};

// 外包费用万元输入的计算属性
const formDataOutsourceCostWan = computed({
  get: () => {
    const cost = formData.value.outsourceCost ?? 0;
    return cost / 10000;
  },
  set: (value: number) => {
    formData.value.outsourceCost = value * 10000;
  }
});

// 格式化外包费用显示
const formatOutsourceCost = (cost: number | null | undefined): string => {
  if (cost === null || cost === undefined || cost === 0) {
    return '-';
  }
  const wan = cost / 10000;
  return `${wan.toFixed(1)}万元`;
};


// 初始化表单数据
const initFormData = () => {
  if (props.function) {
    formData.value = {
      ...props.function,
      outsourceCost: props.function.outsourceCost ?? 0,
      remark: props.function.remark || '',
      requirementDetail: props.function.requirementDetail || '',
    };
  } else {
    formData.value = {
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
    };
  }
};

// 加载评估记录
const loadEvaluations = async () => {
  if (!props.function?.id) return;
  try {
    const res = await evaluationApi.getEvaluations(props.function.id);
    if (res.data.code === 200) {
      evaluations.value = res.data.data;
    }
  } catch (error) {
    console.error('加载评估记录失败:', error);
  }
};

// 加载 Action 记录
const loadActions = async () => {
  if (!props.function?.id) return;
  try {
    const res = await actionApi.getActions({
      module: 'function',
      targetId: props.function.id,
    });
    if (res.data.code === 200) {
      actions.value = res.data.data;
    }
  } catch (error) {
    console.error('加载操作记录失败:', error);
  }
};

// 监听 function 变化，更新表单数据
watch(() => props.function, (newFunction) => {
  if (newFunction) {
    initFormData();
    if (newFunction.id) {
      loadEvaluations();
      loadActions();
    }
  }
}, { deep: true });

// 显示评估对话框
const showEvaluationDialog = () => {
  if (!props.function?.id) {
    ElMessage.warning('功能ID不存在');
    return;
  }
  editingEvaluationId.value = null;
  evaluationForm.value = {
    functionId: props.function.id,
    evaluator: authStore.username || '用户',
    personMonths: undefined,
    outsourceCost: undefined,
    reason: '',
  };
  evaluationDialogVisible.value = true;
};

// 编辑评估
const handleEditEvaluation = (evaluation: Evaluation) => {
  editingEvaluationId.value = evaluation.id;
  evaluationForm.value = {
    functionId: evaluation.functionId,
    evaluator: evaluation.evaluator,
    evaluatedAt: evaluation.evaluatedAt,
    personMonths: evaluation.personMonths,
    outsourceCost: evaluation.outsourceCost,
    reason: evaluation.reason || '',
  };
  evaluationDialogVisible.value = true;
};

// 保存评估
const handleSaveEvaluation = async () => {
  if (!evaluationFormRef.value) return;
  
  try {
    await evaluationFormRef.value.validate();
    
    if (!evaluationForm.value.personMonths && !evaluationForm.value.outsourceCost) {
      ElMessage.warning('请至少填写人月数或外包费用');
      return;
    }

    if (editingEvaluationId.value) {
      // 更新
      const res = await evaluationApi.updateEvaluation(editingEvaluationId.value, {
        evaluator: evaluationForm.value.evaluator,
        evaluatedAt: evaluationForm.value.evaluatedAt,
        personMonths: evaluationForm.value.personMonths,
        outsourceCost: evaluationForm.value.outsourceCost,
        reason: evaluationForm.value.reason,
      });
      if (res.data.code === 200) {
        ElMessage.success('更新成功');
        evaluationDialogVisible.value = false;
        loadEvaluations();
      }
    } else {
      // 创建
      const res = await evaluationApi.createEvaluation(evaluationForm.value);
      if (res.data.code === 200) {
        ElMessage.success('创建成功');
        evaluationDialogVisible.value = false;
        loadEvaluations();
      }
    }
  } catch (error: any) {
    if (error.message !== 'validation failed') {
      ElMessage.error(error.response?.data?.message || '保存失败');
    }
  }
};

// 删除评估
const handleDeleteEvaluation = async (id: number) => {
  try {
    await ElMessageBox.confirm('确定要删除这条评估记录吗？', '确认删除', {
      type: 'warning',
    });
    const res = await evaluationApi.deleteEvaluation(id);
    if (res.data.code === 200) {
      ElMessage.success('删除成功');
      loadEvaluations();
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.message || '删除失败');
    }
  }
};

// 格式化日期时间
const formatDateTime = (dateStr: string): string => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// 获取操作类型标签
const getActionTypeLabel = (actionType: string): string => {
  const labels: Record<string, string> = {
    create: '创建',
    edit: '编辑',
    delete: '删除',
    archive: '归档',
  };
  return labels[actionType] || actionType;
};

// 获取操作类型标签颜色
const getActionTypeTag = (actionType: string): string => {
  const tags: Record<string, string> = {
    create: 'success',
    edit: 'primary',
    delete: 'danger',
    archive: 'warning',
  };
  return tags[actionType] || '';
};

// 格式化变更值
const formatChangeValue = (value: any): string => {
  if (value === null || value === undefined) return '空';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

// 评估表单验证规则
const evaluationFormRules = {
  evaluator: [{ required: true, message: '请输入评估人', trigger: 'blur' }],
  reason: [{ required: true, message: '请输入评估理由', trigger: 'blur' }],
};

// 编辑
const handleEdit = () => {
  emit('update:editMode', true);
};

// 保存
const handleSave = async () => {
  if (!formRef.value) return;
  
  try {
    await formRef.value.validate();
    // 只发送 save 事件，由父组件处理成功消息
    emit('save', formData.value);
  } catch (error) {
    ElMessage.warning('请填写必填项');
  }
};

// 取消
const handleCancel = () => {
  initFormData(); // 恢复原数据
  emit('update:editMode', false);
};

// 关闭
const handleClose = () => {
  emit('close');
};

onMounted(() => {
  if (props.function) {
    initFormData();
    if (props.function.id) {
      loadEvaluations();
      loadActions();
    }
  }
});
</script>

<style scoped>
.detail-view,
.edit-view {
  height: 100%;
  overflow-y: auto;
}

.info-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.card-hint {
  font-size: 14px;
  font-weight: 400;
  color: #909399;
  margin-left: 8px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.info-item {
  display: flex;
  align-items: flex-start;
}

.info-label {
  font-weight: 500;
  color: #606266;
  min-width: 100px;
  flex-shrink: 0;
}

.info-value {
  color: #303133;
  word-break: break-word;
}

.function-name {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.empty-content {
  color: #909399;
  font-style: italic;
  text-align: center;
  padding: 20px;
}

.remark-content {
  color: #303133;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

.requirement-detail-readonly :deep(.el-textarea__inner) {
  background-color: #f5f7fa;
  color: #303133;
  cursor: default;
  resize: none;
}

.attributes-section {
  margin-bottom: 16px;
}

.attributes-section h3 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.attributes-section .info-item-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  gap: 8px;
}

.attributes-section .info-item-row:last-child {
  margin-bottom: 0;
}

.attributes-section .info-label {
  font-size: 14px;
  color: #606266;
  flex-shrink: 0;
  min-width: 100px;
  font-weight: 500;
}

.attributes-section .info-value {
  font-size: 14px;
  color: #303133;
  text-align: right;
  word-break: break-word;
  flex: 1;
}

/* 编辑模式表单样式 */
.edit-form {
  padding: 0;
}

.edit-form .attributes-section {
  margin-bottom: 0;
}

.edit-form-item-row {
  margin-bottom: 10px;
}

.edit-form-item-row :deep(.el-form-item__label) {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
  padding: 0;
  line-height: 32px;
  min-width: 100px;
}

.edit-form-item-row :deep(.el-form-item__content) {
  flex: 1;
  margin-left: 0 !important;
}

.edit-form-item-row :deep(.el-form-item) {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.edit-form-item-row:last-child :deep(.el-form-item) {
  margin-bottom: 0;
}

.tag-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.json-content {
  background-color: #f5f5f5;
  padding: 12px;
  border-radius: 4px;
  font-size: 14px;
  line-height: 1.6;
  overflow-x: auto;
  margin: 0;
}

.function-detail-page {
  height: 100%;
}

.function-detail-page :deep(.phoenix-page) {
  height: 100%;
}

.detail-tabs {
  height: 100%;
}

.detail-tabs :deep(.el-tabs__content) {
  height: calc(100% - 55px);
  overflow-y: auto;
}

.detail-tabs :deep(.el-tab-pane) {
  height: 100%;
}

.action-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.action-author {
  color: #909399;
  font-size: 14px;
}

.action-description {
  color: #303133;
  margin-bottom: 8px;
  font-size: 14px;
}

.action-changes {
  margin-top: 8px;
}

.change-item {
  margin-bottom: 12px;
  padding: 8px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.change-field {
  font-weight: 500;
  color: #606266;
  margin-bottom: 4px;
  font-size: 14px;
}

.change-values {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.change-old {
  color: #f56c6c;
  text-decoration: line-through;
  padding: 2px 6px;
  background-color: #fef0f0;
  border-radius: 2px;
}

.change-new {
  color: #67c23a;
  padding: 2px 6px;
  background-color: #f0f9ff;
  border-radius: 2px;
}
</style>

