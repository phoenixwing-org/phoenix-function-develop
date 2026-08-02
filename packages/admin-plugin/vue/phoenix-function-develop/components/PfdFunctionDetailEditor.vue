<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { PfdFunctionCatalogItem, PfdFunctionMutationInput } from '../api/PfdFunctionCatalogApi';

const pfdProps = withDefaults(defineProps<{
  function?: PfdFunctionCatalogItem;
  editMode?: boolean;
  isNew?: boolean;
  busy?: boolean;
  canUpdate?: boolean;
}>(), {
  editMode: false,
  isNew: false,
  busy: false,
  canUpdate: false,
});

const emit = defineEmits<{
  close: [];
  save: [data: PfdFunctionMutationInput];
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
        <el-form-item label="对标软件"><el-input v-model="pfdForm.competitor" placeholder="请输入对标软件" /></el-form-item>
        <el-form-item label="多个竞争方"><el-input v-model="pfdForm.competitorMore" placeholder="多个竞争方，用逗号分隔" /></el-form-item>
        <el-form-item label="阶段"><el-input v-model="pfdForm.phase" /></el-form-item>
        <el-form-item label="标签"><el-input v-model="pfdForm.tag" /></el-form-item>
        <el-form-item label="自定义分组"><el-input v-model="pfdForm.clientGroup" /></el-form-item>
        <el-form-item label="开发分组"><el-input v-model="pfdForm.developGroup" /></el-form-item>
        <el-form-item label="人月"><el-input-number v-model="pfdForm.personMonths" :min="0" :precision="2" controls-position="right" /></el-form-item>
        <el-form-item label="外包费用"><el-input-number v-model="pfdForm.outsourceCost" :min="0" :precision="2" controls-position="right" /></el-form-item>
        <el-form-item label="父功能 ID"><el-input-number v-model="pfdForm.fatherFunctionId" :min="0" controls-position="right" /></el-form-item>
        <el-form-item label="父功能名称"><el-input v-model="pfdForm.fatherFunction" /></el-form-item>
      </div>
      <el-form-item label="备注"><el-input v-model="pfdForm.remark" type="textarea" :rows="3" /></el-form-item>
      <el-form-item label="需求详情"><el-input v-model="pfdForm.requirementDetail" type="textarea" :rows="6" /></el-form-item>
      <el-form-item label="扩展属性（JSON 对象）"><el-input v-model="pfdAttributesText" type="textarea" :rows="6" spellcheck="false" /></el-form-item>
    </el-form>

    <dl v-else class="pfd-function-detail-editor__read-grid">
      <template v-for="item in [
        ['功能名称', pfdProps.function?.function], ['目标年份', pfdProps.function?.targetYear], ['对标软件', pfdProps.function?.competitor],
        ['多个竞争方', pfdProps.function?.competitorMore], ['阶段', pfdProps.function?.phase], ['标签', pfdProps.function?.tag],
        ['自定义分组', pfdProps.function?.clientGroup], ['开发分组', pfdProps.function?.developGroup], ['人月', pfdProps.function?.personMonths],
        ['外包费用', pfdProps.function?.outsourceCost], ['父功能', pfdProps.function?.fatherFunction], ['备注', pfdProps.function?.remark],
        ['需求详情', pfdProps.function?.requirementDetail]
      ]" :key="item[0]">
        <dt>{{ item[0] }}</dt><dd>{{ item[1] ?? '-' }}</dd>
      </template>
    </dl>

    <section v-if="!pfdIsEditing" class="pfd-function-detail-editor__attributes">
      <h3>扩展属性</h3>
      <pre>{{ JSON.stringify(pfdProps.function?.attributes || {}, null, 2) }}</pre>
    </section>
    <el-alert type="info" :closable="false" show-icon title="本纵切仅覆盖功能基础资料；评估、删除、导入导出将在后续纵切迁入。" />
  </section>
</template>

<style scoped>
.pfd-function-detail-editor { padding: 18px 20px 24px; color: var(--el-text-color-primary); }
.pfd-function-detail-editor__header { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; border-bottom: 1px solid var(--el-border-color-lighter); margin-bottom: 18px; padding-bottom: 14px; }
.pfd-function-detail-editor__header h2 { margin: 0; font-size: 20px; }.pfd-function-detail-editor__id { color: var(--el-text-color-secondary); font-size: 12px; }
.pfd-function-detail-editor__actions { display: flex; gap: 8px; flex-wrap: wrap; }.pfd-function-detail-editor__grid, .pfd-function-detail-editor__read-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 16px; }
.pfd-function-detail-editor__read-grid { margin: 0; }.pfd-function-detail-editor__read-grid dt { color: var(--el-text-color-secondary); font-size: 13px; }.pfd-function-detail-editor__read-grid dd { margin: 4px 0 18px; min-height: 22px; white-space: pre-wrap; overflow-wrap: anywhere; }
.pfd-function-detail-editor__attributes { border-top: 1px solid var(--el-border-color-lighter); margin-top: 8px; }.pfd-function-detail-editor__attributes h3 { font-size: 14px; }.pfd-function-detail-editor__attributes pre { background: var(--el-fill-color-light); border-radius: 4px; padding: 10px; overflow: auto; }
@media (max-width: 720px) { .pfd-function-detail-editor__header { display: block; }.pfd-function-detail-editor__actions { margin-top: 12px; }.pfd-function-detail-editor__grid, .pfd-function-detail-editor__read-grid { grid-template-columns: 1fr; } }
</style>
