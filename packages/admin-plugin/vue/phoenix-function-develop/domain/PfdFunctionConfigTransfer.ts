// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import type {
  PfdFunctionConfigColumn,
  PfdFunctionConfigSnapshot,
  PfdFunctionYearColor,
} from '../midway-types/PfdFunctionConfigTypes';

/** 本地文件格式只覆盖 Function 自有配置，不能作为全站或字典备份。 */
export const PFD_FUNCTION_CONFIG_BACKUP_FORMAT = 'phoenix-function-develop/config-backup';
export const PFD_FUNCTION_CONFIG_BACKUP_SCHEMA_VERSION = 1;

const PFD_CONFIG_KEYS = ['company', 'panorama', 'yearColors', 'functionListColumns'] as const;

type PfdRecord = Record<string, unknown>;

export type PfdFunctionConfigTransferPreview = {
  snapshot: PfdFunctionConfigSnapshot;
  source: 'versioned-package' | 'legacy-config';
  excludedKeys: string[];
};

function pfdRecord(value: unknown): PfdRecord | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as PfdRecord : undefined;
}

function pfdText(value: unknown, label: string, allowEmpty = false): string {
  if (typeof value !== 'string' || (!allowEmpty && !value.trim())) throw new Error(`${label}必须是${allowEmpty ? '字符串' : '非空字符串'}`);
  return value.trim();
}

function pfdNumber(value: unknown, label: string, minimum: number, maximum: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum || value > maximum) {
    throw new Error(`${label}必须在 ${minimum}–${maximum} 之间`);
  }
  return value;
}

function pfdYearColor(value: unknown, index: number): PfdFunctionYearColor {
  const item = pfdRecord(value);
  if (!item) throw new Error(`年份颜色第 ${index + 1} 项必须是对象`);
  const year = item.year === 'before' || item.year === 'after'
    ? item.year
    : (typeof item.year === 'number' && Number.isInteger(item.year) ? item.year : undefined);
  if (year === undefined) throw new Error(`年份颜色第 ${index + 1} 项的年份无效`);
  return {
    year,
    label: pfdText(item.label, `年份颜色第 ${index + 1} 项的标签`),
    color: pfdText(item.color, `年份颜色第 ${index + 1} 项的颜色`),
  };
}

function pfdColumn(value: unknown, index: number): PfdFunctionConfigColumn {
  const item = pfdRecord(value);
  if (!item) throw new Error(`列配置第 ${index + 1} 项必须是对象`);
  const fixed = item.fixed === 'left' || item.fixed === 'right' ? item.fixed : undefined;
  if (item.fixed !== undefined && item.fixed !== '' && !fixed) throw new Error(`列配置第 ${index + 1} 项的固定位置无效`);
  if (typeof item.visible !== 'boolean') throw new Error(`列配置第 ${index + 1} 项的显示状态必须是布尔值`);
  return {
    prop: pfdText(item.prop, `列配置第 ${index + 1} 项的字段名`),
    label: pfdText(item.label, `列配置第 ${index + 1} 项的列名`),
    width: pfdNumber(item.width, `列配置第 ${index + 1} 项的宽度`, 50, 500),
    visible: item.visible,
    ...(fixed ? { fixed } : {}),
  };
}

function pfdReadSnapshot(value: unknown): PfdFunctionConfigSnapshot {
  const input = pfdRecord(value);
  if (!input) throw new Error('配置文件必须是对象');
  const company = pfdRecord(input.company);
  const panorama = pfdRecord(input.panorama);
  if (!company || !panorama || !Array.isArray(input.yearColors) || !Array.isArray(input.functionListColumns)) {
    throw new Error('配置文件必须包含公司、全景图、年份颜色和列显示四项');
  }
  const snapshot = {
    company: {
      name: pfdText(company.name, '公司名称'),
      author: pfdText(company.author, '编写人', true),
      owner: pfdText(company.owner, '责任人', true),
    },
    panorama: {
      title: pfdText(panorama.title, '全景图标题'),
      subtitle: pfdText(panorama.subtitle, '全景图副标题'),
      width: pfdNumber(panorama.width, '全景图宽度', 800, 5000),
      contrastThreshold: pfdNumber(panorama.contrastThreshold, '对比度阈值', 0, 1),
    },
    yearColors: input.yearColors.map(pfdYearColor),
    functionListColumns: input.functionListColumns.map(pfdColumn),
  } satisfies PfdFunctionConfigSnapshot;
  if (!snapshot.yearColors.length || !snapshot.functionListColumns.length) throw new Error('年份颜色和列显示至少各保留一项');
  if (!snapshot.functionListColumns.some(column => column.prop === 'function')) throw new Error('列显示必须保留功能名称列');
  return snapshot;
}

/** 构造可审计的本地配置文件；字典、用户、权限和计划永不写入该文件。 */
export function pfdBuildFunctionConfigBackup(snapshot: PfdFunctionConfigSnapshot, createdAt: string): string {
  return `${JSON.stringify({
    format: PFD_FUNCTION_CONFIG_BACKUP_FORMAT,
    schemaVersion: PFD_FUNCTION_CONFIG_BACKUP_SCHEMA_VERSION,
    createdAt,
    scope: 'function-config',
    config: snapshot,
  }, null, 2)}\n`;
}

/**
 * 接受当前版本配置包和 Legacy 裸配置。Legacy 中的字典等额外键只报告、不写入草稿，
 * 真正保存仍由服务端四键白名单复核。
 */
export function pfdPreviewFunctionConfigTransfer(payload: unknown): PfdFunctionConfigTransferPreview {
  const record = pfdRecord(payload);
  if (!record) throw new Error('配置文件必须是对象');
  if ('format' in record || 'schemaVersion' in record) {
    if (record.format !== PFD_FUNCTION_CONFIG_BACKUP_FORMAT || record.schemaVersion !== PFD_FUNCTION_CONFIG_BACKUP_SCHEMA_VERSION) {
      throw new Error('不支持的 Function 配置备份版本');
    }
    const config = pfdRecord(record.config);
    if (!config) throw new Error('配置备份缺少 config 对象');
    return {
      snapshot: pfdReadSnapshot(config),
      source: 'versioned-package',
      excludedKeys: Object.keys(config).filter(key => !PFD_CONFIG_KEYS.includes(key as typeof PFD_CONFIG_KEYS[number])),
    };
  }
  return {
    snapshot: pfdReadSnapshot(record),
    source: 'legacy-config',
    excludedKeys: Object.keys(record).filter(key => !PFD_CONFIG_KEYS.includes(key as typeof PFD_CONFIG_KEYS[number])),
  };
}
