// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { computed, ref, watch } from 'vue';
import {
  pnwNormalizeWorkbenchDisplayPreferences,
  pnwResolveWorkbenchLayoutState,
  pnwToggleViewBlockVisibility,
  type PnwActivityBarPresentation,
  type PnwActivityTreeAppearance,
  type PnwColorScheme,
  type PnwRibbonAppearance,
  type PnwViewBlockId,
  type PnwWorkbenchDisplayPreferences,
  type PnwWorkbenchDisplaySettingsPositions,
  type PnwWorkbenchLayoutState,
  type PnwWorkbenchTabBarPlacement,
} from 'phoenix-wing';

type PfdLegacyWorkbenchLayoutState = {
  primaryOpen?: boolean;
  bottomOpen?: boolean;
  primaryWidth?: unknown;
  bottomHeight?: unknown;
};

const PfdWorkbenchDisplayStorageKey = 'pfd-workbench-display-v3';
const PfdWorkbenchExpandedNodesStorageKey = 'pfd-workbench-expanded-nodes-v1';
const PfdWorkbenchLayoutStorageKey = 'pfd-workbench-layout-v2';
const PfdLegacyWorkbenchLayoutStorageKey = 'pfd-workbench-layout-v1';

const PfdWorkbenchLayoutDefaults: PnwWorkbenchLayoutState = {
  visibility: {
    primary: true,
    // Bottom 是 Function 工作台的全局区域，不按活动页面重置。
    bottom: false,
    secondary: false,
  },
  sizes: {
    primaryWidth: 286,
    secondaryWidth: 280,
    bottomHeight: 184,
  },
};

const PfdWorkbenchDisplayDefaults: PnwWorkbenchDisplayPreferences =
  pnwNormalizeWorkbenchDisplayPreferences({
    layoutState: PfdWorkbenchLayoutDefaults,
  });

function pfdAsRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function pfdWorkbenchNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function pfdNormalizeWorkbenchLayout(value: unknown): PnwWorkbenchLayoutState {
  const input = pfdAsRecord(value);
  const visibility = pfdAsRecord(input.visibility);
  const sizes = pfdAsRecord(input.sizes);
  return pnwResolveWorkbenchLayoutState({
    visibility: {
      primary: typeof visibility.primary === 'boolean'
        ? visibility.primary
        : PfdWorkbenchLayoutDefaults.visibility.primary,
      bottom: typeof visibility.bottom === 'boolean'
        ? visibility.bottom
        : PfdWorkbenchLayoutDefaults.visibility.bottom,
      secondary: typeof visibility.secondary === 'boolean'
        ? visibility.secondary
        : PfdWorkbenchLayoutDefaults.visibility.secondary,
    },
    sizes: {
      primaryWidth: pfdWorkbenchNumber(
        sizes.primaryWidth,
        PfdWorkbenchLayoutDefaults.sizes.primaryWidth,
      ),
      secondaryWidth: pfdWorkbenchNumber(
        sizes.secondaryWidth,
        PfdWorkbenchLayoutDefaults.sizes.secondaryWidth,
      ),
      bottomHeight: pfdWorkbenchNumber(
        sizes.bottomHeight,
        PfdWorkbenchLayoutDefaults.sizes.bottomHeight,
      ),
    },
  });
}

function pfdNormalizeWorkbenchDisplayPreferences(
  value: unknown,
): PnwWorkbenchDisplayPreferences {
  return pnwNormalizeWorkbenchDisplayPreferences(value, PfdWorkbenchDisplayDefaults);
}

function pfdLoadWorkbenchDisplayPreferences(): PnwWorkbenchDisplayPreferences {
  try {
    const displaySaved = localStorage.getItem(PfdWorkbenchDisplayStorageKey);
    if (displaySaved) return pfdNormalizeWorkbenchDisplayPreferences(JSON.parse(displaySaved));

    const saved = localStorage.getItem(PfdWorkbenchLayoutStorageKey);
    if (saved) {
      return pfdNormalizeWorkbenchDisplayPreferences({
        layoutState: pfdNormalizeWorkbenchLayout(JSON.parse(saved)),
      });
    }

    const legacySaved = localStorage.getItem(PfdLegacyWorkbenchLayoutStorageKey);
    if (!legacySaved) return pfdNormalizeWorkbenchDisplayPreferences({});
    const legacy = JSON.parse(legacySaved) as PfdLegacyWorkbenchLayoutState;
    return pfdNormalizeWorkbenchDisplayPreferences({
      layoutState: {
        visibility: {
          primary: legacy.primaryOpen ?? PfdWorkbenchLayoutDefaults.visibility.primary,
          bottom: legacy.bottomOpen ?? PfdWorkbenchLayoutDefaults.visibility.bottom,
          secondary: false,
        },
        sizes: {
          primaryWidth: legacy.primaryWidth,
          secondaryWidth: PfdWorkbenchLayoutDefaults.sizes.secondaryWidth,
          bottomHeight: legacy.bottomHeight,
        },
      },
    });
  } catch {
    return pfdNormalizeWorkbenchDisplayPreferences({});
  }
}

function pfdNormalizeExpandedNodeIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((nodeId): nodeId is string =>
    typeof nodeId === 'string' && nodeId.length > 0,
  ))];
}

function pfdLoadExpandedNodeIds(): string[] {
  try {
    const saved = localStorage.getItem(PfdWorkbenchExpandedNodesStorageKey);
    return saved ? pfdNormalizeExpandedNodeIds(JSON.parse(saved)) : [];
  } catch {
    return [];
  }
}

/** Function 的 Block 可用性固定在工作台层；不会跟随活动页面改变。 */
export function pfdToggleGlobalWorkbenchBlock(
  layoutState: PnwWorkbenchLayoutState,
  blockId: PnwViewBlockId,
): PnwWorkbenchLayoutState {
  return {
    ...layoutState,
    visibility: pnwToggleViewBlockVisibility(
      { primary: true, bottom: true },
      layoutState.visibility,
      blockId,
    ),
  };
}

export function usePfdWorkbenchLayout() {
  const pfdDisplayPreferences = ref<PnwWorkbenchDisplayPreferences>(
    pfdLoadWorkbenchDisplayPreferences(),
  );
  const pfdExpandedNodeIds = ref<string[]>(pfdLoadExpandedNodeIds());

  watch(
    pfdDisplayPreferences,
    (preferences) => {
      localStorage.setItem(PfdWorkbenchDisplayStorageKey, JSON.stringify(preferences));
    },
    { deep: true },
  );

  watch(pfdExpandedNodeIds, (nodeIds) => {
    localStorage.setItem(PfdWorkbenchExpandedNodesStorageKey, JSON.stringify(nodeIds));
  }, { deep: true });

  const pfdUpdateDisplayPreferences = (
    patch: Partial<PnwWorkbenchDisplayPreferences>,
  ) => {
    pfdDisplayPreferences.value = pfdNormalizeWorkbenchDisplayPreferences({
      ...pfdDisplayPreferences.value,
      ...patch,
    });
  };

  const pfdLayoutState = computed<PnwWorkbenchLayoutState>({
    get: () => pfdDisplayPreferences.value.layoutState,
    set: (layoutState) => pfdUpdateDisplayPreferences({ layoutState }),
  });

  const pfdSetWorkbenchLayoutState = (layoutState: PnwWorkbenchLayoutState) => {
    pfdLayoutState.value = layoutState;
  };

  const pfdToggleBlock = (blockId: PnwViewBlockId) => {
    pfdLayoutState.value = pfdToggleGlobalWorkbenchBlock(pfdLayoutState.value, blockId);
  };

  return {
    pfdLayoutState,
    pfdPresentation: computed<PnwActivityBarPresentation>({
      get: () => pfdDisplayPreferences.value.presentation,
      set: (presentation) => pfdUpdateDisplayPreferences({ presentation }),
    }),
    pfdRibbonAppearance: computed<PnwRibbonAppearance>({
      get: () => pfdDisplayPreferences.value.ribbonAppearance,
      set: (ribbonAppearance) => pfdUpdateDisplayPreferences({ ribbonAppearance }),
    }),
    pfdTreeCollapsed: computed<boolean>({
      get: () => pfdDisplayPreferences.value.treeCollapsed,
      set: (treeCollapsed) => pfdUpdateDisplayPreferences({ treeCollapsed }),
    }),
    pfdTreeAppearance: computed<PnwActivityTreeAppearance>({
      get: () => pfdDisplayPreferences.value.treeAppearance,
      set: (treeAppearance) => pfdUpdateDisplayPreferences({ treeAppearance }),
    }),
    pfdColorScheme: computed<PnwColorScheme>({
      get: () => pfdDisplayPreferences.value.colorScheme,
      set: (colorScheme) => pfdUpdateDisplayPreferences({ colorScheme }),
    }),
    pfdTabBarPlacement: computed<PnwWorkbenchTabBarPlacement>({
      get: () => pfdDisplayPreferences.value.tabBarPlacement,
      set: (tabBarPlacement) => pfdUpdateDisplayPreferences({ tabBarPlacement }),
    }),
    pfdDisplaySettingsPositions: computed<PnwWorkbenchDisplaySettingsPositions>({
      get: () => pfdDisplayPreferences.value.settingsPositions,
      set: (settingsPositions) => pfdUpdateDisplayPreferences({ settingsPositions }),
    }),
    pfdExpandedNodeIds: computed<readonly string[]>({
      get: () => pfdExpandedNodeIds.value,
      set: (nodeIds) => {
        pfdExpandedNodeIds.value = pfdNormalizeExpandedNodeIds(nodeIds);
      },
    }),
    pfdPrimaryOpen: computed(() => pfdLayoutState.value.visibility.primary),
    pfdBottomOpen: computed(() => pfdLayoutState.value.visibility.bottom),
    pfdSetWorkbenchLayoutState,
    pfdTogglePrimary: () => pfdToggleBlock('primary'),
    pfdToggleBottom: () => pfdToggleBlock('bottom'),
  };
}
