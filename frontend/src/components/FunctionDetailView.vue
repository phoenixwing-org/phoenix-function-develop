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
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { ElMessage, ElForm } from 'element-plus';
import { Edit, Close, Check } from '@element-plus/icons-vue';
import type { FunctionItem } from '../api/data';
import { useConfigStore } from '../stores/configStore';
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
const attributesExpanded = ref(true);
const formRef = ref<InstanceType<typeof ElForm>>();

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

// 监听 function 变化，更新表单数据
watch(() => props.function, () => {
  initFormData();
}, { immediate: true, deep: true });

// 编辑
const handleEdit = () => {
  emit('update:editMode', true);
};

// 保存
const handleSave = async () => {
  if (!formRef.value) return;
  
  try {
    await formRef.value.validate();
    emit('save', formData.value);
    emit('update:editMode', false);
    ElMessage.success(props.isNew ? '添加成功' : '更新成功');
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
  initFormData();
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
</style>

