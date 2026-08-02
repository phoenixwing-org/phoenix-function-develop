import { execFile } from 'node:child_process';
import { lstat, mkdir, readFile, readlink, symlink, unlink, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const pfdAction = process.argv[2] || 'status';
const PFD_ALLOWED_ACTIONS = new Set(['mount', 'status', 'unmount']);
if (!PFD_ALLOWED_ACTIONS.has(pfdAction)) throw new Error('只支持 mount、status、unmount');

const pfdRoot = process.cwd();
const pfdModuleId = 'phoenix-function-develop';
const pfdMarkerStart = `# >>> ${pfdModuleId} admin-plugin dev mount >>>`;
const pfdMarkerEnd = `# <<< ${pfdModuleId} admin-plugin dev mount <<<`;
const pfdMounts = [
  {
    label: 'Vue Host',
    hostRoot: resolve(pfdRoot, process.env.PHOENIX_ADMIN_VUE_ROOT || '../phoenix-admin-vue'),
    source: resolve(pfdRoot, 'packages/admin-plugin/vue/phoenix-function-develop'),
  },
  {
    label: 'Node Host',
    hostRoot: resolve(pfdRoot, process.env.PHOENIX_ADMIN_NODE_ROOT || '../phoenix-admin-node'),
    source: resolve(pfdRoot, 'packages/admin-plugin/midway/phoenix-function-develop'),
  },
].map(item => ({ ...item, target: resolve(item.hostRoot, `src/modules/${pfdModuleId}`) }));

async function pfdState(path) {
  try { return await lstat(path); } catch (error) { if (error?.code === 'ENOENT') return undefined; throw error; }
}

async function pfdGitPath(root, name) {
  const { stdout } = await execFileAsync('git', ['rev-parse', '--git-path', name], { cwd: root });
  return resolve(root, stdout.trim());
}

function pfdWithoutManagedBlock(content) {
  let inside = false;
  return content.split(/\r?\n/).filter(line => {
    if (line === pfdMarkerStart) { inside = true; return false; }
    if (line === pfdMarkerEnd) { inside = false; return false; }
    return !inside;
  }).join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
}

async function pfdUpdateExclude(mount, enabled) {
  const exclude = await pfdGitPath(mount.hostRoot, 'info/exclude');
  let current = '';
  try { current = await readFile(exclude, 'utf8'); } catch (error) { if (error?.code !== 'ENOENT') throw error; }
  const base = pfdWithoutManagedBlock(current);
  const pattern = `/${relative(mount.hostRoot, mount.target).replaceAll('\\', '/')}`;
  const next = enabled ? `${base}${base ? '\n\n' : ''}${pfdMarkerStart}\n${pattern}\n${pfdMarkerEnd}\n` : `${base}${base ? '\n' : ''}`;
  await mkdir(dirname(exclude), { recursive: true });
  await writeFile(exclude, next, 'utf8');
}

async function pfdInspect(mount) {
  const state = await pfdState(mount.target);
  if (!state) return { kind: 'missing' };
  if (!state.isSymbolicLink()) return { kind: 'occupied' };
  const value = await readlink(mount.target);
  const actual = resolve(dirname(mount.target), value);
  return { kind: actual === mount.source ? 'mounted' : 'foreign-link', actual };
}

for (const mount of pfdMounts) {
  const state = await pfdInspect(mount);
  if (pfdAction === 'status') {
    console.log(`${mount.label}：${state.kind} (${mount.target})`);
    if (state.kind !== 'mounted') process.exitCode = 1;
    continue;
  }
  if (pfdAction === 'mount') {
    if (!(await pfdState(mount.source))) throw new Error(`${mount.label} 插件源码缺失：${mount.source}`);
    if (state.kind === 'occupied' || state.kind === 'foreign-link') throw new Error(`${mount.label} 拒绝覆盖：${mount.target}`);
    if (state.kind === 'missing') {
      await mkdir(dirname(mount.target), { recursive: true });
      await symlink(relative(dirname(mount.target), mount.source), mount.target, 'dir');
    }
    await pfdUpdateExclude(mount, true);
    console.log(`${mount.label} 已挂载：${mount.target}`);
    continue;
  }
  if (state.kind === 'occupied' || state.kind === 'foreign-link') throw new Error(`${mount.label} 拒绝删除：${mount.target}`);
  if (state.kind === 'mounted') await unlink(mount.target);
  await pfdUpdateExclude(mount, false);
  console.log(`${mount.label} 已卸载：${mount.target}`);
}
