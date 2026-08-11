// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdFunctionConfigColumn = {
  prop: string;
  label: string;
  width: number;
  visible: boolean;
  fixed?: 'left' | 'right';
};

export type PfdFunctionYearColor = {
  year: number | 'before' | 'after';
  label: string;
  color: string;
};

export type PfdFunctionConfigSnapshot = {
  company: { name: string; author: string; owner: string };
  panorama: { title: string; subtitle: string; width: number; contrastThreshold: number };
  yearColors: PfdFunctionYearColor[];
  functionListColumns: PfdFunctionConfigColumn[];
};
