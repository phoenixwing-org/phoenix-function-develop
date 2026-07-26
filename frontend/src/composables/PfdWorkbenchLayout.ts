// SPDX-FileCopyrightText: 2026 The Phoenix Contributors
// SPDX-License-Identifier: Apache-2.0

import { ref, watch } from 'vue';

export type PfdWorkbenchLayoutState = {
  primaryOpen: boolean;
  bottomOpen: boolean;
  primaryWidth: number;
  bottomHeight: number;
};

const PfdWorkbenchLayoutStorageKey = 'pfd-workbench-layout-v1';

const PfdWorkbenchLayoutDefaults: PfdWorkbenchLayoutState = {
  primaryOpen: true,
  bottomOpen: false,
  primaryWidth: 286,
  bottomHeight: 184,
};

function pfdClampWorkbenchSize(value: unknown, minimum: number, maximum: number, fallback: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(maximum, Math.max(minimum, Math.round(parsed)));
}

function pfdLoadWorkbenchLayout(): PfdWorkbenchLayoutState {
  try {
    const saved = localStorage.getItem(PfdWorkbenchLayoutStorageKey);
    if (!saved) return { ...PfdWorkbenchLayoutDefaults };
    const parsed = JSON.parse(saved) as Partial<PfdWorkbenchLayoutState>;
    return {
      primaryOpen: parsed.primaryOpen ?? PfdWorkbenchLayoutDefaults.primaryOpen,
      bottomOpen: parsed.bottomOpen ?? PfdWorkbenchLayoutDefaults.bottomOpen,
      primaryWidth: pfdClampWorkbenchSize(parsed.primaryWidth, 240, 480, PfdWorkbenchLayoutDefaults.primaryWidth),
      bottomHeight: pfdClampWorkbenchSize(parsed.bottomHeight, 120, 360, PfdWorkbenchLayoutDefaults.bottomHeight),
    };
  } catch {
    return { ...PfdWorkbenchLayoutDefaults };
  }
}

export function usePfdWorkbenchLayout() {
  const pfdInitialLayout = pfdLoadWorkbenchLayout();
  const pfdPrimaryOpen = ref(pfdInitialLayout.primaryOpen);
  const pfdBottomOpen = ref(pfdInitialLayout.bottomOpen);
  const pfdPrimaryWidth = ref(pfdInitialLayout.primaryWidth);
  const pfdBottomHeight = ref(pfdInitialLayout.bottomHeight);

  watch(
    [pfdPrimaryOpen, pfdBottomOpen, pfdPrimaryWidth, pfdBottomHeight],
    ([primaryOpen, bottomOpen, primaryWidth, bottomHeight]) => {
      const pfdLayout: PfdWorkbenchLayoutState = {
        primaryOpen,
        bottomOpen,
        primaryWidth,
        bottomHeight,
      };
      localStorage.setItem(PfdWorkbenchLayoutStorageKey, JSON.stringify(pfdLayout));
    },
  );

  const pfdTogglePrimary = () => {
    pfdPrimaryOpen.value = !pfdPrimaryOpen.value;
  };

  const pfdToggleBottom = () => {
    pfdBottomOpen.value = !pfdBottomOpen.value;
  };

  return {
    pfdPrimaryOpen,
    pfdBottomOpen,
    pfdPrimaryWidth,
    pfdBottomHeight,
    pfdTogglePrimary,
    pfdToggleBottom,
  };
}
