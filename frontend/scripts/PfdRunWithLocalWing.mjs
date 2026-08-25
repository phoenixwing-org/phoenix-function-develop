// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PfdScriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const PfdFrontendRoot = path.resolve(PfdScriptDirectory, '..');
const PfdDefaultWingRoot = path.resolve(PfdFrontendRoot, '../../phoenix-wing');
const PfdWingRoot = path.resolve(process.env.PFD_WING_ROOT || PfdDefaultWingRoot);
const PfdCommand = process.argv[2];
const PfdForwardedArguments = process.argv.slice(3);
if (PfdForwardedArguments[0] === '--') PfdForwardedArguments.shift();
const PfdPnpmCommand = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';

function pfdIsAtLeastVersion(version, minimum) {
  const found = String(version).match(/^(\d+)\.(\d+)\.(\d+)$/)?.slice(1).map(Number);
  const required = String(minimum).match(/^(\d+)\.(\d+)\.(\d+)$/)?.slice(1).map(Number);
  if (!found || !required) return false;
  for (let index = 0; index < required.length; index += 1) {
    if (found[index] > required[index]) return true;
    if (found[index] < required[index]) return false;
  }
  return true;
}

function pfdReadJson(PfdFile) {
  return JSON.parse(fs.readFileSync(PfdFile, 'utf8'));
}

function pfdAssertLocalWing() {
  const PfdManifestPath = path.join(PfdWingRoot, 'package.json');
  const PfdDistEntryPath = path.join(PfdWingRoot, 'dist/index.js');
  if (!fs.existsSync(PfdManifestPath)) {
    throw new Error(`找不到本地 Wing：${PfdWingRoot}`);
  }

  const PfdManifest = pfdReadJson(PfdManifestPath);
  if (PfdManifest.name !== 'phoenix-wing') {
    throw new Error(`PFD_WING_ROOT 不是 phoenix-wing 仓库：${PfdWingRoot}`);
  }
  if (!pfdIsAtLeastVersion(PfdManifest.version, '0.7.1')) {
    throw new Error(`Function 本地验收要求 phoenix-wing@0.7.1+，当前为 ${PfdManifest.version}`);
  }
  if (!fs.existsSync(PfdDistEntryPath)) {
    throw new Error(`Wing 构建制品不存在：${PfdDistEntryPath}`);
  }
}

function pfdRun(PfdCommandName, PfdArguments, PfdOptions = {}) {
  return new Promise((resolve, reject) => {
    const PfdChild = spawn(PfdCommandName, PfdArguments, {
      cwd: PfdOptions.cwd || PfdFrontendRoot,
      env: PfdOptions.env || process.env,
      stdio: 'inherit',
      shell: false,
    });
    const pfdRelaySignal = (PfdSignal) => PfdChild.kill(PfdSignal);
    process.once('SIGINT', pfdRelaySignal);
    process.once('SIGTERM', pfdRelaySignal);
    PfdChild.once('error', reject);
    PfdChild.once('exit', (PfdCode, PfdSignal) => {
      process.removeListener('SIGINT', pfdRelaySignal);
      process.removeListener('SIGTERM', pfdRelaySignal);
      if (PfdSignal) reject(new Error(`${PfdCommandName} 被 ${PfdSignal} 终止`));
      else if (PfdCode === 0) resolve();
      else reject(new Error(`${PfdCommandName} 退出码 ${PfdCode}`));
    });
  });
}

if (PfdCommand !== 'build' && PfdCommand !== 'dev') {
  console.error('用法：node scripts/PfdRunWithLocalWing.mjs <build|dev> [...Vite 参数]');
  process.exit(2);
}

try {
  console.log(`[Pfd][Wing][LOCAL][准备] ${PfdWingRoot}`);
  await pfdRun(PfdPnpmCommand, ['run', 'build'], { cwd: PfdWingRoot });
  pfdAssertLocalWing();

  const PfdEnvironment = {
    ...process.env,
    PFD_WING_MODE: 'local',
    PFD_WING_ROOT: PfdWingRoot,
  };
  const PfdViteArguments = ['exec', 'vite'];
  if (PfdCommand === 'build') PfdViteArguments.push('build');
  PfdViteArguments.push(...PfdForwardedArguments);
  await pfdRun(PfdPnpmCommand, PfdViteArguments, { env: PfdEnvironment });
} catch (PfdError) {
  console.error(`[Pfd][Wing][LOCAL][停止] ${PfdError instanceof Error ? PfdError.message : String(PfdError)}`);
  process.exit(1);
}
