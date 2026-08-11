// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdBusinessDictionaryGroup =
  | 'tag'
  | 'competitor'
  | 'clientGroup'
  | 'developGroup'
  | 'phase';

export type PfdDictionaryCatalogItem = {
  value: string;
  label: string;
  tags?: string[];
};

/**
 * 业务记录继续保存稳定 value；仅在 View 层把当前 Host 字典的 label 用于显示。
 * 未知的历史 value 不丢失，按原值回显，等待管理员决定是否补入全局字典。
 */
export function pfdFormatBusinessDictionaryValue(
  items: readonly Pick<PfdDictionaryCatalogItem, 'value' | 'label'>[],
  value: string | number | null | undefined,
): string {
  const stableValue = String(value ?? '').trim();
  if (!stableValue) return '-';
  return items.find(item => item.value === stableValue)?.label || stableValue;
}

export type PfdDictionaryDefinition = {
  typeKey: string;
  title: string;
  column: string;
  items: readonly PfdDictionaryCatalogItem[];
};

/**
 * 此 catalog 与 manifest 的 dictionaryContributions 保持同一稳定 value 集。
 * value 保留 Legacy 已存业务值，避免字典接入时强制迁移 phoenix_function。
 */
export const PFD_BUSINESS_DICTIONARY_CATALOG: Record<
  PfdBusinessDictionaryGroup,
  PfdDictionaryDefinition
> = {
  tag: {
    typeKey: 'phoenix-function-develop.tag',
    title: '标签',
    column: '标签名',
    items: [
      { value: '核心', label: '核心', tags: ['pfd-icon-fire'] },
      { value: '特色功能', label: '特色功能', tags: ['pfd-icon-gift'] },
      { value: '自动化提效', label: '自动化提效', tags: ['pfd-icon-clock'] },
      { value: '废弃', label: '废弃', tags: ['pfd-icon-close'] },
    ],
  },
  competitor: {
    typeKey: 'phoenix-function-develop.competitor',
    title: '对标软件',
    column: '软件名称',
    items: ['CATIA', 'FreeCAD', 'NX', 'ZWCAD'].map(value => ({ value, label: value })),
  },
  clientGroup: {
    typeKey: 'phoenix-function-develop.client-group',
    title: '自定义分组',
    column: '分组名称',
    items: ['仿真分析', '参数化建模', '工程图', '数据管理', '装配设计', '辅助工具']
      .map(value => ({ value, label: value })),
  },
  developGroup: {
    typeKey: 'phoenix-function-develop.develop-group',
    title: '开发分组',
    column: '分组名称',
    items: ['CAA', 'CAE', 'QT', 'WEB'].map(value => ({ value, label: value })),
  },
  phase: {
    typeKey: 'phoenix-function-develop.phase',
    title: '阶段',
    column: '阶段名称',
    items: ['1期', '2期', '3期', '4期', '5期', '6期', '7期', '8期']
      .map(value => ({ value, label: value })),
  },
};

export const PFD_BUSINESS_DICTIONARY_TYPE_KEYS = Object.values(PFD_BUSINESS_DICTIONARY_CATALOG)
  .map(definition => definition.typeKey);

/** 标签图标是 pfd.tag 的 tags 元数据，不在页面维护第二张图标配置表。 */
export function pfdTagIconFromDictionaryTags(tags: readonly string[] | undefined): string {
  if (tags?.includes('pfd-icon-fire')) return '🔥';
  if (tags?.includes('pfd-icon-gift')) return '🎁';
  if (tags?.includes('pfd-icon-clock')) return '⏱️';
  if (tags?.includes('pfd-icon-close')) return '❌';
  return '—';
}
