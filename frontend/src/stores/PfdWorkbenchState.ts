// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdWorkbenchTabState = {
  activeTab: string;
  visibleTabs: string[];
};

const pfdUniqueTabs = (tabNames: readonly string[]): string[] =>
  [...new Set(tabNames.filter(Boolean))];

const pfdNormalizeActiveTab = (
  visibleTabs: readonly string[],
  activeTab: string,
): string => (
  visibleTabs.includes(activeTab) ? activeTab : (visibleTabs[0] ?? '')
);

export const pfdOpenWorkbenchTab = (
  state: PfdWorkbenchTabState,
  tabName: string,
): PfdWorkbenchTabState => {
  if (!tabName) return pfdReplaceWorkbenchTabs(state, state.visibleTabs);
  const visibleTabs = state.visibleTabs.includes(tabName)
    ? [...state.visibleTabs]
    : [...state.visibleTabs, tabName];

  return { activeTab: tabName, visibleTabs };
};

export const pfdCloseWorkbenchTab = (
  state: PfdWorkbenchTabState,
  tabName: string,
): PfdWorkbenchTabState => {
  const visibleTabs = state.visibleTabs.filter((visibleTab) => visibleTab !== tabName);
  const activeTab = state.activeTab === tabName
    ? (visibleTabs[visibleTabs.length - 1] ?? '')
    : pfdNormalizeActiveTab(visibleTabs, state.activeTab);

  return { activeTab, visibleTabs };
};

export const pfdReplaceWorkbenchTabs = (
  state: PfdWorkbenchTabState,
  tabNames: readonly string[],
): PfdWorkbenchTabState => {
  const visibleTabs = pfdUniqueTabs(tabNames);
  return {
    activeTab: pfdNormalizeActiveTab(visibleTabs, state.activeTab),
    visibleTabs,
  };
};

export const pfdRestrictWorkbenchTabs = (
  state: PfdWorkbenchTabState,
  allowedTabNames: readonly string[],
): PfdWorkbenchTabState => {
  const allowedTabs = new Set(allowedTabNames);
  return pfdReplaceWorkbenchTabs(
    state,
    state.visibleTabs.filter((tabName) => allowedTabs.has(tabName)),
  );
};

export const pfdCloseAllWorkbenchTabs = (): PfdWorkbenchTabState => ({
  activeTab: '',
  visibleTabs: [],
});
