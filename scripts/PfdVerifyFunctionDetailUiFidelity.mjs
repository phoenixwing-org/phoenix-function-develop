import { readFile } from 'node:fs/promises';

const legacySource = new URL('../frontend/src/views/FunctionDetailView.vue', import.meta.url);
const pluginSource = new URL('../packages/admin-plugin/vue/phoenix-function-develop/components/PfdFunctionDetailEditor.vue', import.meta.url);
const evaluationSource = new URL('../packages/admin-plugin/vue/phoenix-function-develop/components/PfdFunctionEvaluationSection.vue', import.meta.url);

const [legacy, plugin, evaluation] = await Promise.all([
  readFile(legacySource, 'utf8'),
  readFile(pluginSource, 'utf8'),
  readFile(evaluationSource, 'utf8'),
]);
const pluginDetail = `${plugin}\n${evaluation}`;

const legacyAnchors = [
  '评估记录',
  '采纳平均值',
  '进行评估',
  '采纳评估ID',
  '采纳评估人',
  '扩展属性',
  '操作记录',
  '刷新操作记录',
];
const pluginAnchors = [
  '评估记录',
  '采纳平均值',
  '进行评估',
  '采纳评估 ID',
  '采纳评估人',
  '扩展属性',
  'pfd-function-detail-editor__property-list',
  'pfd-function-detail-editor__read-item',
  '操作记录',
  'PfdFunctionEvaluationSection',
  'evaluatorUserId',
  '采纳',
  '编辑',
  '归档',
  '删除',
  '需要 function:history:read capability',
  '暂未调用未定义的历史接口',
];

const missingLegacy = legacyAnchors.filter(anchor => !legacy.includes(anchor));
const missingPlugin = pluginAnchors.filter(anchor => !pluginDetail.includes(anchor));
const unexpectedApi = ['/history/'].filter(anchor => pluginDetail.includes(anchor));

if (missingLegacy.length || missingPlugin.length || unexpectedApi.length) {
  console.error(JSON.stringify({ missingLegacy, missingPlugin, unexpectedApi }, null, 2));
  process.exitCode = 1;
} else {
  console.log('Function detail UI：评估记录以独立能力接入，扩展属性与操作历史展示锚点完整；未定义历史 API 保持 fail-closed。');
}
