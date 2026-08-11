import { lstat, readFile, readdir } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';

const pfdRoot = resolve('packages/admin-plugin/vue/phoenix-function-develop');
const pfdPackage = JSON.parse(
  await readFile(resolve('packages/admin-plugin/package.json'), 'utf8'),
);
const pfdAllowedPeers = new Set(Object.keys(pfdPackage.peerDependencies ?? {}));
const pfdSourceExtensions = /\.(?:ts|vue)$/u;
const pfdImportPattern = /(?:from\s*|import\s*\()(['"])([^'"]+)\1/gmu;

async function pfdWalk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = join(directory, entry.name);
    const state = await lstat(absolute);
    const display = relative(pfdRoot, absolute).replaceAll('\\', '/');
    if (state.isSymbolicLink()) throw new Error(`Vue payload 不允许符号链接：${display}`);
    if (entry.isDirectory()) files.push(...await pfdWalk(absolute));
    else if (entry.isFile()) files.push(absolute);
  }
  return files;
}

const pfdViolations = [];
for (const file of (await pfdWalk(pfdRoot)).filter(value => pfdSourceExtensions.test(value))) {
  const source = await readFile(file, 'utf8');
  for (const match of source.matchAll(pfdImportPattern)) {
    const specifier = match[2];
    if (
      specifier.startsWith('.') ||
      specifier.startsWith('/@/') ||
      specifier.startsWith('/$/') ||
      pfdAllowedPeers.has(specifier) ||
      [...pfdAllowedPeers].some(peer => specifier.startsWith(`${peer}/`))
    ) continue;
    pfdViolations.push(`${relative(pfdRoot, file)} -> ${specifier}`);
  }
}
if (pfdViolations.length) {
  throw new Error(`Vue payload 仍依赖未交付的裸包：\n${pfdViolations.join('\n')}`);
}

const pfdReport = JSON.parse(
  await readFile(join(pfdRoot, 'runtime/PfdBrowserRuntimes.meta.json'), 'utf8'),
);
if (
  pfdReport.format !== 'esm' ||
  pfdReport.runtime !== 'browser' ||
  pfdReport.artifacts?.length !== 4 ||
  pfdReport.artifacts.some(item => item.externalImports?.length)
) {
  throw new Error('Function 浏览器运行制品报告不完整或仍含外部依赖');
}
console.log(
  `Function Vue runtime closure verified: ${pfdReport.artifacts.length} artifacts, 0 external imports`,
);
