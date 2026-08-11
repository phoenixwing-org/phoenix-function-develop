// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

/**
 * 工时业务记录的身份边界。
 *
 * PostgreSQL 只会保存稳定的 Host userId，绝不把当时的显示名复制进业务表。
 * 显示名由 Host adapter 批量解析；本文件保留 adapter 尚不可用时的确定性展示与
 * Excel 导入映射规则，避免旧 localStorage 的姓名成为新的身份主键。
 */
export type PfdWorkHoursStoredRecord = {
  id?: number;
  workDate: string;
  userId: string;
  hours: number;
  functionId: number;
};

export type PfdWorkHoursResolvedUser = {
  id: string;
  displayName?: string;
  state?: 'active' | 'deleted';
};

export type PfdWorkHoursDisplayRecord = PfdWorkHoursStoredRecord & {
  userName: string;
  userState: 'active' | 'deleted' | 'unknown';
};

export type PfdWorkHoursIdentityAdapter = {
  /** Host 负责一次性批量解析稳定 userId；插件不得自行查询或复制用户表。 */
  resolveUsers(userIds: readonly string[]): Promise<ReadonlyMap<string, PfdWorkHoursResolvedUser>>;
};

export type PfdWorkHoursImportIdentityIssue = {
  row: number;
  userName: string;
  reason: 'missing' | 'ambiguous';
};

export type PfdWorkHoursIdentityImportRecord = {
  workDate: string;
  userName: string;
  hours: number;
  functionId: number;
};

export type PfdWorkHoursIdentityImportPlan = {
  records: PfdWorkHoursStoredRecord[];
  issues: PfdWorkHoursImportIdentityIssue[];
};

const pfdDisplayName = (userId: string, resolved: PfdWorkHoursResolvedUser | undefined) => {
  if (!resolved) return { userName: `[未知用户:${userId}]`, userState: 'unknown' as const };
  if (resolved.state === 'deleted') return { userName: `[已删除用户:${userId}]`, userState: 'deleted' as const };
  const displayName = resolved.displayName?.trim();
  return displayName
    ? { userName: displayName, userState: 'active' as const }
    : { userName: `[未知用户:${userId}]`, userState: 'unknown' as const };
};

/** 归一化、去重并保持首见顺序，作为 Host adapter 的单次批量输入。 */
export function pfdCollectWorkHoursUserIds(records: readonly PfdWorkHoursStoredRecord[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const record of records) {
    const userId = String(record.userId || '').trim();
    if (!userId || seen.has(userId)) continue;
    seen.add(userId);
    result.push(userId);
  }
  return result;
}

/**
 * 以已经取得的 Host 批量结果投影显示名；没有 current actor 特例，所有历史 owner
 * 都按其自身 userId 解析。
 */
export function pfdProjectWorkHoursDisplayRecords(
  records: readonly PfdWorkHoursStoredRecord[],
  users: ReadonlyMap<string, PfdWorkHoursResolvedUser>,
): PfdWorkHoursDisplayRecord[] {
  return records.map(record => ({
    ...record,
    ...pfdDisplayName(record.userId, users.get(record.userId)),
  }));
}

/** N+1 防回归入口：每次列表读取只允许向 Host adapter 发起一次批量请求。 */
export async function pfdResolveWorkHoursDisplayRecords(
  records: readonly PfdWorkHoursStoredRecord[],
  adapter: PfdWorkHoursIdentityAdapter,
): Promise<PfdWorkHoursDisplayRecord[]> {
  const users = await adapter.resolveUsers(pfdCollectWorkHoursUserIds(records));
  return pfdProjectWorkHoursDisplayRecords(records, users);
}

/**
 * Legacy Excel 只有姓名；导入前必须由 Host adapter 生成精确的姓名→稳定 ID 映射。
 * 缺失或同名多 ID 均拒绝进入写入计划，不能猜测当前登录用户。
 */
export function pfdBuildWorkHoursIdentityImportPlan(
  records: readonly PfdWorkHoursIdentityImportRecord[],
  userIdsByDisplayName: ReadonlyMap<string, readonly string[]>,
): PfdWorkHoursIdentityImportPlan {
  const result: PfdWorkHoursStoredRecord[] = [];
  const issues: PfdWorkHoursImportIdentityIssue[] = [];

  records.forEach((record, index) => {
    const userName = record.userName.trim();
    const candidates = Array.from(new Set(userIdsByDisplayName.get(userName) || []));
    if (candidates.length !== 1 || !candidates[0]) {
      issues.push({ row: index + 2, userName, reason: candidates.length === 0 ? 'missing' : 'ambiguous' });
      return;
    }
    result.push({
      workDate: record.workDate,
      userId: candidates[0],
      hours: record.hours,
      functionId: record.functionId,
    });
  });

  return { records: result, issues };
}
