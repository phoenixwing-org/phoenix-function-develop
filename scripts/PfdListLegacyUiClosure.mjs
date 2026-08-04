import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// 用户指定的旧站演示与后续 1:1 对照金样本；不随当前插件主线移动。
const PFD_LEGACY_COMMIT = '446eba3791a5be4031a98f610be80514ec640c36';
const PFD_PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PFD_HOST_VUE_ROOT = path.resolve(PFD_PROJECT_ROOT, '../phoenix-admin-vue');
const PFD_LEGACY_SOURCE_PREFIX = 'frontend/src';

export const PFD_LEGACY_UI_ENTRIES = Object.freeze([
  { id: 'cards', cluster: '功能数据+评估', source: 'views/FunctionCards.vue' },
  { id: 'panorama', cluster: '功能数据+评估', source: 'views/PanoramaView.vue' },
  { id: 'analysis', cluster: '功能数据+评估', source: 'views/FunctionAnalysis.vue' },
  { id: 'annual-plan', cluster: '年度计划+PMS', source: 'views/PlanSchedule.vue' },
  { id: 'project-schedule', cluster: '年度计划+PMS', source: 'views/PMSView.vue' },
  { id: 'work-hours', cluster: '工时', source: 'views/WorkHoursAnalysis.vue' },
  { id: 'data', cluster: '数据+配置', source: 'views/DataManagement.vue' },
  { id: 'config', cluster: '数据+配置', source: 'views/ConfigManagement.vue' },
]);

function pfdLoadLegacyCompilers() {
  const legacyRequire = createRequire(path.join(PFD_PROJECT_ROOT, 'frontend/package.json'));
  const hostVueRequire = createRequire(path.join(PFD_HOST_VUE_ROOT, 'package.json'));
  return {
    typescript: legacyRequire('typescript'),
    // Legacy 没有直接声明 compiler-sfc；迁移门禁以冻结 Host Vue 编译器完整解析 SFC，
    // 不能退回会误截断嵌套 template 的正则。
    parseSfc: hostVueRequire('@vue/compiler-sfc').parse,
  };
}

function pfdReadLegacySource(relativePath) {
  return execFileSync('git', ['-C', PFD_PROJECT_ROOT, 'show', `${PFD_LEGACY_COMMIT}:${PFD_LEGACY_SOURCE_PREFIX}/${relativePath}`], { encoding: 'utf8' });
}

function pfdLegacySourceExists(relativePath) {
  try {
    execFileSync('git', ['-C', PFD_PROJECT_ROOT, 'cat-file', '-e', `${PFD_LEGACY_COMMIT}:${PFD_LEGACY_SOURCE_PREFIX}/${relativePath}`], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function pfdResolveRelativeSource(sourceFile, specifier) {
  if (!specifier.startsWith('.')) return null;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(sourceFile), specifier));
  if (base.startsWith('../')) return null;
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.vue`,
    `${base}.css`,
    `${base}.js`,
    path.posix.join(base, 'index.ts'),
  ];
  return candidates.find(pfdLegacySourceExists) ?? null;
}

function pfdCollectImports(sourceFile, content, typescript, parseSfc) {
  const extension = path.extname(sourceFile);
  const scriptContents = [];
  const styleContents = [];
  const styleSources = [];
  if (extension === '.vue') {
    const parsed = parseSfc(content, { filename: sourceFile });
    if (parsed.errors.length) throw new Error(`无法解析 SFC：${sourceFile}`);
    if (parsed.descriptor.script) scriptContents.push(parsed.descriptor.script.content);
    if (parsed.descriptor.scriptSetup) scriptContents.push(parsed.descriptor.scriptSetup.content);
    for (const style of parsed.descriptor.styles) {
      if (style.src) styleSources.push(style.src);
      styleContents.push(style.content);
    }
  } else {
    scriptContents.push(content);
  }

  const specifiers = new Set(styleSources);
  for (const script of scriptContents) {
    const preprocessed = typescript.preProcessFile(script, true, true);
    for (const item of preprocessed.importedFiles) specifiers.add(item.fileName);
  }
  for (const style of extension === '.css' ? [content] : styleContents) {
    for (const match of style.matchAll(/@import\s+(?:url\()?['\"]([^'\"]+)['\"]/g)) specifiers.add(match[1]);
  }
  return [...specifiers].sort();
}

function pfdLegacyCategory(relativePath) {
  return relativePath.split('/')[0];
}

export function pfdCollectLegacyUiClosure() {
  const { typescript, parseSfc } = pfdLoadLegacyCompilers();
  const queue = PFD_LEGACY_UI_ENTRIES.map(entry => ({ ...entry, source: entry.source }));
  const records = new Map();
  while (queue.length) {
    const current = queue.shift();
    const relative = current.source;
    const prior = records.get(relative);
    if (prior) {
      prior.entries.add(current.id);
      prior.clusters.add(current.cluster);
      continue;
    }
    const content = pfdReadLegacySource(current.source);
    const imports = pfdCollectImports(current.source, content, typescript, parseSfc);
    const relativeImports = [];
    for (const specifier of imports) {
      const resolved = pfdResolveRelativeSource(current.source, specifier);
      if (!resolved) continue;
      relativeImports.push(resolved);
      queue.push({ id: current.id, cluster: current.cluster, source: resolved });
    }
    records.set(relative, {
      source: relative,
      category: pfdLegacyCategory(relative),
      entries: new Set([current.id]),
      clusters: new Set([current.cluster]),
      relativeImports: [...new Set(relativeImports)].sort(),
    });
  }
  const files = [...records.values()]
    .map(record => ({ ...record, entries: [...record.entries].sort(), clusters: [...record.clusters].sort() }))
    .sort((left, right) => left.source.localeCompare(right.source));
  const categories = Object.fromEntries(
    [...new Set(files.map(file => file.category))]
      .sort()
      .map(category => [category, files.filter(file => file.category === category).length]),
  );
  return {
    legacyCommit: PFD_LEGACY_COMMIT,
    sourceRoot: `git:${PFD_LEGACY_COMMIT}:${PFD_LEGACY_SOURCE_PREFIX}`,
    totalFiles: files.length,
    categories,
    entries: PFD_LEGACY_UI_ENTRIES,
    files,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(pfdCollectLegacyUiClosure(), null, 2));
}
