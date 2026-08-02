import { readFile } from 'node:fs/promises';

const source = new URL('../frontend/src/views/FunctionList.vue', import.meta.url);
const target = new URL('../packages/admin-plugin/vue/phoenix-function-develop/views/FunctionList.vue', import.meta.url);

function viewUi(sourceText) {
  return [
    ...sourceText.matchAll(/<template>[\s\S]*?<\/template>/g),
    ...sourceText.matchAll(/<style(?:\s[^>]*)?>[\s\S]*?<\/style>/g),
  ].map(match => match[0]);
}

const [legacy, plugin] = await Promise.all([readFile(source, 'utf8'), readFile(target, 'utf8')]);
if (JSON.stringify(viewUi(legacy)) !== JSON.stringify(viewUi(plugin))) {
  console.error('FunctionList 存在未经声明的 template/style 差异。');
  process.exitCode = 1;
} else {
  console.log('Function catalog UI：1 个严格一致，0 个已声明差异。');
}
