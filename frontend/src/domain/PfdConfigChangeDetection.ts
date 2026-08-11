// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { pfdFormatConfigValue } from './PfdConfigValueFormatting.ts';

export interface PfdConfigChange {
  key: string;
  label: string;
  oldValue: string;
  newValue: string;
}

export interface PfdConfigChangeDetectionInput {
  company: {
    name?: unknown;
    author?: unknown;
    owner?: unknown;
  };
  panorama: {
    title?: unknown;
    subtitle?: unknown;
  };
  clientGroups: readonly unknown[];
  competitors: readonly unknown[];
  tags: readonly unknown[];
  developGroups: readonly unknown[];
  phases: readonly unknown[];
  tagIcons: readonly unknown[];
  yearColors: readonly unknown[];
  functionListColumns?: readonly unknown[] | null;
}

/**
 * Rebuilds the fixed import shape while preserving the existing `||` fallback
 * semantics and any truthy values/references supplied by the JSON payload.
 */
export function pfdPrepareImportedConfig(
  pfdJsonData: unknown,
): PfdConfigChangeDetectionInput {
  const pfdSource = pfdJsonData as Record<string, unknown>;

  return {
    company: pfdSource.company || { name: '', author: '', owner: '' },
    panorama: pfdSource.panorama || {
      title: '',
      subtitle: '',
      width: 1400,
      contrastThreshold: 0.4,
    },
    clientGroups: pfdSource.clientGroups || [],
    competitors: pfdSource.competitors || [],
    tags: pfdSource.tags || [],
    developGroups: pfdSource.developGroups || [],
    phases: pfdSource.phases || [],
    tagIcons: pfdSource.tagIcons || [],
    yearColors: pfdSource.yearColors || [],
    functionListColumns: pfdSource.functionListColumns || undefined,
  } as unknown as PfdConfigChangeDetectionInput;
}

/**
 * Detects the same shallow, non-default configuration values used when no
 * database baseline is available.
 */
export function pfdHasNonDefaultConfig(
  pfdConfig: PfdConfigChangeDetectionInput,
): boolean | undefined {
  const pfdFunctionListColumns = pfdConfig.functionListColumns ?? undefined;

  return (
    pfdConfig.company.name !== '' ||
    pfdConfig.company.author !== '' ||
    pfdConfig.company.owner !== '' ||
    pfdConfig.panorama.title !== '' ||
    pfdConfig.panorama.subtitle !== '' ||
    pfdConfig.clientGroups.length > 0 ||
    pfdConfig.competitors.length > 0 ||
    pfdConfig.tags.length > 0 ||
    pfdConfig.developGroups.length > 0 ||
    pfdConfig.phases.length > 0 ||
    pfdConfig.tagIcons.length > 0 ||
    pfdConfig.yearColors.length > 0 ||
    (pfdFunctionListColumns && pfdFunctionListColumns.length > 0)
  );
}

/** Preserves the import flow's distinct no-baseline and baseline comparisons. */
export function pfdHasImportedConfigModifications(
  pfdImportedConfig: PfdConfigChangeDetectionInput,
  pfdCurrentConfig: unknown,
  pfdBaselineConfig: unknown,
): boolean | undefined {
  if (!pfdBaselineConfig) {
    return pfdHasNonDefaultConfig(pfdImportedConfig);
  }

  return JSON.stringify(pfdCurrentConfig) !== JSON.stringify(pfdBaselineConfig);
}

const pfdConfigLabels: Record<string, string> = {
  company: '公司信息',
  panorama: '全景图配置',
  clientGroups: '自定义分组',
  competitors: '对标软件',
  tags: '标签',
  developGroups: '开发分组',
  phases: '阶段',
  tagIcons: '标签图标',
  yearColors: '年份颜色',
  functionListColumns: '列显示配置',
};

/** Builds the existing fixed-order configuration change summary. */
export function pfdBuildConfigChanges(
  pfdCurrentConfig: PfdConfigChangeDetectionInput,
  pfdBaselineConfig: unknown,
): PfdConfigChange[] {
  if (!pfdBaselineConfig) {
    if (pfdHasNonDefaultConfig(pfdCurrentConfig)) {
      return [{
        key: 'hint',
        label: '提示',
        oldValue: '数据库状态未知',
        newValue: '请先点击"拉取配置"获取数据库状态',
      }];
    }
    return [];
  }

  const pfdChanges: PfdConfigChange[] = [];
  const pfdBaselineRecord = pfdBaselineConfig as Record<string, unknown>;
  const pfdCurrentRecord = pfdCurrentConfig as unknown as Record<string, unknown>;

  for (const pfdKey of Object.keys(pfdConfigLabels)) {
    const pfdOldValue = pfdBaselineRecord[pfdKey];
    const pfdNewValue = pfdCurrentRecord[pfdKey];
    const pfdLabel = pfdConfigLabels[pfdKey];

    if (JSON.stringify(pfdOldValue) !== JSON.stringify(pfdNewValue) && pfdLabel) {
      pfdChanges.push({
        key: pfdKey,
        label: pfdLabel,
        oldValue: pfdFormatConfigValue(pfdOldValue),
        newValue: pfdFormatConfigValue(pfdNewValue),
      });
    }
  }

  return pfdChanges;
}
