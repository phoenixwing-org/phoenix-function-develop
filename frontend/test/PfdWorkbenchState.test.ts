// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pfdCloseAllWorkbenchTabs,
  pfdCloseWorkbenchTab,
  pfdOpenWorkbenchTab,
  pfdReplaceWorkbenchTabs,
  pfdRestrictWorkbenchTabs,
  type PfdWorkbenchTabState,
} from '../src/stores/PfdWorkbenchState.ts';
import {
  PfdWorkbenchPageMap,
  PfdWorkbenchPages,
  PfdWorkbenchRibbonTabs,
  pfdIsWorkbenchPageId,
} from '../src/config/PfdWorkbenchRegistry.ts';

const pfdState = (
  activeTab: string,
  visibleTabs: string[],
): PfdWorkbenchTabState => ({ activeTab, visibleTabs });

test('PfdWorkbenchRegistry：页面 ID 唯一且索引完整', () => {
  const pageIds = PfdWorkbenchPages.map((page) => page.id);
  assert.equal(new Set(pageIds).size, pageIds.length);
  assert.equal(PfdWorkbenchPageMap.size, PfdWorkbenchPages.length);
  for (const page of PfdWorkbenchPages) {
    assert.equal(PfdWorkbenchPageMap.get(page.id), page);
  }
});

test('PfdWorkbenchRegistry：所有页面都引用有效 Ribbon 分类', () => {
  const ribbonTabIds = new Set(PfdWorkbenchRibbonTabs.map((tab) => tab.id));
  for (const page of PfdWorkbenchPages) {
    assert.equal(ribbonTabIds.has(page.ribbonTab), true);
  }
});

test('PfdWorkbenchRegistry：未知持久化 ID 不会被当作页面', () => {
  assert.equal(pfdIsWorkbenchPageId('table'), true);
  assert.equal(pfdIsWorkbenchPageId('unknown'), false);
});

test('PfdWorkbenchState：打开页面保留顺序并原子激活', () => {
  const opened = pfdOpenWorkbenchTab(pfdState('list', ['list']), 'cards');
  assert.deepEqual(opened, pfdState('cards', ['list', 'cards']));

  const reopened = pfdOpenWorkbenchTab(opened, 'list');
  assert.deepEqual(reopened, pfdState('list', ['list', 'cards']));
});

test('PfdWorkbenchState：关闭非活动页不改变当前页', () => {
  const nextState = pfdCloseWorkbenchTab(
    pfdState('cards', ['list', 'cards', 'table']),
    'list',
  );
  assert.deepEqual(nextState, pfdState('cards', ['cards', 'table']));
});

test('PfdWorkbenchState：关闭活动页回退到最后打开页', () => {
  const nextState = pfdCloseWorkbenchTab(
    pfdState('table', ['list', 'cards', 'table']),
    'table',
  );
  assert.deepEqual(nextState, pfdState('cards', ['list', 'cards']));
});

test('PfdWorkbenchState：关闭最后页同时清空活动页', () => {
  const nextState = pfdCloseWorkbenchTab(pfdState('list', ['list']), 'list');
  assert.deepEqual(nextState, pfdState('', []));
});

test('PfdWorkbenchState：恢复状态时去重并修复失效活动页', () => {
  const nextState = pfdReplaceWorkbenchTabs(
    pfdState('unknown', ['list', 'cards']),
    ['cards', 'cards', 'list'],
  );
  assert.deepEqual(nextState, pfdState('cards', ['cards', 'list']));
});

test('PfdWorkbenchState：未知或失权页被原子清理', () => {
  const nextState = pfdRestrictWorkbenchTabs(
    pfdState('unknown', ['list', 'unknown', 'cards']),
    ['list', 'cards'],
  );
  assert.deepEqual(nextState, pfdState('list', ['list', 'cards']));
});

test('PfdWorkbenchState：关闭全部保持空状态不变量', () => {
  assert.deepEqual(pfdCloseAllWorkbenchTabs(), pfdState('', []));
});
