import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../packages/admin-plugin/manifest.json', import.meta.url), 'utf8'));
const packageManifest = JSON.parse(await readFile(new URL('../packages/admin-plugin/package.json', import.meta.url), 'utf8'));
const pluginId = 'phoenix-function-develop';
const expectedCapability = `${pluginId}:function:read`;
const expectedWriteCapabilities = [
  `${pluginId}:function:create`,
  `${pluginId}:function:update`,
  `${pluginId}:function:import`,
  `${pluginId}:function:backup:restore`,
];
const expectedBackupPreviewCapability = `${pluginId}:function:backup:preview`;
const expectedPlanReadCapability = `${pluginId}:plan:read`;
const errors = [];

if (manifest.moduleId !== pluginId) errors.push('moduleId 不匹配');
if (manifest.version !== packageManifest.version) errors.push('manifest 与插件包 version 不一致');
if (manifest.formatVersion !== 2) errors.push('Pah manifest 必须使用 formatVersion 2');
if (manifest.wingCompatibility !== '>=0.6.2 <0.7.0') errors.push('manifest 必须声明已发布 Wing 0.6.2+ 的兼容下限');
if (packageManifest.peerDependencies?.['phoenix-wing'] !== '>=0.6.2 <0.7.0') errors.push('插件 peerDependency 必须声明已发布 Wing 0.6.2+ 的兼容下限');
for (const [name, specifier] of Object.entries({ ...packageManifest.dependencies, ...packageManifest.peerDependencies })) {
  if (/^(file:|link:|workspace:)/.test(String(specifier))) errors.push(`生产依赖不得使用本地协议：${name}=${specifier}`);
}
if (manifest.apiPrefix !== `/admin/${pluginId}/`) errors.push('apiPrefix 不匹配');
if (!manifest.routes?.every(route => route.id.startsWith(`${pluginId}-`))) errors.push('路由 ID 越界');
if (!manifest.routes?.every(route => route.viewPath.startsWith(`modules/${pluginId}/`))) errors.push('viewPath 越界');
if (manifest.routes?.[0]?.capability !== expectedCapability) errors.push('功能列表 capability 不匹配');
if (!manifest.capabilities?.some(item => item.id === expectedCapability)) errors.push('缺少只读 capability');
if (!manifest.capabilities?.some(item => item.id === expectedPlanReadCapability && item.risk === 'read')) errors.push('缺少计划只读 capability');
if (!manifest.capabilities?.some(item => item.id === expectedBackupPreviewCapability && item.risk === 'read')) errors.push('缺少备份预览 capability');
for (const routeId of ['phoenix-function-develop-annual-plan', 'phoenix-function-develop-project-schedule']) {
  const route = manifest.routes?.find(item => item.id === routeId);
  if (route?.capability !== expectedPlanReadCapability) errors.push(`${routeId} 未绑定计划只读 capability`);
}
for (const capability of expectedWriteCapabilities) {
  if (!manifest.capabilities?.some(item => item.id === capability && item.risk === 'write')) {
    errors.push(`缺少写入 capability：${capability}`);
  }
}
if (!manifest.dataOwnership?.tables?.includes('phoenix_function')) errors.push('缺少功能表声明');
if (!manifest.dataOwnership?.tables?.includes('phoenix_plan')) errors.push('缺少计划表声明');
if (manifest.migrations?.length !== 2) errors.push('缺少 Pah v2 计划只读 DDL 声明');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Function 插件 Manifest 合法：功能基础资料命名空间完整。');
}
