<template>
  <PhoenixPage :title="pageTitle" :attributes-expanded="attributesExpanded" :attributes-width="400"
    config-key="function-detail" @update:attributes-expanded="attributesExpanded = $event" class="function-detail-page">
    <template #titleCenter>
      <el-tag v-if="isNew" type="success">新建模式</el-tag>
      <el-tag v-else-if="editMode" type="primary">编辑模式</el-tag>
      <el-tag v-else type="info">详情模式</el-tag>
    </template>
    <template #titleActions>
      <template v-if="!editMode">
        <el-button v-if="hasPermission('function.update')" type="primary" @click="handleEdit">
          <el-icon>
            <Edit />
          </el-icon>
          编辑
        </el-button>
        <el-button @click="handleClose">
          <el-icon>
            <Close />
          </el-icon>
          关闭
        </el-button>
        <RefreshButton @click="handleRefresh" permission="function.view" />
      </template>
      <template v-else>
        <el-button v-if="hasPermission('function.update')" type="primary" @click="handleSave" :disabled="!hasChanges">
          <el-icon>
            <Check />
          </el-icon>
          确定
        </el-button>
        <el-button @click="handleCancel">
          <el-icon>
            <Close />
          </el-icon>
          取消
        </el-button>
      </template>
    </template>

    <template #main>
      <div class="main-content-scroll">
        <el-form :model="formData" :rules="formRules" ref="formRef" label-width="0">
          <!-- 备注 -->
          <el-card class="info-card" shadow="never"
            :body-style="(!editMode && !functionData?.remark) ? { display: 'none' } : {}">
            <template #header>
              <div class="card-header">
                <span class="card-title">备注</span>
                <el-tag v-if="!functionData?.remark" type="danger">无备注</el-tag>
              </div>
            </template>
            <!-- 详情模式 -->
            <div v-if="!editMode && functionData?.remark" class="remark-content">{{ functionData.remark }}</div>
            <!-- 编辑模式 -->
            <el-form-item v-else-if="hasPermission('function.update')" prop="remark"
              :class="{ 'field-changed': isFieldChanged('remark') }">
              <el-input v-model="formData.remark" type="textarea" :rows="6" placeholder="请输入备注信息"
                :class="{ 'input-changed': isFieldChanged('remark') }" />
            </el-form-item>
          </el-card>

          <!-- 需求详情 -->
          <el-card class="info-card" shadow="never"
            :body-style="(!editMode && !functionData?.requirementDetail) ? { display: 'none' } : {}">
            <template #header>
              <div class="card-header">
                <span class="card-title">需求详情</span>
                <span class="card-hint">（Markdown 格式）</span>
                <el-tag v-if="!(functionData?.requirementDetail)" type="danger">无需求</el-tag>
                <div class="card-header-actions" v-if="editMode || functionData?.requirementDetail">
                  <el-button v-if="editMode && requirementDetailViewMode === 'source'" type="default" size="small"
                    @click="handleOptimizeRequirement" title="优化标题级别（使最小级别为4）">
                    优化
                  </el-button>
                  <el-radio-group v-model="requirementDetailViewMode" size="small">
                    <el-radio-button label="source">源码</el-radio-button>
                    <el-radio-button label="preview">预览</el-radio-button>
                  </el-radio-group>
                </div>
              </div>
            </template>
            <!-- 详情模式 -->
            <template v-if="!editMode">
              <div v-if="functionData?.requirementDetail">
                <!-- 源码模式 -->
                <el-input v-if="requirementDetailViewMode === 'source'" :model-value="functionData.requirementDetail"
                  type="textarea" :autosize="{ minRows: 10, maxRows: 30 }" readonly
                  class="requirement-detail-readonly" />
                <!-- 预览模式 -->
                <div v-else class="requirement-detail-preview" v-html="requirementDetailHtml"></div>
              </div>
            </template>
            <!-- 编辑模式 -->
            <el-form-item v-else prop="requirementDetail"
              :class="{ 'field-changed': isFieldChanged('requirementDetail') }">
              <div class="requirement-detail-edit-wrapper" style="min-height: 300px;">
                <!-- 源码模式：可编辑 -->
                <el-input v-if="requirementDetailViewMode === 'source'" v-model="formData.requirementDetail"
                  type="textarea" :autosize="{ minRows: 10, maxRows: 30 }" placeholder="请输入需求详情（Markdown格式）"
                  :class="{ 'input-changed': isFieldChanged('requirementDetail') }"
                  class="requirement-detail-textarea" />
                <!-- 预览模式：只读预览 -->
                <div v-else class="requirement-detail-preview requirement-detail-preview-edit"
                  v-html="requirementDetailEditHtml">
                </div>
              </div>
            </el-form-item>
          </el-card>
        </el-form>

        <!-- 评估记录（仅在详情模式显示，编辑和新建模式不显示） -->
        <el-card v-if="!isNew && !editMode" class="info-card" shadow="never">
          <template #header>
            <div class="card-header">
              <span class="card-title">评估记录</span>
              <div class="card-header-actions">
                <el-button v-if="hasPermission('evaluation.create')" type="success" size="small"
                  @click="showAdoptAverageDialog" :disabled="evaluations.length <= 1">
                  采纳平均值
                </el-button>
                <el-button v-if="hasPermission('evaluation.create')" type="primary" size="small"
                  @click="showEvaluationDialog">
                  <el-icon>
                    <Plus />
                  </el-icon>
                  进行评估
                </el-button>
              </div>
            </div>
          </template>
          <div v-if="evaluations.length === 0" class="empty-content">暂无评估记录</div>
          <div v-else class="evaluations-list">
            <div v-for="(evaluation, index) in evaluations" :key="evaluation.id" class="evaluation-item"
              :class="{ 'evaluation-item-adopted': functionData?.adoptedEvaluationId === evaluation.id }">
              <div class="evaluation-item-content">
                <span class="evaluation-index">#{{ index + 1 }}</span>
                <span class="evaluation-evaluator">{{ evaluation.evaluatorRealName || evaluation.evaluator || '未知' }}</span>
                <span class="evaluation-time">{{ formatDateTime(evaluation.evaluatedAt) }}</span>
                <span v-if="evaluation.personMonths" class="evaluation-value evaluation-value-personMonths">人月：{{
                  evaluation.personMonths }}</span>
                <span v-if="evaluation.outsourceCost" class="evaluation-value evaluation-value-outsourceCost">费用：{{
                  (evaluation.outsourceCost / 10000).toFixed(2) }}万元</span>
                <el-tag v-if="functionData?.adoptedEvaluationId === evaluation.id" type="warning"
                  size="small">已采纳</el-tag>
                <el-tag v-if="evaluation.status === 'archived'" type="success" size="small">已归档</el-tag>
                <el-tag v-if="functionData?.adoptedEvaluationId !== evaluation.id && evaluation.status !== 'archived'"
                  type="info" size="small">草稿</el-tag>
                <span v-if="evaluation.reason" class="evaluation-reason">{{ evaluation.reason }}</span>
              </div>
              <div class="evaluation-actions">
                <el-button
                  v-if="hasPermission('function.update') && functionData?.adoptedEvaluationId !== evaluation.id" link
                  type="success" size="small" :disabled="pfdAdoptionBusy"
                  @click="handleAdoptEvaluationWrapper(evaluation)">采纳</el-button>
                <el-button v-if="hasPermission('evaluation.update') && evaluation.status !== 'archived'" link
                  type="primary" size="small" @click="handleEditEvaluation(evaluation)">编辑</el-button>
                <el-button v-if="hasPermission('evaluation.update') && evaluation.status !== 'archived'" link
                  type="info" size="small" @click="handleArchiveEvaluation(evaluation)">归档</el-button>
                <el-button v-if="hasPermission('evaluation.delete') && evaluation.status !== 'archived'" link
                  type="danger" size="small" @click="handleDeleteEvaluation(evaluation.id)">删除</el-button>
              </div>
            </div>
          </div>
        </el-card>
      </div>
    </template>

    <template #attributes>
      <el-form :model="formData" label-width="100px" size="small" label-position="left" class="edit-form" ref="formRef"
        :rules="formRules">
        <!-- ID -->
        <div class="attributes-section">
          <div class="info-item-row">
            <span class="info-label">ID：</span>
            <span class="info-value">{{ functionData?.id || '-' }}</span>
          </div>
        </div>
        <!-- 功能名称 -->
        <div class="attributes-section">
          <el-form-item label="功能名称：" prop="function" class="edit-form-item-row"
            :class="{ 'field-changed': isFieldChanged('function') }">
            <!-- 详情模式 -->
            <span v-if="!editMode" class="info-value">{{ functionData?.function || '-' }}</span>
            <!-- 编辑模式 -->
            <el-input v-else v-model="formData.function" placeholder="请输入功能名称" size="small"
              :class="{ 'input-changed': isFieldChanged('function') }" :disabled="!hasPermission('function.update')" />
          </el-form-item>
        </div>

        <!-- 目标年份 -->
        <div class="attributes-section">
          <el-form-item label="目标年份：" class="edit-form-item-row"
            :class="{ 'field-changed': isFieldChanged('targetYear') }">
            <!-- 详情模式 -->
            <span v-if="!editMode" class="info-value">{{ functionData?.targetYear || '-' }}</span>
            <!-- 编辑模式 -->
            <el-input-number v-else v-model="formData.targetYear" :min="2000" :max="2100" style="width: 100%;"
              size="small" :class="{ 'input-changed': isFieldChanged('targetYear') }"
              :disabled="!hasPermission('function.update')" />
          </el-form-item>
        </div>

        <el-divider />

        <div class="attributes-section">
          <!-- 阶段 -->
          <el-form-item label="阶段：" class="edit-form-item-row" :class="{ 'field-changed': isFieldChanged('phase') }">
            <!-- 详情模式 -->
            <template v-if="!editMode">
              <el-tag v-if="functionData?.phase" type="info" size="small">{{ functionData.phase }}</el-tag>
              <span v-else class="info-value">-</span>
            </template>
            <!-- 编辑模式 -->
            <el-select v-else v-model="formData.phase" filterable allow-create placeholder="请选择或输入" style="width: 100%;"
              size="small" :class="{ 'input-changed': isFieldChanged('phase') }"
              :disabled="!hasPermission('function.update')">
              <el-option v-for="item in configOptions.phases" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>

          <!-- 分类标签 -->
          <el-form-item label="标签：" class="edit-form-item-row" :class="{ 'field-changed': isFieldChanged('tag') }">
            <!-- 详情模式 -->
            <template v-if="!editMode">
              <el-tag v-if="functionData?.tag" size="small">{{ functionData.tag }}</el-tag>
              <span v-else class="info-value">-</span>
            </template>
            <!-- 编辑模式 -->
            <el-select v-else v-model="formData.tag" filterable allow-create clearable placeholder="请选择或输入"
              style="width: 100%;" size="small" :class="{ 'input-changed': isFieldChanged('tag') }"
              :disabled="!hasPermission('function.update')">
              <el-option v-for="item in configOptions.tags" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>

          <!-- 自定义分组 -->
          <el-form-item label="自定义分组：" class="edit-form-item-row"
            :class="{ 'field-changed': isFieldChanged('clientGroup') }">
            <!-- 详情模式 -->
            <template v-if="!editMode">
              <el-tag v-if="functionData?.clientGroup" type="success" size="small">{{ functionData.clientGroup
                }}</el-tag>
              <span v-else class="info-value">-</span>
            </template>
            <!-- 编辑模式 -->
            <el-select v-else v-model="formData.clientGroup" filterable allow-create placeholder="请选择或输入"
              style="width: 100%;" size="small" :class="{ 'input-changed': isFieldChanged('clientGroup') }"
              :disabled="!hasPermission('function.update')">
              <el-option v-for="item in configOptions.clientGroups" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>

          <!-- 开发分组 -->
          <el-form-item label="开发分组：" class="edit-form-item-row"
            :class="{ 'field-changed': isFieldChanged('developGroup') }">
            <!-- 详情模式 -->
            <template v-if="!editMode">
              <el-tag v-if="functionData?.developGroup" type="warning" size="small">{{ functionData.developGroup
                }}</el-tag>
              <span v-else class="info-value">-</span>
            </template>
            <!-- 编辑模式 -->
            <el-select v-else v-model="formData.developGroup" filterable allow-create placeholder="请选择或输入"
              style="width: 100%;" size="small" :class="{ 'input-changed': isFieldChanged('developGroup') }"
              :disabled="!hasPermission('function.update')">
              <el-option v-for="item in configOptions.developGroups" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>

          <!-- 对标软件 -->
          <el-form-item label="对标软件：" class="edit-form-item-row"
            :class="{ 'field-changed': isFieldChanged('competitor') }">
            <!-- 详情模式 -->
            <span v-if="!editMode" class="info-value">{{ functionData?.competitor || '-' }}</span>
            <!-- 编辑模式 -->
            <el-select v-else v-model="formData.competitor" filterable allow-create placeholder="请选择或输入"
              style="width: 100%;" size="small" :class="{ 'input-changed': isFieldChanged('competitor') }"
              :disabled="!hasPermission('function.update')">
              <el-option v-for="item in configOptions.competitors" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>

          <!-- 多个竞争方 -->
          <el-form-item label="多个竞争方：" class="edit-form-item-row"
            :class="{ 'field-changed': isFieldChanged('competitorMore') }">
            <!-- 详情模式 -->
            <span v-if="!editMode" class="info-value">{{ functionData?.competitorMore || '-' }}</span>
            <!-- 编辑模式 -->
            <el-input v-else v-model="formData.competitorMore" placeholder="多个竞争方，用逗号分隔" size="small"
              :class="{ 'input-changed': isFieldChanged('competitorMore') }"
              :disabled="!hasPermission('function.update')" />
          </el-form-item>
        </div>

        <el-divider />

        <!-- 成本信息 -->
        <div v-if="!editMode" class="attributes-section">
          <div class="info-item-row">
            <span class="info-label">采纳评估ID：</span>
            <span class="info-value">{{ functionData?.adoptedEvaluationId ? functionData.adoptedEvaluationId.toString()
              : '-'
            }}</span>
          </div>
          <div class="info-item-row">
            <span class="info-label">采纳评估人：</span>
            <span class="info-value">{{ functionData?.adoptedEvaluator ?? '-' }}</span>
          </div>
          <el-form-item label="人月数：" class="edit-form-item-row">
            <!-- 详情模式 -->
            <span class="info-value">{{ functionData?.personMonths ?? '-' }}</span>
          </el-form-item>

          <el-form-item label="外包费用：" class="edit-form-item-row">
            <!-- 详情模式 -->
            <span class="info-value">{{ formatOutsourceCost(functionData?.outsourceCost) }}</span>
          </el-form-item>
        </div>

        <el-divider
          v-if="(editMode && (formData.fatherFunctionId || formData.fatherFunction)) || (!editMode && (functionData?.fatherFunctionId || functionData?.fatherFunction))" />

        <!-- 关联信息 -->
        <div class="attributes-section"
          v-if="(editMode && (formData.fatherFunctionId || formData.fatherFunction)) || (!editMode && (functionData?.fatherFunctionId || functionData?.fatherFunction))">
          <el-form-item label="父功能ID：" class="edit-form-item-row"
            :class="{ 'field-changed': isFieldChanged('fatherFunctionId') }">
            <!-- 详情模式 -->
            <span v-if="!editMode" class="info-value">{{ functionData?.fatherFunctionId || '-' }}</span>
            <!-- 编辑模式 -->
            <el-input-number v-else v-model="formData.fatherFunctionId" :min="0" placeholder="父功能ID"
              style="width: 100%;" size="small" :class="{ 'input-changed': isFieldChanged('fatherFunctionId') }"
              :disabled="!hasPermission('function.update')" />
          </el-form-item>

          <el-form-item label="父功能名称：" class="edit-form-item-row"
            :class="{ 'field-changed': isFieldChanged('fatherFunction') }">
            <!-- 详情模式 -->
            <span v-if="!editMode" class="info-value">{{ functionData?.fatherFunction || '-' }}</span>
            <!-- 编辑模式 -->
            <el-input v-else v-model="formData.fatherFunction" placeholder="父功能名称" size="small"
              :class="{ 'input-changed': isFieldChanged('fatherFunction') }"
              :disabled="!hasPermission('function.update')" />
          </el-form-item>
        </div>

        <!-- 扩展属性 -->
        <el-divider v-if="!editMode" />
        <div class="attributes-section" :class="{ 'field-changed': isFieldChanged('attributes') }">
          <div class="card-header" style="margin-bottom: 12px;">
            <span class="card-title">扩展属性</span>
            <span class="info-value" style="margin-left: 8px; color: #909399; font-size: 12px;">
              {{ attributesCount > 0 ? `${attributesCount}个属性` : '无扩展属性' }}
            </span>
            <el-button v-if="editMode && hasPermission('function.update')" type="primary" size="small"
              @click="handleAddAttribute" :icon="Plus">添加属性</el-button>
          </div>
          <!-- 详情模式 -->
          <template v-if="!editMode">
            <div v-if="attributesCount > 0" class="attributes-list">
              <div v-for="(value, key) in (functionData?.attributes || {})" :key="key" class="attribute-item">
                <span class="attribute-key">{{ key }}：</span>
                <span class="attribute-value">{{ typeof value === 'object' ? JSON.stringify(value) : String(value)
                  }}</span>
              </div>
            </div>
          </template>
          <!-- 编辑模式 -->
          <template v-else>
            <div v-if="attributeKeys.length === 0" class="empty-content"
              style="padding: 20px 0; text-align: center; color: #909399;">
              暂无扩展属性，点击"添加属性"按钮添加
            </div>
            <div v-else class="attributes-edit-list">
              <div v-for="(key, index) in attributeKeys" :key="`attr-${index}-${key}`" class="attribute-edit-item">
                <el-input v-model="attributeKeys[index]" placeholder="属性名" size="small"
                  style="width: 150px; margin-right: 8px;" @input="handleAttributeKeyInput(index)"
                  @blur="handleAttributeKeyChange(key, index)" />
                <el-input v-model="attributeValues[index]" placeholder="属性值" size="small"
                  style="flex: 1; margin-right: 8px;" @input="handleAttributeValueChange(key, index)" />
                <el-button type="danger" size="small" :icon="Delete" @click="handleRemoveAttributeByIndex(index)"
                  circle />
              </div>
            </div>
          </template>
        </div>
      </el-form>

      <!-- 编辑模式下提示 -->
      <div v-if="editMode" class="field-hint">
        <el-divider />
        提示：人月数需要通过评估功能设置，不能直接编辑
      </div>

      <!-- 操作记录（仅详情模式显示） -->
      <div v-if="!editMode" class="attributes-section">
        <el-divider />
        <div class="card-header" style="margin-bottom: 12px;">
          <span class="card-title">操作记录</span>
          <span class="info-value" style="margin-left: 8px; color: #909399; font-size: 12px;">
            {{ actionsCount > 0 ? `${actionsCount}条记录` : '无操作记录' }}
          </span>
          <el-button type="default" size="small" text @click="loadActions" title="刷新操作记录">
            <el-icon>
              <Refresh />
            </el-icon>
          </el-button>
        </div>
        <!-- 操作记录列表 -->
        <div v-if="actionsCount > 0" class="actions-list">
          <div v-for="action in actions" :key="action.id" class="action-item">
            <div class="action-header">
              <el-tag :type="getActionTypeTag(action.actionType)" size="small">
                {{ getActionTypeLabel(action.actionType) }}
              </el-tag>
              <span class="action-author">{{ action.authorRealName || action.author || '未知' }}</span>
              <span class="action-time">{{ formatDateTime(action.createdAt) }}</span>
            </div>
            <div v-if="action.description" class="action-description">{{ action.description }}</div>
            <el-collapse v-if="Object.keys(action.changes).length > 0" class="action-changes">
              <el-collapse-item title="查看变更详情" name="changes">
                <div v-for="(change, field) in action.changes" :key="field" class="change-item">
                  <span class="change-field">{{ field }}:</span>
                  <span class="change-old">{{ formatChangeValue(change[0]) }}</span>
                  <el-icon class="change-arrow">
                    <ArrowRight />
                  </el-icon>
                  <span class="change-new">{{ formatChangeValue(change[1]) }}</span>
                </div>
              </el-collapse-item>
            </el-collapse>
          </div>
        </div>
      </div>
    </template>
  </PhoenixPage>

  <!-- 评估表单对话框 -->
  <el-dialog v-model="evaluationDialogVisible" :title="editingEvaluationId ? '编辑评估' : '进行评估'" width="600px">
    <el-form ref="evaluationFormRef" :model="evaluationForm" :rules="evaluationFormRules" label-width="100px">
      <el-form-item label="评估人" prop="evaluator">
        <el-input :value="evaluationFormEvaluatorLabel" placeholder="评估人" disabled />
      </el-form-item>
      <el-form-item label="评估时间">
        <el-date-picker v-model="evaluationForm.evaluatedAt" type="datetime" placeholder="选择评估时间（默认当前时间）"
          format="YYYY-MM-DD HH:mm:ss" value-format="YYYY-MM-DDTHH:mm:ss.SSSZ" style="width: 100%" />
      </el-form-item>
      <el-form-item label="人月数" prop="personMonths">
        <el-input-number v-model="evaluationForm.personMonths" :min="0" :max="10000" :precision="1"
          placeholder="请输入人月数（0-10000，默认6）" style="width: 100%" />
      </el-form-item>
      <el-form-item label="外包费用（万元）" prop="outsourceCost">
        <el-input-number v-model="evaluationFormOutsourceCostWan" :min="0" :max="1000000" :precision="2"
          placeholder="请输入外包费用（0-1000000万元，默认0）" style="width: 100%" />
      </el-form-item>
      <el-form-item label="评估理由" prop="reason">
        <el-input v-model="evaluationForm.reason" type="textarea" :rows="4" placeholder="请输入评估理由" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="evaluationDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="() => handleSaveEvaluation(evaluationFormRef)">确定</el-button>
    </template>
  </el-dialog>

  <!-- 采纳平均值对话框 -->
  <el-dialog v-model="adoptAverageDialogVisible" title="采纳平均值" width="500px">
    <div class="average-info">
      <div class="average-item">
        <div class="average-label">人月平均值：</div>
        <div class="average-value">
          {{ avgPersonMonths !== null ? avgPersonMonths.toFixed(1) : '无数据' }}
        </div>
        <div class="average-count" v-if="avgPersonMonths !== null">
          （基于{{ personMonthsCount }}条评估记录）
        </div>
      </div>
      <div class="average-item">
        <div class="average-label">费用平均值：</div>
        <div class="average-value">
          {{ avgOutsourceCost !== null ? (avgOutsourceCost / 10000).toFixed(2) + '万元' : '无数据' }}
        </div>
        <div class="average-count" v-if="avgOutsourceCost !== null">
          （基于{{ outsourceCostCount }}条评估记录）
        </div>
      </div>
    </div>
    <template #footer>
      <el-button @click="adoptAverageDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleCreateAverageEvaluation">确定创建评估记录</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { Edit, Close, Check, Plus, ArrowRight, Delete, Refresh } from '@element-plus/icons-vue';
import type { FunctionItem } from '../api/data';
import type { PfdFunctionDetailSaveRequest } from './FunctionDetailView';
import PhoenixPage from '../components/PhoenixPage.vue';
import RefreshButton from '../components/RefreshButton.vue';
import { useFunctionDetailView } from './FunctionDetailView';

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
  save: [request: PfdFunctionDetailSaveRequest];
  close: [];
  'update:dirty': [value: boolean];
  'update:editMode': [value: boolean];
}>();

// 使用提取的业务逻辑
const {
  attributesExpanded,
  formRef,
  evaluationFormRef,
  requirementDetailViewMode,
  formData,
  attributeKeys,
  attributeValues,
  functionData,
  attributesCount,
  actionsCount,
  requirementDetailHtml,
  requirementDetailEditHtml,
  pageTitle,
  configOptions,
  hasChanges,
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
  actions,
  getActionTypeLabel,
  getActionTypeTag,
  formatChangeValue,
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
} = useFunctionDetailView(props, emit);

// 表单验证规则
const formRules = {
  function: [
    { required: true, message: '请输入功能名称', trigger: 'blur' },
  ],
};
</script>

<style scoped>
@import './FunctionDetailView.css';
</style>
