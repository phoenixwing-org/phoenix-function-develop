<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { storage } from '/@/cool';
import {
  pfdAdoptFunctionEvaluation,
  pfdCreateFunctionEvaluation,
  pfdDeleteFunctionEvaluation,
  pfdFetchFunctionEvaluations,
  pfdUpdateFunctionEvaluation,
  type PfdFunctionEvaluationInput,
  type PfdFunctionEvaluationItem,
} from '../api/PfdFunctionEvaluationApi';

const pfdProps = withDefaults(defineProps<{
  functionId?: number;
  adoptedEvaluationId?: number;
  canFunctionUpdate?: boolean;
}>(), { functionId: undefined, adoptedEvaluationId: 0, canFunctionUpdate: false });

const emit = defineEmits<{
  adopted: [result: { id: number; personMonths: number; outsourceCost: number; adoptedEvaluationId: number }];
}>();

const pfdItems = ref<PfdFunctionEvaluationItem[]>([]);
const pfdStats = ref({ total: 0, active: 0, avgPersonMonths: null as number | null, avgOutsourceCost: null as number | null });
const pfdLoading = ref(false);
const pfdDialogVisible = ref(false);
const pfdBusy = ref(false);
const pfdEditingId = ref<number>();
const pfdForm = ref<PfdFunctionEvaluationInput>({});

function pfdHasPermission(action: 'read' | 'create' | 'update' | 'delete' | 'adopt') {
  const expected = `phoenix-function-develop/evaluation/${action}`;
  const permissions = storage.get('base.menuPerms');
  return Array.isArray(permissions) && permissions.some(item => String(item).replace(/:/g, '/').includes(expected));
}

const pfdCanRead = computed(() => pfdHasPermission('read'));
const pfdCanCreate = computed(() => pfdHasPermission('create'));
const pfdCanUpdate = computed(() => pfdHasPermission('update'));
const pfdCanDelete = computed(() => pfdHasPermission('delete'));
const pfdCanAdopt = computed(() => pfdProps.canFunctionUpdate && pfdHasPermission('adopt'));
const pfdAverageAvailable = computed(() => pfdStats.value.active >= 2 && (pfdStats.value.avgPersonMonths !== null || pfdStats.value.avgOutsourceCost !== null));

function pfdDateText(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString('zh-CN', { hour12: false }) : value;
}

function pfdCurrency(value: number) {
  return `${(value / 10000).toFixed(2)} 万元`;
}

async function pfdLoad() {
  if (!pfdProps.functionId || !pfdCanRead.value) {
    pfdItems.value = [];
    pfdStats.value = { total: 0, active: 0, avgPersonMonths: null, avgOutsourceCost: null };
    return;
  }
  pfdLoading.value = true;
  try {
    const result = await pfdFetchFunctionEvaluations(pfdProps.functionId);
    pfdItems.value = result.evaluations;
    pfdStats.value = result.stats;
  } catch (error) {
    pfdItems.value = [];
    ElMessage.error(error instanceof Error ? error.message : '评估记录加载失败');
  } finally {
    pfdLoading.value = false;
  }
}

function pfdOpenCreate() {
  if (!pfdCanCreate.value) return;
  pfdEditingId.value = undefined;
  pfdForm.value = { evaluatedAt: new Date().toISOString(), personMonths: 0, outsourceCost: 0, reason: '' };
  pfdDialogVisible.value = true;
}

function pfdOpenEdit(item: PfdFunctionEvaluationItem) {
  if (!pfdCanUpdate.value || item.status === 'archived') return;
  pfdEditingId.value = item.id;
  pfdForm.value = { evaluatedAt: item.evaluatedAt, personMonths: item.personMonths, outsourceCost: item.outsourceCost, reason: item.reason };
  pfdDialogVisible.value = true;
}

async function pfdSave() {
  if (!pfdProps.functionId) return;
  if (Number(pfdForm.value.personMonths ?? 0) < 0 || Number(pfdForm.value.outsourceCost ?? 0) < 0) {
    ElMessage.warning('人月和外包费用不能小于 0');
    return;
  }
  pfdBusy.value = true;
  try {
    if (pfdEditingId.value) await pfdUpdateFunctionEvaluation(pfdEditingId.value, pfdForm.value);
    else await pfdCreateFunctionEvaluation(pfdProps.functionId, pfdForm.value);
    ElMessage.success(pfdEditingId.value ? '评估已更新' : '评估已创建');
    pfdDialogVisible.value = false;
    await pfdLoad();
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '评估保存失败');
  } finally {
    pfdBusy.value = false;
  }
}

