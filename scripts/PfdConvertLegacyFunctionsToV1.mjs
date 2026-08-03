#!/usr/bin/env node

import { build } from 'esbuild';
import { access, link, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const PFD_SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const PFD_REPOSITORY_ROOT = resolve(PFD_SCRIPT_DIRECTORY, '..');
const PFD_PRODUCER_PRODUCT = 'phoenix-function-develop-legacy';

function pfdUsage() {
  return [
    '用法：node scripts/PfdConvertLegacyFunctionsToV1.mjs',
    '  --input <legacy-functions.json>',
    '  --output <functions-backup-v1.json>',
    '  --producer-version <version>',
    '  --created-at <ISO-8601>',
  ].join('\n');
}

function pfdReadArguments(argumentsList) {
  const values = new Map();
  const expected = new Set(['--input', '--output', '--producer-version', '--created-at']);
  for (let index = 0; index < argumentsList.length; index += 2) {
    const key = argumentsList[index];
    const value = argumentsList[index + 1];
    if (!expected.has(key) || !value || values.has(key)) throw new Error(pfdUsage());
    values.set(key, value);
  }
  if (argumentsList.length !== expected.size * 2 || [...expected].some(key => !values.has(key))) throw new Error(pfdUsage());
  return {
    inputPath: resolve(values.get('--input')),
    outputPath: resolve(values.get('--output')),
    producerVersion: values.get('--producer-version'),
    createdAt: values.get('--created-at'),
  };
}

async function pfdReadLegacyArray(inputPath) {
  const bytes = await readFile(inputPath);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) throw new Error('旧站输入必须是裸 functions JSON 数组');
  return parsed;
}

async function pfdLoadCanonicalBackupDomain() {
  const directory = await mkdtemp(join(tmpdir(), 'pfd-backup-cli-domain-'));
  const output = join(directory, 'PfdLegacyFunctionBackup.mjs');
  try {
    await build({
      entryPoints: [join(PFD_REPOSITORY_ROOT, 'packages/admin-plugin/midway/phoenix-function-develop/domain/PfdLegacyFunctionBackup.ts')],
      outfile: output,
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node22',
      logLevel: 'warning',
    });
    return {
      domain: await import(`${pathToFileURL(output).href}?pfd=${Date.now()}`),
      dispose: () => rm(directory, { recursive: true, force: true }),
    };
  } catch (error) {
    await rm(directory, { recursive: true, force: true });
    throw error;
  }
}

async function pfdEnsureOutputAbsent(outputPath) {
  try {
    await access(outputPath, fsConstants.F_OK);
    throw new Error('输出文件已存在；默认不覆盖');
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') return;
    throw error;
  }
}

async function pfdRunDeterministicPublishRaceHook(outputPath) {
  if (process.env.NODE_ENV !== 'test' || process.env.PFD_LEGACY_FUNCTION_BACKUP_TEST_PUBLISH_RACE !== 'occupy-output') return;
  await writeFile(outputPath, 'pfd-test-existing-output', { encoding: 'utf8', flag: 'wx', mode: 0o600 });
}

async function pfdWriteAtomicallyWithoutReplacing(outputPath, text) {
  const temporaryPath = join(dirname(outputPath), `.${PFD_PRODUCER_PRODUCT}-${process.pid}-${Date.now()}.tmp`);
  try {
    await writeFile(temporaryPath, text, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
    await pfdRunDeterministicPublishRaceHook(outputPath);
    try {
      await link(temporaryPath, outputPath);
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'EEXIST') {
        throw new Error('输出文件已存在；默认不覆盖');
      }
      throw error;
    }
  } finally {
    await rm(temporaryPath, { force: true });
  }
}

async function pfdMain() {
  if (process.argv.slice(2).length === 1 && process.argv[2] === '--help') {
    process.stdout.write(`${pfdUsage()}\n`);
    return;
  }
  const { inputPath, outputPath, producerVersion, createdAt } = pfdReadArguments(process.argv.slice(2));
  if (inputPath === outputPath) throw new Error('输入和输出不能是同一路径');
  await pfdEnsureOutputAbsent(outputPath);
  const legacyFunctions = await pfdReadLegacyArray(inputPath);
  const { domain, dispose } = await pfdLoadCanonicalBackupDomain();
  try {
    const preview = domain.pfdBuildLegacyFunctionBackupPreview(legacyFunctions);
    const pack = domain.pfdCreateLegacyFunctionBackupPackage(
      legacyFunctions,
      { product: PFD_PRODUCER_PRODUCT, version: producerVersion },
      createdAt,
    );
    await pfdWriteAtomicallyWithoutReplacing(outputPath, domain.pfdSerializeLegacyFunctionBackupPackage(pack));
    process.stdout.write(`${JSON.stringify({
      rows: preview.total,
      corrections: preview.corrections.length,
      payloadSha256: pack.integrity.payloadSha256,
      payloadByteLength: pack.integrity.payloadByteLength,
    })}\n`);
  } finally {
    await dispose();
  }
}

pfdMain().catch(error => {
  const message = error instanceof Error ? error.message : '未知错误';
  process.stderr.write(`PFD functions v1 转换失败：${message}\n`);
  process.exitCode = 1;
});
