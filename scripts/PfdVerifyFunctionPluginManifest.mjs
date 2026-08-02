import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../packages/admin-plugin/manifest.json', import.meta.url), 'utf8'));
const pluginId = 'phoenix-function-develop';
const expectedCapability = `${pluginId}:function:read`;
const expectedWriteCapabilities = [
  `${pluginId}:function:create`,
  `${pluginId}:function:update`,
];
const errors = [];

if (manifest.moduleId !== pluginId) errors.push('moduleId 不匹配');
if (manifest.formatVersion !== 2) errors.push('Pah manifest 必须使用 formatVersion 2');
if (manifest.apiPrefix !== `/admin/${pluginId}/`) errors.push('apiPrefix 不匹配');
if (!manifest.routes?.every(route => route.id.startsWith(`${pluginId}-`))) errors.push('路由 ID 越界');
if (!manifest.routes?.every(route => route.viewPath.startsWith(`modules/${pluginId}/`))) errors.push('viewPath 越界');
if (manifest.routes?.[0]?.capability !== expectedCapability) errors.push('功能列表 capability 不匹配');
if (!manifest.capabilities?.some(item => item.id === expectedCapability)) errors.push('缺少只读 capability');
for (const capability of expectedWriteCapabilities) {
  if (!manifest.capabilities?.some(item => item.id === capability && item.risk === 'write')) {
    errors.push(`缺少写入 capability：${capability}`);
  }
}
if (!manifest.dataOwnership?.tables?.includes('phoenix_function')) errors.push('缺少功能表声明');
if (!manifest.migrations?.length) errors.push('缺少 Pah v2 生产 DDL 声明');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Function 插件 Manifest 合法：功能基础资料命名空间完整。');
}