async function pfdArchive(item: PfdFunctionEvaluationItem) {
  try { await ElMessageBox.confirm('归档后该评估不能再编辑或删除。', '归档评估', { type: 'warning' }); } catch { return; }
  pfdBusy.value = true;
  try {
    await pfdUpdateFunctionEvaluation(item.id, { status: 'archived' });
    ElMessage.success('评估已归档');
    await pfdLoad();
  } catch (error) { ElMessage.error(error instanceof Error ? error.message : '评估归档失败'); } finally { pfdBusy.value = false; }
}

async function pfdRemove(item: PfdFunctionEvaluationItem) {
  try { await ElMessageBox.confirm('确定删除这条未归档评估吗？', '删除评估', { type: 'warning' }); } catch { return; }
  pfdBusy.value = true;
  try {
    await pfdDeleteFunctionEvaluation(item.id);
    ElMessage.success('评估已删除');
    await pfdLoad();
  } catch (error) { ElMessage.error(error instanceof Error ? error.message : '评估删除失败'); } finally { pfdBusy.value = false; }
}

async function pfdAdopt(item: PfdFunctionEvaluationItem) {
  if (!pfdProps.functionId || !pfdCanAdopt.value) return;
  try { await ElMessageBox.confirm(`采纳后会将人月 ${item.personMonths}、外包费用 ${pfdCurrency(item.outsourceCost)} 写回功能资料，并归档该评估。`, '采纳评估', { type: 'warning', confirmButtonText: '确定采纳' }); } catch { return; }
  pfdBusy.value = true;
  try {
    const result = await pfdAdoptFunctionEvaluation(pfdProps.functionId, item.id);
    emit('adopted', result.function);
    ElMessage.success('评估已采纳');
    await pfdLoad();
  } catch (error) { ElMessage.error(error instanceof Error ? error.message : '评估采纳失败'); } finally { pfdBusy.value = false; }
}

async function pfdCreateAverage() {
  if (!pfdProps.functionId || !pfdCanCreate.value || !pfdAverageAvailable.value) return;
  const personMonths = pfdStats.value.avgPersonMonths ?? 0;
  const outsourceCost = pfdStats.value.avgOutsourceCost ?? 0;
  try { await ElMessageBox.confirm(`创建平均值评估：人月 ${personMonths}，外包费用 ${pfdCurrency(outsourceCost)}。`, '采纳平均值', { type: 'info', confirmButtonText: '创建评估' }); } catch { return; }
  pfdBusy.value = true;
  try {
    await pfdCreateFunctionEvaluation(pfdProps.functionId, {
      evaluatedAt: new Date().toISOString(), personMonths, outsourceCost,
      reason: `平均值评估（人月：${pfdStats.value.active} 条，费用：${pfdStats.value.active} 条）`,
    });
    ElMessage.success('平均值评估已创建，可继续采纳');
    await pfdLoad();
  } catch (error) { ElMessage.error(error instanceof Error ? error.message : '平均值评估创建失败'); } finally { pfdBusy.value = false; }
}

watch(() => [pfdProps.functionId, pfdCanRead.value], pfdLoad, { immediate: true });
</script>

