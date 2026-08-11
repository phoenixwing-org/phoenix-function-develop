// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdBuildWorkHoursIdentityImportPlan,
  pfdCollectWorkHoursUserIds,
  pfdProjectWorkHoursDisplayRecords,
  pfdResolveWorkHoursDisplayRecords,
  type PfdWorkHoursStoredRecord,
} from '../vue/phoenix-function-develop/domain/PfdWorkHoursIdentity.ts';

const pfdRecords: PfdWorkHoursStoredRecord[] = [
  { id: 1, workDate: '2026年1月2日', userId: 'user-8', hours: 8, functionId: 10 },
  { id: 2, workDate: '2026年1月3日', userId: 'user-2', hours: 6.5, functionId: 0 },
  { id: 3, workDate: '2026年1月4日', userId: 'user-8', hours: 7, functionId: 10 },
  { id: 4, workDate: '2026年1月5日', userId: 'removed-user', hours: 2, functionId: 0 },
  { id: 5, workDate: '2026年1月6日', userId: 'unknown-user', hours: 3, functionId: 0 },
];

test('PfdWorkHoursIdentity：记录只收集稳定用户 ID，保持首见顺序并去重', () => {
  assert.deepEqual(pfdCollectWorkHoursUserIds(pfdRecords), [
    'user-8', 'user-2', 'removed-user', 'unknown-user',
  ]);
});

test('PfdWorkHoursIdentity：非当前 owner、删除与未知身份均按稳定 ID 确定性显示', () => {
  const result = pfdProjectWorkHoursDisplayRecords(pfdRecords, new Map([
    ['user-8', { id: 'user-8', displayName: '李四', state: 'active' as const }],
    ['user-2', { id: 'user-2', displayName: '王五', state: 'active' as const }],
    ['removed-user', { id: 'removed-user', state: 'deleted' as const }],
  ]));
  assert.deepEqual(result.map(item => [item.userId, item.userName, item.userState]), [
    ['user-8', '李四', 'active'],
    ['user-2', '王五', 'active'],
    ['user-8', '李四', 'active'],
    ['removed-user', '[已删除用户:removed-user]', 'deleted'],
    ['unknown-user', '[未知用户:unknown-user]', 'unknown'],
  ]);
});

test('PfdWorkHoursIdentity：列表只调用一次 Host 批量解析，不产生 N+1', async () => {
  let calls = 0;
  let receivedIds: readonly string[] = [];
  const result = await pfdResolveWorkHoursDisplayRecords(pfdRecords, {
    async resolveUsers(userIds) {
      calls += 1;
      receivedIds = userIds;
      return new Map([
        ['user-8', { id: 'user-8', displayName: '李四' }],
        ['user-2', { id: 'user-2', displayName: '王五' }],
      ]);
    },
  });
  assert.equal(calls, 1);
  assert.deepEqual(receivedIds, ['user-8', 'user-2', 'removed-user', 'unknown-user']);
  assert.equal(result[0]?.userName, '李四');
});

test('PfdWorkHoursIdentity：Legacy 姓名导入必须精确映射；未知或同名拒绝写入计划', () => {
  const plan = pfdBuildWorkHoursIdentityImportPlan([
    { workDate: '2026年2月1日', userName: '李四', hours: 8, functionId: 12 },
    { workDate: '2026年2月2日', userName: '未知', hours: 6, functionId: 0 },
    { workDate: '2026年2月3日', userName: '重名', hours: 4, functionId: 0 },
  ], new Map([
    ['李四', ['user-8']],
    ['重名', ['user-9', 'user-10']],
  ]));
  assert.deepEqual(plan.records, [
    { workDate: '2026年2月1日', userId: 'user-8', hours: 8, functionId: 12 },
  ]);
  assert.deepEqual(plan.issues, [
    { row: 3, userName: '未知', reason: 'missing' },
    { row: 4, userName: '重名', reason: 'ambiguous' },
  ]);
});
