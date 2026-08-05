<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { PfdFunctionCatalogItem, PfdFunctionMutationInput } from '../api/PfdFunctionCatalogApi';
import {
  type PfdBusinessDictionaryGroup,
  type PfdBusinessDictionaryItem,
} from '../adapters/PfdBusinessDictionary';
import { pfdFormatBusinessDictionaryValue } from '../domain/PfdBusinessDictionaryCatalog';
import PfdFunctionEvaluationSection from './PfdFunctionEvaluationSection.vue';

type PfdBusinessDictionaryOptions = Partial<Record<PfdBusinessDictionaryGroup, readonly PfdBusinessDictionaryItem[]>>;

const pfdProps = withDefaults(defineProps<{
  function?: PfdFunctionCatalogItem;
  editMode?: boolean;
  isNew?: boolean;
  busy?: boolean;
  canUpdate?: boolean;
  dictionaryOptions?: PfdBusinessDictionaryOptions;
}>(), {
  editMode: false,
  isNew: false,
  busy: false,
  canUpdate: false,
  dictionaryOptions: () => ({}),
});

const emit = defineEmits<{
  close: [];
  save: [data: PfdFunctionMutationInput];
  'evaluation-adopted': [data: { id: number; personMonths: number; outsourceCost: number; adoptedEvaluationId: number }];
  'update:dirty': [value: boolean];
  'update:edit-mode': [value: boolean];
}>();

const pfdEmptyForm = (): PfdFunctionMutationInput => ({
  function: '',
  competitor: '',
  competitorMore: '',
  targetYear: new Date().getFullYear(),
  phase: '',
  personMonths: 0,
  outsourceCost: 0,
  clientGroup: '',
  tag: '',
  developGroup: '',
  fatherFunctionId: 0,
  fatherFunction: '',
  attributes: {},
  remark: '',
  requirementDetail: '',
  adoptedEvaluationId: 0,
});

const pfdForm = reactive<PfdFunctionMutationInput>(pfdEmptyForm());
const pfdAttributesText = ref('{}');
const pfdOriginal = ref('');
const pfdIsEditing = computed(() => pfdProps.editMode || pfdProps.isNew);
const pfdTitle = computed(() => pfdProps.function?.function || (pfdProps.isNew ? '新建功能' : '功能详情'));
const pfdAttributes = computed(() => Object.entries(pfdProps.function?.attributes || {}));

function pfdDictionaryItems(group: PfdBusinessDictionaryGroup) {
  return pfdProps.dictionaryOptions?.[group] || [];
}

function pfdDisplayDictionaryValue(group: PfdBusinessDictionaryGroup, value: string | number | null | undefined) {
  return pfdFormatBusinessDictionaryValue(pfdDictionaryItems(group), value);
}

function pfdStableSnapshot(value: unknown) {
  return JSON.stringify(value, Object.keys((value || {}) as object).sort());
}

function pfdSyncForm() {
  const next = { ...pfdEmptyForm(), ...(pfdProps.function || {}) };
  Object.assign(pfdForm, next);
  pfdAttributesText.value = JSON.stringify(next.attributes || {}, null, 2);
  pfdOriginal.value = pfdStableSnapshot({ ...next, attributes: next.attributes || {} });
  emit('update:dirty', Boolean(pfdProps.isNew));
}

function pfdCurrentSnapshot() {
  return pfdStableSnapshot({ ...pfdForm, attributes: pfdForm.attributes || {} });
}

function pfdBeginEdit() {
  if (!pfdProps.canUpdate || pfdProps.busy) return;
  emit('update:edit-mode', true);
}

function pfdSave() {
  if (!pfdForm.function?.trim()) {
    ElMessage.warning('请输入功能名称');
    return;
  }
  try {
    const parsed = JSON.parse(pfdAttributesText.value || '{}');
    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error('属性必须是对象');
    emit('save', { ...pfdForm, attributes: parsed });
  } catch (error) {
    ElMessage.error(error instanceof Error ? `扩展属性格式错误：${error.message}` : '扩展属性格式错误');
  }
}

