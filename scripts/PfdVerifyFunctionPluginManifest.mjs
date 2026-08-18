import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../packages/admin-plugin/manifest.json', import.meta.url), 'utf8'));
const packageManifest = JSON.parse(await readFile(new URL('../packages/admin-plugin/package.json', import.meta.url), 'utf8'));
const supportedWingRange = '>=0.7.0 <0.8.0';
const pluginId = 'phoenix-function-develop';
const expectedCapability = `${pluginId}:function:read`;
const expectedWriteCapabilities = [
  `${pluginId}:function:create`,
  `${pluginId}:function:update`,
  `${pluginId}:function:import`,
  `${pluginId}:function:backup:restore`,
];
const expectedBackupPreviewCapability = `${pluginId}:function:backup:preview`;
const expectedBackupExportCapability = `${pluginId}:function:backup:export`;
const expectedPlanReadCapability = `${pluginId}:plan:read`;
const expectedPlanWriteCapabilities = [
  `${pluginId}:plan:save`,
  `${pluginId}:plan:create`,
  `${pluginId}:plan:update`,
  `${pluginId}:plan:delete`,
  `${pluginId}:plan:import`,
];
const expectedConfigReadCapability = `${pluginId}:config:read`;
const expectedConfigUpdateCapability = `${pluginId}:config:update`;
const expectedEvaluationCapabilities = [
  [`${pluginId}:evaluation:read`, 'read'],
  [`${pluginId}:evaluation:create`, 'write'],
  [`${pluginId}:evaluation:update`, 'write'],
  [`${pluginId}:evaluation:delete`, 'write'],
  [`${pluginId}:evaluation:adopt`, 'write'],
];
const expectedDictionaryTypeKeys = [
  `${pluginId}.tag`,
  `${pluginId}.competitor`,
  `${pluginId}.client-group`,
  `${pluginId}.develop-group`,
  `${pluginId}.phase`,
];
const errors = [];

if (manifest.moduleId !== pluginId) errors.push('moduleId 不匹配');
if (manifest.version !== packageManifest.version) errors.push('manifest 与插件包 version 不一致');
if (manifest.formatVersion !== 2) errors.push('Pah manifest 必须使用 formatVersion 2');
if (manifest.wingCompatibility !== supportedWingRange) errors.push('manifest 必须声明已发布 Wing 0.7.0+ 的兼容下限');
if (packageManifest.peerDependencies?.['phoenix-wing'] !== supportedWingRange) errors.push('插件 peerDependency 必须声明已发布 Wing 0.7.0+ 的兼容下限');
for (const [name, specifier] of Object.entries({ ...packageManifest.dependencies, ...packageManifest.peerDependencies })) {
  if (/^(file:|link:|workspace:)/.test(String(specifier))) errors.push(`生产依赖不得使用本地协议：${name}=${specifier}`);
}
if (manifest.apiPrefix !== `/admin/${pluginId}/`) errors.push('apiPrefix 不匹配');
if (!manifest.routes?.every(route => route.id.startsWith(`${pluginId}-`))) errors.push('路由 ID 越界');
if (!manifest.routes?.every(route => route.viewPath.startsWith(`modules/${pluginId}/`))) errors.push('viewPath 越界');
if (manifest.routes?.[0]?.capability !== expectedCapability) errors.push('功能列表 capability 不匹配');
if (!manifest.capabilities?.some(item => item.id === expectedCapability)) errors.push('缺少只读 capability');
if (!manifest.capabilities?.some(item => item.id === expectedPlanReadCapability && item.risk === 'read')) errors.push('缺少计划只读 capability');
for (const capability of expectedPlanWriteCapabilities) {
  if (!manifest.capabilities?.some(item => item.id === capability && item.risk === 'write')) errors.push(`缺少计划写入 capability：${capability}`);
}
if (!manifest.capabilities?.some(item => item.id === expectedConfigReadCapability && item.risk === 'read')) errors.push('缺少配置只读 capability');
if (!manifest.capabilities?.some(item => item.id === expectedConfigUpdateCapability && item.risk === 'write')) errors.push('缺少配置写入 capability');
for (const [capability, risk] of expectedEvaluationCapabilities) {
  if (!manifest.capabilities?.some(item => item.id === capability && item.risk === risk)) errors.push(`缺少评估 capability：${capability}`);
}
if (!manifest.capabilities?.some(item => item.id === expectedBackupPreviewCapability && item.risk === 'read')) errors.push('缺少备份预览 capability');
if (!manifest.capabilities?.some(item => item.id === expectedBackupExportCapability && item.risk === 'read')) errors.push('缺少备份下载 capability');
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
if (!manifest.dataOwnership?.tables?.includes('phoenix_function_evaluation')) errors.push('缺少功能评估表声明');
if (manifest.migrations?.length !== 3 || !manifest.migrations.some(item => item.id === `${pluginId}-function-evaluation` && item.version === 3 && item.artifact?.path === 'migrations/0003-pfd-function-evaluation.sql')) {
  errors.push('缺少 Pah v2 功能评估 DDL 声明');
}
if (!manifest.hostReuse?.includes('dictionary')) errors.push('缺少 Host dictionary 复用声明');
if (!Array.isArray(manifest.dictionaryContributions) || manifest.dictionaryContributions.length !== expectedDictionaryTypeKeys.length) {
  errors.push('Function 业务字典贡献数量不正确');
} else {
  const actualTypeKeys = manifest.dictionaryContributions.map(item => item.typeKey);
  if (JSON.stringify(actualTypeKeys) !== JSON.stringify(expectedDictionaryTypeKeys)) errors.push('Function 业务字典 typeKey 顺序或命名不正确');
  for (const contribution of manifest.dictionaryContributions) {
    if (contribution.retainOnUninstall !== true) errors.push(`字典卸载保留策略不正确：${contribution.typeKey}`);
    if (!Array.isArray(contribution.items) || contribution.items.length === 0) errors.push(`字典缺少默认项：${contribution.typeKey}`);
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Function 插件 Manifest 合法：功能基础资料命名空间完整。');
}