<template>
  <section class="pfd-function-evaluation" aria-label="评估记录" v-loading="pfdLoading">
    <header class="pfd-function-evaluation__header">
      <div><h3>评估记录</h3><p>评估人由当前 Host 登录身份写入；显示名将在 Host 身份适配完成后批量补全。</p></div>
      <div class="pfd-function-evaluation__actions">
        <el-button size="small" type="success" :disabled="!pfdAverageAvailable || !pfdCanCreate || pfdBusy" @click="pfdCreateAverage">采纳平均值</el-button>
        <el-button size="small" type="primary" :disabled="!pfdCanCreate || pfdBusy" @click="pfdOpenCreate">进行评估</el-button>
      </div>
    </header>
    <el-alert v-if="!pfdCanRead" type="info" :closable="false" show-icon title="当前角色未授予 evaluation:read；评估记录已迁入，等待 Host 重物化权限。" />
    <template v-else>
      <div class="pfd-function-evaluation__stats">
        <span>共 {{ pfdStats.total }} 条</span><span>有效 {{ pfdStats.active }} 条</span>
        <span>平均人月：{{ pfdStats.avgPersonMonths ?? '-' }}</span><span>平均外包费：{{ pfdStats.avgOutsourceCost === null ? '-' : pfdCurrency(pfdStats.avgOutsourceCost) }}</span>
      </div>
      <el-empty v-if="!pfdItems.length" :image-size="52" description="暂无评估记录" />
      <article v-for="(item, index) in pfdItems" v-else :key="item.id" class="pfd-function-evaluation__item" :class="{ 'is-adopted': pfdProps.adoptedEvaluationId === item.id }">
        <div class="pfd-function-evaluation__line">
          <span class="pfd-function-evaluation__index">#{{ index + 1 }}</span><strong>用户 #{{ item.evaluatorUserId }}</strong><span>{{ pfdDateText(item.evaluatedAt) }}</span>
          <span>人月：{{ item.personMonths }}</span><span>费用：{{ pfdCurrency(item.outsourceCost) }}</span>
          <el-tag v-if="pfdProps.adoptedEvaluationId === item.id" type="warning" size="small">已采纳</el-tag>
          <el-tag :type="item.status === 'archived' ? 'success' : 'info'" size="small">{{ item.status === 'archived' ? '已归档' : '草稿' }}</el-tag>
        </div>
        <p v-if="item.reason" class="pfd-function-evaluation__reason">{{ item.reason }}</p>
        <div class="pfd-function-evaluation__item-actions">
          <el-button v-if="item.status !== 'archived' && pfdProps.adoptedEvaluationId !== item.id" link type="success" :disabled="!pfdCanAdopt || pfdBusy" @click="pfdAdopt(item)">采纳</el-button>
          <el-button v-if="item.status !== 'archived'" link type="primary" :disabled="!pfdCanUpdate || pfdBusy" @click="pfdOpenEdit(item)">编辑</el-button>
          <el-button v-if="item.status !== 'archived'" link type="info" :disabled="!pfdCanUpdate || pfdBusy" @click="pfdArchive(item)">归档</el-button>
          <el-button v-if="item.status !== 'archived'" link type="danger" :disabled="!pfdCanDelete || pfdBusy" @click="pfdRemove(item)">删除</el-button>
        </div>
      </article>
    </template>
  </section>

  <el-dialog v-model="pfdDialogVisible" :title="pfdEditingId ? '编辑评估' : '进行评估'" width="min(560px, calc(100vw - 32px))" append-to-body>
    <el-form label-position="top">
      <el-form-item label="评估日期"><el-date-picker v-model="pfdForm.evaluatedAt" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss.SSS[Z]" style="width: 100%" /></el-form-item>
      <div class="pfd-function-evaluation__form-grid"><el-form-item label="人月"><el-input-number v-model="pfdForm.personMonths" :min="0" :precision="2" controls-position="right" style="width:100%" /></el-form-item><el-form-item label="外包费用（元）"><el-input-number v-model="pfdForm.outsourceCost" :min="0" :precision="2" controls-position="right" style="width:100%" /></el-form-item></div>
      <el-form-item label="评估理由"><el-input v-model="pfdForm.reason" type="textarea" :rows="4" maxlength="20000" show-word-limit /></el-form-item>
    </el-form>
    <template #footer><el-button :disabled="pfdBusy" @click="pfdDialogVisible = false">取消</el-button><el-button type="primary" :loading="pfdBusy" @click="pfdSave">保存</el-button></template>
  </el-dialog>
</template>

<style scoped>
.pfd-function-evaluation { border-top: 1px solid var(--el-border-color-lighter); margin-top: 8px; padding-top: 14px; }
.pfd-function-evaluation__header, .pfd-function-evaluation__line, .pfd-function-evaluation__actions, .pfd-function-evaluation__item-actions, .pfd-function-evaluation__stats { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.pfd-function-evaluation__header { justify-content: space-between; }.pfd-function-evaluation__header h3 { margin: 0; font-size: 16px; }.pfd-function-evaluation__header p { color: var(--el-text-color-secondary); font-size: 12px; margin: 4px 0 0; }
.pfd-function-evaluation__stats { color: var(--el-text-color-secondary); font-size: 13px; padding: 10px 0; }.pfd-function-evaluation__item { border: 1px solid var(--el-border-color-lighter); border-left: 3px solid var(--el-color-info-light-5); border-radius: 4px; padding: 10px 12px; margin-bottom: 8px; }.pfd-function-evaluation__item.is-adopted { border-left-color: var(--el-color-warning); }
.pfd-function-evaluation__line { color: var(--el-text-color-secondary); font-size: 13px; }.pfd-function-evaluation__line strong { color: var(--el-text-color-primary); }.pfd-function-evaluation__index { color: var(--el-color-primary); }.pfd-function-evaluation__reason { margin: 8px 0; white-space: pre-wrap; overflow-wrap: anywhere; }.pfd-function-evaluation__item-actions { justify-content: flex-end; }.pfd-function-evaluation__form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
@media (max-width: 640px) { .pfd-function-evaluation__header { align-items: flex-start; }.pfd-function-evaluation__form-grid { grid-template-columns: 1fr; gap: 0; } }
</style>