watch(() => [pfdProps.function, pfdProps.editMode, pfdProps.isNew], pfdSyncForm, { immediate: true, deep: true });
watch([pfdForm, pfdAttributesText], () => {
  if (!pfdIsEditing.value) return;
  emit('update:dirty', pfdProps.isNew || pfdCurrentSnapshot() !== pfdOriginal.value || pfdAttributesText.value !== JSON.stringify(pfdForm.attributes || {}, null, 2));
}, { deep: true });
</script>

<template>
  <section class="pfd-function-detail-editor" :aria-label="pfdTitle">
    <header class="pfd-function-detail-editor__header">
      <div>
        <h2>{{ pfdTitle }}</h2>
        <span v-if="!pfdIsEditing && pfdProps.function?.id" class="pfd-function-detail-editor__id">ID: {{ pfdProps.function.id }}</span>
      </div>
      <div class="pfd-function-detail-editor__actions">
        <el-button v-if="!pfdIsEditing && pfdProps.canUpdate" type="primary" :disabled="pfdProps.busy" @click="pfdBeginEdit">编辑</el-button>
        <el-button v-if="pfdIsEditing" type="primary" :loading="pfdProps.busy" @click="pfdSave">保存</el-button>
        <el-button :disabled="pfdProps.busy" @click="emit('close')">关闭</el-button>
      </div>
    </header>

    <el-form v-if="pfdIsEditing" label-position="top" class="pfd-function-detail-editor__form">
      <div class="pfd-function-detail-editor__grid">
        <el-form-item label="功能名称" required><el-input v-model="pfdForm.function" placeholder="请输入功能名称" /></el-form-item>
        <el-form-item label="目标年份"><el-input-number v-model="pfdForm.targetYear" :min="2000" :max="2100" controls-position="right" /></el-form-item>
        <el-form-item label="对标软件"><el-select v-model="pfdForm.competitor" filterable allow-create clearable default-first-option placeholder="选择或输入对标软件"><el-option v-for="item in pfdDictionaryItems('competitor')" :key="item.value" :label="item.label" :value="item.value" /></el-select></el-form-item>
        <el-form-item label="多个竞争方"><el-input v-model="pfdForm.competitorMore" placeholder="多个竞争方，用逗号分隔" /></el-form-item>
        <el-form-item label="阶段"><el-select v-model="pfdForm.phase" filterable allow-create clearable default-first-option placeholder="选择或输入阶段"><el-option v-for="item in pfdDictionaryItems('phase')" :key="item.value" :label="item.label" :value="item.value" /></el-select></el-form-item>
        <el-form-item label="标签"><el-select v-model="pfdForm.tag" filterable allow-create clearable default-first-option placeholder="选择或输入标签"><el-option v-for="item in pfdDictionaryItems('tag')" :key="item.value" :label="item.label" :value="item.value" /></el-select></el-form-item>
        <el-form-item label="自定义分组"><el-select v-model="pfdForm.clientGroup" filterable allow-create clearable default-first-option placeholder="选择或输入自定义分组"><el-option v-for="item in pfdDictionaryItems('clientGroup')" :key="item.value" :label="item.label" :value="item.value" /></el-select></el-form-item>
        <el-form-item label="开发分组"><el-select v-model="pfdForm.developGroup" filterable allow-create clearable default-first-option placeholder="选择或输入开发分组"><el-option v-for="item in pfdDictionaryItems('developGroup')" :key="item.value" :label="item.label" :value="item.value" /></el-select></el-form-item>
        <el-form-item label="人月"><el-input-number v-model="pfdForm.personMonths" :min="0" :precision="2" controls-position="right" /></el-form-item>
        <el-form-item label="外包费用"><el-input-number v-model="pfdForm.outsourceCost" :min="0" :precision="2" controls-position="right" /></el-form-item>
        <el-form-item label="父功能 ID"><el-input-number v-model="pfdForm.fatherFunctionId" :min="0" controls-position="right" /></el-form-item>
        <el-form-item label="父功能名称"><el-input v-model="pfdForm.fatherFunction" /></el-form-item>
      </div>
      <el-form-item label="备注"><el-input v-model="pfdForm.remark" type="textarea" :rows="2" /></el-form-item>
      <el-form-item label="需求详情"><el-input v-model="pfdForm.requirementDetail" type="textarea" :rows="4" /></el-form-item>
      <el-form-item label="扩展属性（JSON 对象）"><el-input v-model="pfdAttributesText" type="textarea" :rows="4" spellcheck="false" /></el-form-item>
    </el-form>

    <dl v-else class="pfd-function-detail-editor__read-grid">
      <template v-for="item in [
        { label: '功能名称', value: pfdProps.function?.function }, { label: '目标年份', value: pfdProps.function?.targetYear },
        { label: '对标软件', value: pfdDisplayDictionaryValue('competitor', pfdProps.function?.competitor) }, { label: '多个竞争方', value: pfdProps.function?.competitorMore },
        { label: '阶段', value: pfdDisplayDictionaryValue('phase', pfdProps.function?.phase) }, { label: '标签', value: pfdDisplayDictionaryValue('tag', pfdProps.function?.tag) },
        { label: '自定义分组', value: pfdDisplayDictionaryValue('clientGroup', pfdProps.function?.clientGroup) }, { label: '开发分组', value: pfdDisplayDictionaryValue('developGroup', pfdProps.function?.developGroup) },
        { label: '人月', value: pfdProps.function?.personMonths }, { label: '外包费用', value: pfdProps.function?.outsourceCost },
        { label: '父功能', value: pfdProps.function?.fatherFunction }, { label: '采纳评估 ID', value: pfdProps.function?.adoptedEvaluationId || '-' },
        { label: '采纳评估人', value: pfdProps.function?.adoptedEvaluator || '-' }, { label: '备注', value: pfdProps.function?.remark, wide: true },
        { label: '需求详情', value: pfdProps.function?.requirementDetail, wide: true, detail: true }
      ]" :key="item.label">
        <div class="pfd-function-detail-editor__read-item" :class="{ 'is-wide': item.wide, 'is-detail': item.detail }">
          <dt>{{ item.label }}</dt>
          <dd>{{ item.value ?? '-' }}</dd>
        </div>
      </template>
    </dl>

    <section v-if="!pfdIsEditing" class="pfd-function-detail-editor__attributes">
      <div class="pfd-function-detail-editor__section-header">
        <h3>扩展属性</h3>
        <span>{{ pfdAttributes.length ? `${pfdAttributes.length} 个属性` : '无扩展属性' }}</span>
      </div>
      <dl v-if="pfdAttributes.length" class="pfd-function-detail-editor__property-list">
        <template v-for="[key, value] in pfdAttributes" :key="key">
          <dt>{{ key }}</dt><dd>{{ typeof value === 'object' ? JSON.stringify(value) : String(value) }}</dd>
        </template>
      </dl>
      <el-empty v-else :image-size="52" description="暂无扩展属性" />
    </section>

    <PfdFunctionEvaluationSection v-if="!pfdIsEditing && !pfdProps.isNew && pfdProps.function?.id"
      :function-id="pfdProps.function.id" :adopted-evaluation-id="pfdProps.function.adoptedEvaluationId"
      :can-function-update="pfdProps.canUpdate" @adopted="emit('evaluation-adopted', $event)" />

    <section v-if="!pfdIsEditing && !pfdProps.isNew" class="pfd-function-detail-editor__subsection">
      <div class="pfd-function-detail-editor__section-header">
        <div>
          <h3>操作记录</h3>
          <p>旧版的变更追踪保留为独立历史能力，避免将历史缓存进功能基础资料。</p>
        </div>
        <el-button size="small" text disabled title="需要 function:history:read capability">刷新</el-button>
      </div>
      <el-empty :image-size="52" description="操作记录迁移中，暂未调用未定义的历史接口" />
    </section>

    <el-alert type="info" :closable="false" show-icon title="当前纵切覆盖功能基础资料读写、列表归档和评估记录；操作历史仍保持独立 capability/API 待接入。" />
  </section>
