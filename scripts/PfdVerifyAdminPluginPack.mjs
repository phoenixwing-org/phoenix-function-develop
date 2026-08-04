import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

const pfdPluginDirectory = resolve('packages/admin-plugin');
const output = execFileSync(
  'npm',
  ['pack', '--dry-run', '--json', '--ignore-scripts'],
  {
    cwd: pfdPluginDirectory,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    // 不写入或修复用户目录的 npm 缓存；pack 无需联网，临时缓存即可。
    env: { ...process.env, npm_config_cache: resolve(tmpdir(), 'pfd-admin-plugin-pack-cache') },
  },
);
const entries = JSON.parse(output);
const files = entries[0]?.files?.map(item => item.path) || [];
const forbidden = files.filter(path => /(^|\/)(test|fixtures|node_modules|runtime-src)(\/|$)|\.test\.[cm]?[jt]sx?$/.test(path));

if (forbidden.length > 0) {
  throw new Error(`插件源码包不得包含测试、fixture、node_modules 或构建源码：${forbidden.join(', ')}`);
}
if (!files.includes('midway/phoenix-function-develop/runtime/PfdFunctionImportExcelRuntime.cjs')) {
  throw new Error('插件源码包缺少已声明的 Excel runtime artifact');
}
if (!files.includes('midway/phoenix-function-develop/pah-plugin.artifacts.json')) {
  throw new Error('插件源码包缺少 Pah descriptor');
}

console.log(`Function 插件源码包通过：${files.length} 项，测试/fixture/runtime-src/node_modules 均未收入。`);
