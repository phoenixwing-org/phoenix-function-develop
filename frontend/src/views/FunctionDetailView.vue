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
        <el-button v-if="hasPermission('function.view')" type="default" size="small" @click="handleRefresh" title="刷新">
          <el-icon>
            <Refresh />
          </el-icon>
          刷新
        </el-button>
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
            <el-form-item v-else-if="hasPermission('function.update')" prop="remark" :class="{ 'field-changed': isFieldChanged('remark') }">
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
                  <el-radio-group v-model="requirementDetailViewMode" size="small">
                    <el-radio-button label="source">源码</el-radio-button>
                    <el-radio-button label="preview">预览</el-radio-button>
                  </el-radio-group>
                  <el-button v-if="editMode && requirementDetailViewMode === 'source'" type="default" size="small"
                    @click="handleOptimizeRequirement" title="优化标题级别（使最小级别为4）">
                    优化
                  </el-button>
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

        <!-- 评估记录（新建模式不显示） -->
        <el-card v-if="!isNew" class="info-card" shadow="never">
          <template #header>
            <div class="card-header">
              <span class="card-title">评估记录</span>
              <div class="card-header-actions">
                <el-button v-if="hasPermission('evaluation.create')" type="success" size="small" @click="showAdoptAverageDialog"
                  :disabled="evaluations.length <= 1">
                  采纳平均值
                </el-button>
                <el-button v-if="hasPermission('evaluation.create')" type="primary" size="small" @click="showEvaluationDialog">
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
                <span class="evaluation-evaluator">{{ evaluation.evaluator }}</span>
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
                <el-button v-if="hasPermission('function.update') && functionData?.adoptedEvaluationId !== evaluation.id" link type="success" size="small"
                  @click="handleAdoptEvaluation(evaluation)">采纳</el-button>
                <el-button v-if="hasPermission('evaluation.update') && evaluation.status !== 'archived'" link type="primary" size="small"
                  @click="handleEditEvaluation(evaluation)">编辑</el-button>
                <el-button v-if="hasPermission('evaluation.update') && evaluation.status !== 'archived'" link type="info" size="small"
                  @click="handleArchiveEvaluation(evaluation)">归档</el-button>
                <el-button v-if="hasPermission('evaluation.delete') && evaluation.status !== 'archived'" link type="danger" size="small"
                  @click="handleDeleteEvaluation(evaluation.id)">删除</el-button>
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
              size="small" :class="{ 'input-changed': isFieldChanged('targetYear') }" :disabled="!hasPermission('function.update')" />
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
              size="small" :class="{ 'input-changed': isFieldChanged('phase') }" :disabled="!hasPermission('function.update')">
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
              style="width: 100%;" size="small" :class="{ 'input-changed': isFieldChanged('tag') }" :disabled="!hasPermission('function.update')">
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
              style="width: 100%;" size="small" :class="{ 'input-changed': isFieldChanged('clientGroup') }" :disabled="!hasPermission('function.update')">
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
              style="width: 100%;" size="small" :class="{ 'input-changed': isFieldChanged('developGroup') }" :disabled="!hasPermission('function.update')">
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
              style="width: 100%;" size="small" :class="{ 'input-changed': isFieldChanged('competitor') }" :disabled="!hasPermission('function.update')">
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
              :class="{ 'input-changed': isFieldChanged('competitorMore') }" :disabled="!hasPermission('function.update')" />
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
              style="width: 100%;" size="small" :class="{ 'input-changed': isFieldChanged('fatherFunctionId') }" :disabled="!hasPermission('function.update')" />
          </el-form-item>

          <el-form-item label="父功能名称：" class="edit-form-item-row"
            :class="{ 'field-changed': isFieldChanged('fatherFunction') }">
            <!-- 详情模式 -->
            <span v-if="!editMode" class="info-value">{{ functionData?.fatherFunction || '-' }}</span>
            <!-- 编辑模式 -->
            <el-input v-else v-model="formData.fatherFunction" placeholder="父功能名称" size="small"
              :class="{ 'input-changed': isFieldChanged('fatherFunction') }" :disabled="!hasPermission('function.update')" />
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
            <el-button v-if="editMode && hasPermission('function.update')" type="primary" size="small" @click="handleAddAttribute"
              :icon="Plus">添加属性</el-button>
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
              <span class="action-author">{{ action.author || '未知' }}</span>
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
        <el-input v-model="evaluationForm.evaluator" placeholder="评估人" disabled />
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
      <el-button type="primary" @click="handleSaveEvaluation">确定</el-button>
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
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { ElForm, ElMessageBox } from 'element-plus';
import { message } from '../utils/message';
import { Edit, Close, Check, Plus, ArrowRight, Refresh, Delete } from '@element-plus/icons-vue';
import type { FunctionItem } from '../api/data';
import { dataApi } from '../api/data';
import { useConfigStore } from '../stores/configStore';
import { useAuthStore } from '../stores/authStore';
import { useOutputStore } from '../stores/outputStore';
import { evaluationApi, type Evaluation, type CreateEvaluationParams } from '../api/evaluation';
import { actionApi, type Action } from '../api/action';
import PhoenixPage from '../components/PhoenixPage.vue';
import { hasPermission } from '../utils/permission';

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