</template>

<style scoped>
.pfd-function-detail-editor { padding: 14px 16px 18px; color: var(--el-text-color-primary); }
.pfd-function-detail-editor__header { display: flex; justify-content: space-between; gap: 12px; align-items: center; border-bottom: 1px solid var(--el-border-color-lighter); margin-bottom: 12px; padding-bottom: 10px; }
.pfd-function-detail-editor__header h2 { margin: 0; font-size: 18px; line-height: 28px; }.pfd-function-detail-editor__id { color: var(--el-text-color-secondary); font-size: 12px; }
.pfd-function-detail-editor__actions { display: flex; gap: 8px; flex-wrap: wrap; }.pfd-function-detail-editor__grid { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(220px, .65fr); gap: 0 14px; }
.pfd-function-detail-editor__form :deep(.el-form-item) { margin-bottom: 10px; }.pfd-function-detail-editor__form :deep(.el-form-item__label) { line-height: 18px; padding-bottom: 3px; font-size: 12px; }.pfd-function-detail-editor__form :deep(.el-select), .pfd-function-detail-editor__form :deep(.el-input-number) { width: 100%; }
.pfd-function-detail-editor__read-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 0; }.pfd-function-detail-editor__read-item { min-width: 0; padding: 10px 12px; border: 1px solid var(--el-border-color-lighter); border-radius: 6px; background: var(--el-fill-color-lighter); }.pfd-function-detail-editor__read-item.is-wide { grid-column: 1 / -1; }.pfd-function-detail-editor__read-grid dt { color: var(--el-text-color-secondary); font-size: 12px; line-height: 18px; }.pfd-function-detail-editor__read-grid dd { margin: 4px 0 0; min-height: 20px; font-size: 14px; line-height: 20px; white-space: pre-wrap; overflow-wrap: anywhere; }.pfd-function-detail-editor__read-item.is-detail dd { max-height: 180px; overflow: auto; padding: 8px 10px; border: 1px solid var(--el-border-color-light); border-radius: 4px; background: var(--el-bg-color); font-family: var(--el-font-family); }
.pfd-function-detail-editor__attributes, .pfd-function-detail-editor__subsection { border-top: 1px solid var(--el-border-color-lighter); margin-top: 6px; padding-top: 12px; }.pfd-function-detail-editor__section-header { display: flex; justify-content: space-between; gap: 12px; align-items: center; }.pfd-function-detail-editor__section-header h3 { margin: 0; font-size: 14px; }.pfd-function-detail-editor__section-header p { margin: 4px 0 0; color: var(--el-text-color-secondary); font-size: 12px; }.pfd-function-detail-editor__section-header > span { color: var(--el-text-color-secondary); font-size: 12px; }.pfd-function-detail-editor__section-actions { display: flex; flex-wrap: wrap; gap: 8px; }.pfd-function-detail-editor__property-list { display: grid; grid-template-columns: minmax(120px, 0.35fr) minmax(0, 1fr); gap: 0; margin: 10px 0 0; background: var(--el-fill-color-light); }.pfd-function-detail-editor__property-list dt, .pfd-function-detail-editor__property-list dd { min-width: 0; margin: 0; padding: 8px 10px; border-bottom: 1px solid var(--el-border-color-lighter); overflow-wrap: anywhere; }.pfd-function-detail-editor__property-list dt { color: var(--el-text-color-secondary); }.pfd-function-detail-editor__property-list dd { background: var(--el-bg-color); }.pfd-function-detail-editor__subsection :deep(.el-empty) { padding: 12px 0; }
@media (max-width: 720px) { .pfd-function-detail-editor { padding: 12px; }.pfd-function-detail-editor__header { display: block; }.pfd-function-detail-editor__actions { margin-top: 10px; }.pfd-function-detail-editor__grid, .pfd-function-detail-editor__read-grid { grid-template-columns: 1fr; }.pfd-function-detail-editor__read-item.is-wide { grid-column: auto; } }
</style>
