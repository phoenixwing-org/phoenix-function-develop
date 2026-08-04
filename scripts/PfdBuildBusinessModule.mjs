import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { link, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const pfdRoot = resolve('.');
const pluginRoot = resolve('packages/admin-plugin');
const epoch = new Date('1980-01-01T00:00:00.000Z');

function pfdArg(name) {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}

function pfdSha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function pfdGitClean() {
  return execFileSync('git', ['status', '--porcelain'], { cwd: pfdRoot, encoding: 'utf8' }).trim() === '';
}

function pfdSafeRelative(value) {
  if (!value || value.startsWith('/') || value.split('/').includes('..') || value.includes('\\')) {
    throw new Error(`不安全的模块包路径：${value}`);
  }
  return value;
}

async function pfdWalkFiles(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const result = [];
  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
    const absolute = join(directory, entry.name);
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    const state = await lstat(absolute);
    if (state.isSymbolicLink()) throw new Error(`模块包不允许符号链接：${path}`);
    if (entry.isDirectory()) result.push(...await pfdWalkFiles(absolute, path));
    else if (entry.isFile()) result.push(path);
    else throw new Error(`模块包不允许非常规文件：${path}`);
  }
  return result;
}

async function pfdNormalizeTree(directory) {
  const files = await pfdWalkFiles(directory);
  for (const path of files) await utimes(join(directory, path), epoch, epoch);
  await utimes(directory, epoch, epoch);
  return files;
}

async function pfdBuildSourcePackage(stageDirectory) {
  const packDirectory = join(stageDirectory, 'npm-pack');
  await mkdir(packDirectory);
  const output = execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', packDirectory], {
    cwd: pluginRoot,
    encoding: 'utf8',
    env: { ...process.env, npm_config_cache: join(tmpdir(), 'pfd-business-module-npm-cache') },
  });
  const entry = JSON.parse(output)[0];
  if (!entry?.filename) throw new Error('npm pack 未返回源码包文件名');
  const tarball = join(packDirectory, entry.filename);
  execFileSync('tar', ['-xzf', tarball, '-C', packDirectory]);
  await rename(join(packDirectory, 'package'), join(stageDirectory, 'payload'));
  await rm(packDirectory, { recursive: true, force: true });
}

async function pfdWriteIntegrity(stageDirectory) {
  const files = (await pfdWalkFiles(stageDirectory)).filter(path => path !== 'integrity.json').sort();
  const entries = [];
  for (const path of files) {
    const bytes = await readFile(join(stageDirectory, path));
    entries.push({ path: pfdSafeRelative(path), size: bytes.length, sha256: pfdSha256(bytes) });
  }
  await writeFile(join(stageDirectory, 'integrity.json'), `${JSON.stringify({ formatVersion: 1, algorithm: 'sha256', files: entries }, null, 2)}\n`);
}

async function pfdPublishNoReplace(temporaryArchive, outputPath) {
  try {
    await link(temporaryArchive, outputPath);
  } catch (error) {
    if (error?.code === 'EEXIST') throw new Error(`拒绝覆盖已存在的模块包：${basename(outputPath)}`);
    throw error;
  }
}

const outputValue = pfdArg('--output');
if (!outputValue) throw new Error('必须显式提供 --output <*.pah.cool>');
if (!process.argv.includes('--allow-dirty') && !pfdGitClean()) {
  throw new Error('模块包只能从干净 Git 工作树构建；候选测试必须显式使用 --allow-dirty');
}
const outputPath = resolve(outputValue);
const outputRelative = relative(pfdRoot, outputPath);
const outputIsInsideWorktree = outputRelative && !outputRelative.startsWith(`..${sep}`) && outputRelative !== '..' && !outputRelative.startsWith('..');
if (outputPath === pfdRoot || !outputPath.endsWith('.pah.cool') || (outputIsInsideWorktree && !outputRelative.startsWith(`dist${sep}admin-plugin${sep}`))) {
  throw new Error('输出必须位于工作树外，或位于已忽略的 dist/admin-plugin/ 下的 .pah.cool 文件');
}
try {
  await lstat(outputPath);
  throw new Error(`拒绝覆盖已存在的模块包：${basename(outputPath)}`);
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}

await mkdir(dirname(outputPath), { recursive: true });
// 临时 archive 与最终输出同目录，link 发布不会因跨文件系统失去 no-replace 原子性。
const stageDirectory = await mkdtemp(join(dirname(outputPath), '.pfd-business-module-'));
try {
  execFileSync(process.execPath, ['scripts/PfdBuildFunctionImportRuntime.mjs'], { cwd: pfdRoot, stdio: 'inherit' });
  execFileSync(process.execPath, ['scripts/PfdVerifyPahV2Artifacts.mjs'], { cwd: pfdRoot, stdio: 'inherit' });
  execFileSync(process.execPath, ['scripts/PfdVerifyAdminPluginPack.mjs'], { cwd: pfdRoot, stdio: 'inherit' });

  const manifest = JSON.parse(await readFile(join(pluginRoot, 'manifest.json'), 'utf8'));
  const packageManifest = JSON.parse(await readFile(join(pluginRoot, 'package.json'), 'utf8'));
  if (manifest.moduleId !== 'phoenix-function-develop' || manifest.version !== packageManifest.version) {
    throw new Error('Function manifest/package 的稳定身份不一致');
  }
  await pfdBuildSourcePackage(stageDirectory);
  await writeFile(join(stageDirectory, 'plugin.json'), `${JSON.stringify({
    formatVersion: 1,
    kind: 'pah-business-module',
    moduleId: manifest.moduleId,
    version: manifest.version,
    sourcePackage: 'payload/package.json',
    manifest: 'payload/manifest.json',
    lifecycle: {
      install: 'pah-controlled',
      upgrade: 'pah-controlled',
      uninstall: 'retain-business-data-by-default',
      reinstall: 'preserve-retained-data',
    },
  }, null, 2)}\n`);
  await pfdWriteIntegrity(stageDirectory);
  const files = await pfdNormalizeTree(stageDirectory);
  const temporaryArchive = join(stageDirectory, `${manifest.moduleId}-${manifest.version}.tmp.pah.cool`);
  execFileSync('zip', ['-X', '-D', '-q', temporaryArchive, ...files], { cwd: stageDirectory });
  execFileSync(process.execPath, ['scripts/PfdVerifyBusinessModule.mjs', '--module', temporaryArchive], { cwd: pfdRoot, stdio: 'inherit' });

  if (pfdArg('--test-before-publish')) {
    if (process.env.NODE_ENV !== 'test') throw new Error('发布窗口测试钩子只允许 NODE_ENV=test 使用');
    await writeFile(outputPath, 'preexisting-content\n', { flag: 'wx' });
  }
  await pfdPublishNoReplace(temporaryArchive, outputPath);
  const bytes = await readFile(outputPath);
  console.log(`Function 不可变业务模块已生成：${basename(outputPath)}，${bytes.length} bytes，sha256:${pfdSha256(bytes)}`);
} finally {
  await rm(stageDirectory, { recursive: true, force: true });
}