// 采纳平均值对话框
const adoptAverageDialogVisible = ref(false);

// 外包费用万元输入的计算属性
const evaluationFormOutsourceCostWan = computed({
  get: () => {
    const cost = evaluationForm.value.outsourceCost ?? 0;
    // 确保 cost 是数字类型
    const numCost = typeof cost === 'string' ? parseFloat(cost) : Number(cost);
    return isNaN(numCost) ? 0 : numCost / 10000;
  },
  set: (value: number) => {
    evaluationForm.value.outsourceCost = value ? value * 10000 : undefined;
  }
});

// Action 相关
const actions = ref<Action[]>([]);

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
// 详情模式和编辑模式共用同一个视图模式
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

// 表单验证规则
const formRules = {
  function: [
    { required: true, message: '请输入功能名称', trigger: 'blur' },
  ],
};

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
      // 注意：remark 和 requirementDetail 保持原始值（可能是 null/undefined），不要强制转换为空字符串
      // 这样在比较时能正确检测到 null/undefined 和空字符串的区别
      remark: props.function.remark ?? '',
      requirementDetail: props.function.requirementDetail ?? '',
    };

    // 如果进入编辑模式，保存原始数据副本（深拷贝所有字段，排除只读字段）
    if (props.editMode && !props.isNew) {
      // 排除只读字段：id, createdAt, updatedAt, deletedAt, personMonths, outsourceCost（通过评估设置）
      const excludeFields = ['id', 'createdAt', 'updatedAt', 'deletedAt', 'personMonths', 'outsourceCost', 'adoptedEvaluationId'];
      originalFormData.value = {} as Partial<FunctionItem>;

      for (const key in formData.value) {
        if (!excludeFields.includes(key)) {
          const value = formData.value[key as keyof typeof formData.value];
          // 深拷贝值（处理对象和数组）
          // 注意：对于 remark 和 requirementDetail，保存原始值（可能是 null/undefined）
          if (value !== null && value !== undefined) {
            (originalFormData.value as any)[key] = typeof value === 'object' && !Array.isArray(value)
              ? JSON.parse(JSON.stringify(value))
              : value;
          } else {
            // 保存 null 或 undefined，用于后续比较
            (originalFormData.value as any)[key] = value;
          }
        }
      }
      // 确保 remark 和 requirementDetail 的原始值被正确保存（从 props.function 获取，而不是 formData）
      // 这样可以正确比较 null/undefined 和空字符串的区别
      (originalFormData.value as any).remark = props.function.remark ?? null;
      (originalFormData.value as any).requirementDetail = props.function.requirementDetail ?? null;
      // 深拷贝 attributes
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
  // 只在新建模式下更新默认值，避免覆盖已有数据
  if (!props.isNew || props.function || !props.editMode) {
    return;
  }

  const competitors = configOptions.value.competitors || [];
  const clientGroups = configOptions.value.clientGroups || [];
  const tags = configOptions.value.tags || [];
  const developGroups = configOptions.value.developGroups || [];
  const phases = configOptions.value.phases || [];

  // 确保配置选项已加载（至少有一个选项）
  if (competitors.length === 0 && clientGroups.length === 0 && tags.length === 0 &&
    developGroups.length === 0 && phases.length === 0) {
    // 配置选项还未加载，稍后重试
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
      // 使用 nextTick 确保 DOM 更新完成，然后设置默认值
      nextTick(() => {
        updateFormDataDefaults();
        // 如果配置选项还未加载，延迟再试一次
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

// 监听 function 变化，更新表单数据和刷新记录
watch(() => props.function, (newFunction, oldFunction) => {
  if (newFunction) {
    const oldId = oldFunction?.id;
    const newId = newFunction.id;
    initFormData();
    if (newId) {
      // 如果ID变化了，或者ID相同但不在编辑模式（说明保存完成），刷新记录
      if (oldId !== newId || (oldId === newId && !props.editMode)) {
        loadEvaluations();
        loadActions();
      }
    }
  }
}, { deep: true, immediate: false });

// 显示评估对话框
const showEvaluationDialog = () => {
  if (!props.function?.id) {
    message.warning('功能ID不存在');
    return;
  }
  editingEvaluationId.value = null;
  const now = new Date();
  evaluationForm.value = {
    functionId: props.function.id,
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
  // 检查是否已归档
  if (evaluation.status === 'archived') {
    message.warning('已归档的评估记录不可编辑');
    return;
  }

  editingEvaluationId.value = evaluation.id;

  // 确保 personMonths 和 outsourceCost 是数字类型（后端可能返回字符串）
  const personMonths = evaluation.personMonths
    ? (typeof evaluation.personMonths === 'string' ? parseFloat(evaluation.personMonths) : Number(evaluation.personMonths))
    : undefined;
  const outsourceCost = evaluation.outsourceCost
    ? (typeof evaluation.outsourceCost === 'string' ? parseFloat(evaluation.outsourceCost) : Number(evaluation.outsourceCost))
    : undefined;

  evaluationForm.value = {
    functionId: evaluation.functionId,
    evaluator: authStore.user?.username || evaluation.evaluator || '用户', // 编辑时也使用当前登录用户
    evaluatedAt: evaluation.evaluatedAt,
    personMonths: personMonths,
    outsourceCost: outsourceCost,
    reason: evaluation.reason || '',
  };
  evaluationDialogVisible.value = true;
};

// 保存评估
const handleSaveEvaluation = async () => {
  if (!evaluationFormRef.value) return;

  try {
    await evaluationFormRef.value.validate();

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

    if (editingEvaluationId.value) {
      // 检查是否已归档
      const editingEvaluation = evaluations.value.find(e => e.id === editingEvaluationId.value);
      if (editingEvaluation?.status === 'archived') {
        message.warning('已归档的评估记录不可修改');
        return;
      }

      // 更新
      const res = await evaluationApi.updateEvaluation(editingEvaluationId.value, {
        evaluator: evaluationForm.value.evaluator,
        evaluatedAt: evaluationForm.value.evaluatedAt,
        personMonths: evaluationForm.value.personMonths,
        outsourceCost: evaluationForm.value.outsourceCost,
        reason: evaluationForm.value.reason,
      });
      if (res.data.code === 200) {
        message.success('更新成功');
        evaluationDialogVisible.value = false;
        await Promise.all([
          loadEvaluations(),
          loadActions(),
        ]);
      }
    } else {
      // 创建
      const res = await evaluationApi.createEvaluation(evaluationForm.value);
      if (res.data.code === 200) {
        message.success('创建成功');
        evaluationDialogVisible.value = false;
        await Promise.all([
          loadEvaluations(),
          loadActions(),
        ]);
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

    await ElMessageBox.confirm('确定要删除这条评估记录吗？', '确认删除', {
      type: 'warning',
    });
    const res = await evaluationApi.deleteEvaluation(id);
    if (res.data.code === 200) {
      message.success('删除成功');
      await Promise.all([
        loadEvaluations(),
        loadActions(),
      ]);
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      message.error(error.response?.data?.message || '删除失败');
    }
  }
};

// 采纳评估
const handleAdoptEvaluation = async (evaluation: Evaluation) => {
  try {
    if (!props.function?.id) {
      message.warning('功能ID不存在');
      return;
    }

    const updateData: Partial<FunctionItem> = {};
    const changes: Record<string, [any | null, any | null]> = {};

    // 更新人月数和外包费用（0表示没有，也需要更新）
    updateData.personMonths = evaluation.personMonths ?? 0;
    updateData.outsourceCost = evaluation.outsourceCost ?? 0;
    changes.personMonths = [props.function.personMonths ?? 0, evaluation.personMonths ?? 0];
    changes.outsourceCost = [props.function.outsourceCost ?? 0, evaluation.outsourceCost ?? 0];

    const confirmMessage = `确定要采纳 ${evaluation.evaluator} 的评估吗？\n\n` +
      (evaluation.personMonths ? `人月数：${evaluation.personMonths}\n` : '') +
      (evaluation.outsourceCost ? `外包费用：${(evaluation.outsourceCost / 10000).toFixed(2)}万元\n` : '') +
      (evaluation.reason ? `\n评估理由：${evaluation.reason}` : '');

    await ElMessageBox.confirm(
      confirmMessage.trim(),
      '确认采纳评估',
      {
        type: 'warning',
        confirmButtonText: '确定采纳',
        cancelButtonText: '取消'
      }
    );

    // 更新功能数据，包括adoptedEvaluationId和adoptedEvaluator（前端缓存字段）
    updateData.adoptedEvaluationId = evaluation.id;
    updateData.adoptedEvaluator = evaluation.evaluator; // 缓存评估人信息
    changes.adoptedEvaluationId = [props.function.adoptedEvaluationId ?? 0, evaluation.id];

    const res = await dataApi.updateFunction(props.function.id, updateData, authStore.user?.username || undefined);
    if (res.data.code === 200) {
      const updatedFunction = res.data.data;
      // 确保前端缓存字段也被更新
      if (updatedFunction) {
        (updatedFunction as any).adoptedEvaluator = evaluation.evaluator;
      }

      // 标记评估记录为已归档（采纳必须同时归档）
      try {
        await evaluationApi.updateEvaluation(evaluation.id, {
          status: 'archived', // 采纳时必须同时归档
        });
      } catch (error) {
        console.error('更新评估记录失败:', error);
        message.error('更新评估记录状态失败');
        return;
      }

      // 注意：Action 记录已由后端 updateFunction 自动完成，无需手动记录

      message.success('采纳成功');

      // 触发父组件更新，传递完整的功能数据
      emit('save', updatedFunction);

      // 重新加载评估和Action记录（确保状态更新）
      await Promise.all([
        loadEvaluations(),
        loadActions(),
      ]);
    } else {
      message.error(res.data.message || '采纳失败');
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      message.error(error.response?.data?.message || '采纳失败');
    }
  }
};

// 归档评估
const handleArchiveEvaluation = async (evaluation: Evaluation) => {
  try {
    if (!props.function?.id) {
      message.warning('功能ID不存在');
      return;
    }

    if (evaluation.status === 'archived') {
      message.warning('该评估记录已归档');
      return;
    }

    await ElMessageBox.confirm(
      `确定要归档 ${evaluation.evaluator} 的评估吗？\n\n归档后，该评估记录将不可编辑或删除。`,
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
        await actionApi.createAction({
          module: 'function',
          targetId: props.function.id,
          actionType: 'edit',
          changes: {},
          author: authStore.user?.username || undefined,
          description: `归档评估：${evaluation.evaluator}的评估`,
        });
      } catch (error) {
        console.error('记录Action失败:', error);
      }

      message.success('归档成功');

      // 重新加载评估和Action记录
      await Promise.all([
        loadEvaluations(),
        loadActions(),
      ]);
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

// 计算属性：人月平均值和费用平均值
const avgPersonMonths = computed(() => calculatePersonMonthsAverage().average);
const avgOutsourceCost = computed(() => calculateOutsourceCostAverage().average);
const personMonthsCount = computed(() => calculatePersonMonthsAverage().count);
const outsourceCostCount = computed(() => calculateOutsourceCostAverage().count);

// 显示采纳平均值对话框
const showAdoptAverageDialog = () => {
  if (!props.function?.id) {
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
    if (!props.function?.id) {
      message.warning('功能ID不存在');
      return;
    }

    const personMonthsResult = calculatePersonMonthsAverage();
    const outsourceCostResult = calculateOutsourceCostAverage();

    if (personMonthsResult.average === null && outsourceCostResult.average === null) {
      message.warning('没有可用的评估数据');
      return;
    }

    // 创建草稿评估记录
    const res = await evaluationApi.createEvaluation({
      functionId: props.function.id,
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
        // 注意：这里 value 是万元值，需要转换为元来验证
        const costInYuan = evaluationForm.value.outsourceCost ?? 0;
        if (costInYuan < 0) {
          callback(new Error('外包费用不能小于0'));
        } else if (costInYuan > 10000000000) { // 1000000万元 = 10000000000元 = 100亿元
          callback(new Error('外包费用不能超过1000000万元（100亿元）'));
        } else {
          callback();
        }
      },
      trigger: 'blur'
    },
  ],
};

// 编辑
// 扩展属性编辑处理函数
const handleAddAttribute = () => {
  // 添加新的属性项（使用临时键名，避免重复）
  const tempKey = `__temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  attributeKeys.value.push(tempKey);
  attributeValues.value.push('');
  // 同步到 formData
  syncEditArraysToAttributes();
};

const handleRemoveAttributeByIndex = (index: number) => {
  if (index >= 0 && index < attributeKeys.value.length) {
    // 先删除数组项
    attributeKeys.value.splice(index, 1);
    attributeValues.value.splice(index, 1);

    // 立即同步到 formData.attributes
    if (attributeKeys.value.length === 0) {
      // 删除到0个时，设置为 undefined（清空所有属性）
      formData.value.attributes = undefined;
    } else {
      // 还有属性时，同步更新
      syncEditArraysToAttributes();
    }
  }
};

// 属性名输入时实时同步（用于触发修改检测）
const handleAttributeKeyInput = (_index: number) => {
  syncEditArraysToAttributes();
};

const handleAttributeKeyChange = (oldKey: string, index: number) => {
  const newKey = attributeKeys.value[index]?.trim();
  if (newKey && newKey !== oldKey) {
    // 如果键名改变，更新 attributes（blur 时再次同步确保数据正确）
    syncEditArraysToAttributes();
  } else if (!newKey && oldKey && !oldKey.startsWith('__temp_')) {
    // 如果键名为空且原键名不是临时键，移除该项
    handleRemoveAttributeByIndex(index);
  } else if (!newKey) {
    // 如果键名为空，同步更新（保留临时键）
    syncEditArraysToAttributes();
  }
};

const handleAttributeValueChange = (_key: string, _index: number) => {
  syncEditArraysToAttributes();
};

// 优化需求详情格式（调整标题级别）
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
  // 进入编辑模式时，保存原始数据副本（深拷贝所有字段，排除只读字段）
  if (props.function && !props.isNew) {
    // 排除只读字段：id, createdAt, updatedAt, deletedAt, personMonths, outsourceCost（通过评估设置）
    const excludeFields = ['id', 'createdAt', 'updatedAt', 'deletedAt', 'personMonths', 'outsourceCost', 'adoptedEvaluationId'];
    originalFormData.value = {} as Partial<FunctionItem>;

    for (const key in formData.value) {
      if (!excludeFields.includes(key)) {
        const value = formData.value[key as keyof typeof formData.value];
        // 深拷贝值（处理对象和数组）
        if (value !== null && value !== undefined) {
          (originalFormData.value as any)[key] = typeof value === 'object' && !Array.isArray(value)
            ? JSON.parse(JSON.stringify(value))
            : value;
        } else {
          // 保存 null 或 undefined，用于后续比较
          (originalFormData.value as any)[key] = value;
        }
      }
    }
    // 确保 remark 和 requirementDetail 的原始值被正确保存（从 props.function 获取，而不是 formData）
    // 这样可以正确比较 null/undefined 和空字符串的区别
    (originalFormData.value as any).remark = props.function.remark ?? null;
    (originalFormData.value as any).requirementDetail = props.function.requirementDetail ?? null;
    // 深拷贝 attributes
    if (props.function.attributes) {
      (originalFormData.value as any).attributes = JSON.parse(JSON.stringify(props.function.attributes));
    } else {
      (originalFormData.value as any).attributes = undefined;
    }
  }
  // 同步 attributes 到编辑数组
  syncAttributesToEditArrays();
  emit('update:editMode', true);
};

// 导入修改工具函数
import { calculateModifiedFields, isValueChanged } from '../utils/modification';
import { adjustHeadingLevels, markdownToHtml } from '../utils/markdown';

// 比较两个值是否相等（处理 null/undefined/空字符串）
// 注意：保留此函数用于向后兼容，但建议使用工具函数 isValueChanged
const isValueEqual = (a: any, b: any): boolean => {
  return !isValueChanged(a, b);
};

// 计算是否有修改（用于禁用确定按钮）
const hasChanges = computed(() => {
  // 新建模式：始终允许保存
  if (props.isNew) {
    return true;
  }

  // 编辑模式：检查是否有修改
  if (!originalFormData.value || !props.editMode) {
    return false;
  }

  // 排除只读字段
  const excludeFields = ['id', 'createdAt', 'updatedAt', 'deletedAt', 'personMonths', 'outsourceCost', 'adoptedEvaluationId'];

  // 检查原始数据中的所有字段
  for (const field in originalFormData.value) {
    if (excludeFields.includes(field)) {
      continue;
    }

    const originalValue = originalFormData.value[field as keyof typeof originalFormData.value];
    const currentValue = formData.value[field as keyof typeof formData.value];

    if (!isValueEqual(originalValue, currentValue)) {
      return true; // 有修改
    }
  }

  // 检查是否有新增的字段（在 formData 中但不在 originalFormData 中）
  for (const field in formData.value) {
    if (excludeFields.includes(field)) {
      continue;
    }

    if (!(field in originalFormData.value)) {
      const currentValue = formData.value[field as keyof typeof formData.value];
      if (currentValue !== undefined && currentValue !== null && currentValue !== '') {
        return true; // 有新增字段
      }
    }
  }

  return false; // 没有修改
});

// 检查单个字段是否有修改
const isFieldChanged = (fieldName: string): boolean => {
  // 新建模式：不标记
  if (props.isNew || !originalFormData.value || !props.editMode) {
    return false;
  }

  // 排除只读字段
  const excludeFields = ['id', 'createdAt', 'updatedAt', 'deletedAt', 'personMonths', 'outsourceCost', 'adoptedEvaluationId'];
  if (excludeFields.includes(fieldName)) {
    return false;
  }

  const originalValue = originalFormData.value[fieldName as keyof typeof originalFormData.value];
  const currentValue = formData.value[fieldName as keyof typeof formData.value];

  return !isValueEqual(originalValue, currentValue);
};

// 保存
const handleSave = async () => {
  if (!formRef.value) return;

  try {
    await formRef.value.validate();
    // 同步 attributes 编辑数组到 formData
    syncEditArraysToAttributes();

    // 排除只读字段：id, createdAt, updatedAt, deletedAt, personMonths, outsourceCost（通过评估设置）
    const excludeFields = ['id', 'createdAt', 'updatedAt', 'deletedAt', 'personMonths', 'outsourceCost', 'adoptedEvaluationId'];

    // 对于可清空的字符串字段（tag, clientGroup, developGroup, phase, competitor, competitorMore），即使为空字符串也要传递
    const clearableStringFields = ['tag', 'clientGroup', 'developGroup', 'phase', 'competitor', 'competitorMore'];

    let updateData: Partial<FunctionItem> = {};

    if (props.isNew) {
      // 新建模式：传递所有非排除字段
      for (const key in formData.value) {
        if (!excludeFields.includes(key)) {
          const value = formData.value[key as keyof typeof formData.value];

          // 对于可清空的字符串字段，即使值为 undefined、null 或空字符串，也要传递（用于清空数据库中的值）
          if (clearableStringFields.includes(key)) {
            if (value === null || value === undefined || value === '') {
              updateData[key as keyof FunctionItem] = '' as any;
            } else {
              updateData[key as keyof FunctionItem] = value as any;
            }
          } else if (value !== undefined && value !== null) {
            // 其他字段：只有非 undefined 且非 null 时才传递
            // 注意：对于 remark 和 requirementDetail，即使为空字符串也要传递
            if (key === 'remark' || key === 'requirementDetail') {
              updateData[key as keyof FunctionItem] = (value === '' ? '' : value) as any;
            } else {
              updateData[key as keyof FunctionItem] = value as any;
            }
          } else if (key === 'remark' || key === 'requirementDetail') {
            // remark 和 requirementDetail 即使为 undefined/null，也传递空字符串
            updateData[key as keyof FunctionItem] = '' as any;
          }
        }
      }
    } else if (originalFormData.value) {
      // 编辑模式：使用工具函数计算实际修改的字段
      // 注意：FunctionDetailView 需要检查所有字段（包括 remark、requirementDetail），所以 onlyEditableFields 设为 false
      updateData = calculateModifiedFields(originalFormData.value as FunctionItem, formData.value, {
        excludeFields,
        clearableStringFields,
        onlyEditableFields: false, // 检查所有字段，不限于 EDITABLE_FIELDS
      });

      const outputStore = useOutputStore();
      const changedFields = Object.keys(updateData);
      outputStore.addOutput(`🔍 修改检测: ${changedFields.join(', ')}`, 'info');

      // 特殊处理：如果 attributes 从有值变为 undefined/null，需要显式传递 null 给后端
      // 因为 calculateModifiedFields 可能不会包含 undefined 值，或者 isValueChanged 可能没有正确检测
      const originalAttributes = originalFormData.value.attributes;
      const currentAttributes = formData.value.attributes;

      if (originalAttributes && (currentAttributes === undefined || currentAttributes === null)) {
        updateData.attributes = null as any;
      } else if (isValueChanged(originalAttributes, currentAttributes) && !('attributes' in updateData)) {
        // 如果 calculateModifiedFields 没有包含 attributes，但确实有变化，手动添加
        updateData.attributes = (currentAttributes === undefined ? null : currentAttributes) as any;
      }

      // 如果没有任何变更，提示并返回
      if (Object.keys(updateData).length === 0) {
        message.info('没有修改任何内容');
        // 退出编辑模式，保持在详情视图
        emit('update:editMode', false);
        return;
      }
    }

    // 输出更新数据信息到 output
    const outputStore = useOutputStore();
    const updateFields = Object.keys(updateData).join(', ');
    outputStore.addOutput(`📤 发送更新数据 (${updateFields.length} 个字段): ${updateFields}`, 'info');

    // 只发送 save 事件，由父组件处理成功消息
    emit('save', updateData);
  } catch (error) {
    message.warning('请填写必填项');
  }
};

// 取消
const handleCancel = () => {
  if (props.isNew) {
    // 新建模式下，取消应该关闭抽屉
    emit('close');
  } else {
    // 编辑模式下，取消只是退出编辑模式
    initFormData(); // 恢复原数据
    syncAttributesToEditArrays(); // 重置 attributes 编辑数组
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

onMounted(() => {
  if (props.function) {
    initFormData();
    if (props.function.id) {
      loadEvaluations();
      loadActions();
    }
  } else if (props.isNew && props.editMode) {
    // 新建模式，初始化默认值
    initFormData();
  }
});
</script>

<style scoped>
.main-content-scroll {
  height: 100%;
  overflow-y: auto;
  padding: 0px;
}

.info-card {
  margin-bottom: 20px;
}

/* 减少卡片 body 的内边距 */
.info-card :deep(.el-card__body) {
  padding: 2px !important;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.card-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.field-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  line-height: 1.4;
}

.adopted-hint {
  font-size: 12px;
  color: #909399;
  font-style: italic;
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

.requirement-detail-readonly {
  width: 100%;
}

.requirement-detail-readonly :deep(.el-textarea__inner) {
  width: 100%;
  max-height: 800px;
  overflow-y: auto;
  background-color: #f5f7fa;
  color: #303133;
  cursor: default;
  resize: vertical;
}

.requirement-detail-preview {
  padding: 16px;
  min-height: 200px;
  line-height: 1.6;
  color: #303133;
  word-break: break-word;
}

.requirement-detail-preview :deep(h1),
.requirement-detail-preview :deep(h2),
.requirement-detail-preview :deep(h3),
.requirement-detail-preview :deep(h4),
.requirement-detail-preview :deep(h5),
.requirement-detail-preview :deep(h6) {
  margin-top: 24px;
  margin-bottom: 16px;
  font-weight: 600;
  line-height: 1.25;
}

.requirement-detail-preview :deep(h1) {
  font-size: 2em;
  border-bottom: 1px solid #eaecef;
  padding-bottom: 0.3em;
}

.requirement-detail-preview :deep(h2) {
  font-size: 1.5em;
  border-bottom: 1px solid #eaecef;
  padding-bottom: 0.3em;
}

.requirement-detail-preview :deep(h3) {
  font-size: 1.25em;
}

.requirement-detail-preview :deep(h4) {
  font-size: 1em;
}

.requirement-detail-preview :deep(p) {
  margin-bottom: 16px;
}

.requirement-detail-preview :deep(ul),
.requirement-detail-preview :deep(ol) {
  margin-bottom: 16px;
  padding-left: 2em;
}

.requirement-detail-preview :deep(li) {
  margin-bottom: 8px;
}

.requirement-detail-preview :deep(blockquote) {
  padding: 0 1em;
  color: #6a737d;
  border-left: 0.25em solid #dfe2e5;
  margin-bottom: 16px;
}

.requirement-detail-preview :deep(code) {
  padding: 0.2em 0.4em;
  margin: 0;
  font-size: 85%;
  background-color: rgba(27, 31, 35, 0.05);
  border-radius: 3px;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace;
}

.requirement-detail-preview :deep(pre) {
  padding: 16px;
  overflow: auto;
  font-size: 85%;
  line-height: 1.45;
  background-color: #f6f8fa;
  border-radius: 6px;
  margin-bottom: 16px;
}

.requirement-detail-preview :deep(pre code) {
  display: inline;
  max-width: auto;
  padding: 0;
  margin: 0;
  overflow: visible;
  line-height: inherit;
  word-wrap: normal;
  background-color: transparent;
  border: 0;
}

.requirement-detail-preview :deep(table) {
  border-spacing: 0;
  border-collapse: collapse;
  width: 100%;
  margin-bottom: 16px;
}

.requirement-detail-preview :deep(table th),
.requirement-detail-preview :deep(table td) {
  padding: 6px 13px;
  border: 1px solid #dfe2e5;
}

.requirement-detail-preview :deep(table th) {
  font-weight: 600;
  background-color: #f6f8fa;
}

.requirement-detail-preview :deep(table tr:nth-child(2n)) {
  background-color: #f6f8fa;
}

.requirement-detail-preview :deep(a) {
  color: #0366d6;
  text-decoration: none;
}

.requirement-detail-preview :deep(a:hover) {
  text-decoration: underline;
}

.requirement-detail-preview :deep(hr) {
  height: 0.25em;
  padding: 0;
  margin: 24px 0;
  background-color: #e1e4e8;
  border: 0;
}

.requirement-detail-edit-wrapper {
  width: 100%;
  min-height: 200px;
  /* 确保即使内容为空也能看到输入框 */
}

.requirement-detail-textarea {
  width: 100%;
}

.requirement-detail-textarea :deep(.el-textarea__inner) {
  width: 100%;
  min-height: 200px;
  /* 确保即使内容为空也能看到输入框 */
  max-height: 800px;
  overflow-y: auto;
  resize: vertical;
}

.requirement-detail-preview-edit {
  min-height: 300px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background-color: #fff;
  padding: 12px;
}

.attributes-section {
  margin-bottom: 16px;
  /* 匹配 .attributes-section.field-changed 的 padding、margin 和 border，确保高度一致 */
  padding: 4px;
  margin: 2px 0;
  border: 2px solid transparent; /* 透明边框，占用与 .attributes-section.field-changed 相同的空间 */
  box-sizing: border-box;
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
  /* 匹配 .field-changed 的 padding、margin 和 border，确保高度一致 */
  padding: 4px;
  margin: 2px 0;
  border: 2px solid transparent; /* 透明边框，占用与 .field-changed 相同的空间 */
  box-sizing: border-box;
}

.edit-form-item-row :deep(.el-form-item__label) {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
  padding: 0;
  line-height: 32px;
  min-width: 100px;
  flex-shrink: 0;
  min-width: 100px;
}

/* 标记已修改的字段 - 整个框标记 */
.field-changed {
  position: relative;
  background-color: #fffbf0 !important;
  border: 2px solid #f5a623 !important;
  border-radius: 4px;
  /* padding 和 margin 与 .edit-form-item-row 保持一致，确保高度不变 */
  padding: 4px;
  margin: 2px 0;
  box-sizing: border-box;
}

.field-changed::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background-color: #f5a623;
  border-radius: 4px 0 0 4px;
}

/* 扩展属性区域的修改标记 */
.attributes-section.field-changed {
  background-color: #fffbf0 !important;
  border: 2px solid #f5a623 !important;
  border-radius: 4px;
  /* padding 和 margin 与 .attributes-section 保持一致，确保高度不变 */
  padding: 4px;
  margin: 2px 0;
  box-sizing: border-box;
}

/* 标记已修改的输入框 */
:deep(.input-changed) {
  border-color: #f5a623 !important;
  /* 使用更柔和的阴影效果 */
  box-shadow: 0 0 0 1px rgba(245, 166, 35, 0.2) !important;
  background-color: #fffbf0 !important;
}

:deep(.input-changed .el-input__inner),
:deep(.input-changed .el-textarea__inner),
:deep(.input-changed .el-input__wrapper) {
  border-color: #f5a623 !important;
  background-color: #fffbf0 !important;
}

:deep(.input-changed.el-input-number),
:deep(.input-changed.el-select) {
  border-color: #f5a623 !important;
  background-color: #fffbf0 !important;
}

:deep(.input-changed .el-select__wrapper) {
  background-color: #fffbf0 !important;
  border-color: #f5a623 !important;
}

.edit-form-item-row :deep(.el-form-item__content) {
  flex: 1;
  margin-left: 0 !important;
  display: flex;
  align-items: center;
}

.edit-form-item-row .info-value {
  color: #303133;
  word-break: break-word;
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
}

.attributes-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.attribute-item {
  display: flex;
  align-items: flex-start;
  padding: 8px;
  background-color: #f5f7fa;
  border-radius: 4px;
  gap: 8px;
}

.attribute-key {
  font-weight: 500;
  color: #606266;
  min-width: 100px;
  flex-shrink: 0;
}

.attribute-value {
  color: #303133;
  word-break: break-word;
  flex: 1;
}

.attributes-edit-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.attribute-edit-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.function-detail-page {
  height: 100%;
  margin: 0;
  padding: 0;
}

/* 覆盖 drawer body 的默认边距 */
.function-detail-page :deep(.el-drawer__body),
:deep(.el-drawer__body) {
  padding: 0 !important;
  margin: 0 !important;
  height: 100%;
  overflow: hidden;
}

.function-detail-page :deep(.phoenix-page) {
  height: 100%;
  margin: 0;
  padding: 0;
}

.function-detail-page :deep(.phoenix-main) {
  padding: 10;
}

.function-detail-page :deep(.phoenix-header) {
  padding: 0 16px;
}

.function-detail-page :deep(.attributes-content) {
  padding: 16px;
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
  margin-bottom: 2px;
  padding: 6px 8px;
  background-color: #f5f7fa;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 13px;
  line-height: 1.2;
}

.change-field {
  font-weight: 500;
  color: #606266;
  flex-shrink: 0;
}

.change-old {
  color: #f56c6c;
  text-decoration: line-through;
  flex-shrink: 0;
}

.change-arrow {
  color: #909399;
  font-size: 14px;
  flex-shrink: 0;
}

.change-new {
  color: #67c23a;
  font-weight: 500;
  flex-shrink: 0;
}

.average-info {
  padding: 20px 0;
}

.average-item {
  margin-bottom: 24px;
  padding: 16px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.average-item:last-child {
  margin-bottom: 0;
}

.average-label {
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
  font-weight: 500;
}

.average-value {
  font-size: 20px;
  color: #303133;
  font-weight: 600;
  margin-bottom: 4px;
}

.average-count {
  font-size: 12px;
  color: #909399;
}

/* 评估记录样式 */
.evaluations-list {
  max-height: 400px;
  overflow-y: auto;
  padding-right: 4px;
}

.evaluation-item {
  padding: 10px 12px;
  margin-bottom: 8px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background: #fafafa;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.evaluation-item:hover {
  border-color: #c0c4cc;
  background: #f5f7fa;
}

.evaluation-item-adopted {
  border-color: #e6a23c;
  background: #fdf6ec;
}

.evaluation-item-content {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  flex: 1;
  min-width: 0;
  font-size: 13px;
  line-height: 1.5;
}

.evaluation-index {
  font-weight: 600;
  color: #606266;
  flex-shrink: 0;
  min-width: 32px;
  display: inline-block;
}

.evaluation-evaluator {
  font-weight: 500;
  color: #303133;
  flex-shrink: 0;
  min-width: 60px;
  display: inline-block;
}

.evaluation-time {
  font-size: 12px;
  color: #909399;
  flex-shrink: 0;
  min-width: 140px;
  display: inline-block;
}

.evaluation-value {
  font-size: 13px;
  color: #606266;
  font-weight: 500;
  flex-shrink: 0;
  display: inline-block;
}

.evaluation-value-personMonths {
  min-width: 70px;
}

.evaluation-value-outsourceCost {
  min-width: 90px;
}

.evaluation-reason {
  font-size: 13px;
  color: #606266;
  flex-shrink: 0;
}

.evaluation-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

/* 操作记录样式（属性面板） */
.actions-list {
  max-height: 400px;
  overflow-y: auto;
  padding-right: 4px;
}

.action-item {
  padding: 12px;
  margin-bottom: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background: #fafafa;
  transition: all 0.3s;
}

.action-item:hover {
  border-color: #c0c4cc;
  background: #f5f7fa;
}

.action-time {
  font-size: 12px;
  color: #909399;
  margin-left: auto;
}
</style>
