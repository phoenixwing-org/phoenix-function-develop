// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { computed, type ComputedRef } from 'vue';
import { useDict } from '/$/dict';
import {
  PFD_BUSINESS_DICTIONARY_CATALOG,
  PFD_BUSINESS_DICTIONARY_TYPE_KEYS,
  type PfdBusinessDictionaryGroup,
  type PfdDictionaryCatalogItem,
} from '../domain/PfdBusinessDictionaryCatalog';

export type { PfdBusinessDictionaryGroup } from '../domain/PfdBusinessDictionaryCatalog';

export type PfdBusinessDictionaryItem = PfdDictionaryCatalogItem & {
  source: 'host' | 'legacy-fallback' | 'observed-history';
};

type PfdHostDictionaryItem = {
  id?: string | number;
  value?: string | number | null;
  name?: string | null;
  label?: string | null;
  orderNum?: number | null;
  enabled?: boolean | number | null;
  tags?: unknown;
};


function pfdNormalizeTags(tags: unknown): string[] {
  return Array.isArray(tags)
    ? tags.filter((tag): tag is string => typeof tag === 'string' && tag.length > 0)
    : [];
}

function pfdToHostItem(item: PfdHostDictionaryItem): PfdBusinessDictionaryItem | null {
  if (item.enabled === false || item.enabled === 0) return null;
  const value = String(item.value ?? item.id ?? '').trim();
  if (!value) return null;
  const label = String(item.label ?? item.name ?? value).trim() || value;
  return { value, label, tags: pfdNormalizeTags(item.tags), source: 'host' };
}

function pfdObservedHistory(values: readonly string[], existing: ReadonlySet<string>): PfdBusinessDictionaryItem[] {
  return [...new Set(values.map(value => value.trim()).filter(Boolean))]
    .filter(value => !existing.has(value))
    .sort((left, right) => left.localeCompare(right, 'zh-CN'))
    .map(value => ({ value, label: value, source: 'observed-history' }));
}

/** 只复用 Cool 全局字典 store；不创建 Function Pinia/localStorage 真源。 */
export function usePfdBusinessDictionary() {
  const { dict } = useDict();

  function items(
    group: PfdBusinessDictionaryGroup,
    readObservedValues: () => readonly string[],
  ): ComputedRef<PfdBusinessDictionaryItem[]> {
    const definition = PFD_BUSINESS_DICTIONARY_CATALOG[group];
    const hostItems = dict.get(definition.typeKey);
    return computed(() => {
      const fromHost = (hostItems.value as PfdHostDictionaryItem[])
        .map(pfdToHostItem)
        .filter((item): item is PfdBusinessDictionaryItem => item !== null);
      const baseline = fromHost.length
        ? fromHost
        : definition.items.map(item => ({ ...item, source: 'legacy-fallback' as const }));
      return [...baseline, ...pfdObservedHistory(readObservedValues(), new Set(baseline.map(item => item.value)))];
    });
  }

  function source(group: PfdBusinessDictionaryGroup, dictionaryItems: ComputedRef<PfdBusinessDictionaryItem[]>): ComputedRef<string> {
    const definition = PFD_BUSINESS_DICTIONARY_CATALOG[group];
    return computed(() => {
      const items = dictionaryItems.value;
      if (items.some(item => item.source === 'host')) return `Host 业务字典：${definition.typeKey}`;
      if (items.some(item => item.source === 'observed-history')) return 'Legacy fallback + 当前功能资料历史值（只读）';
      return 'Legacy fallback（只读；等待 Host 字典物化）';
    });
  }

  async function refresh(): Promise<void> {
    await dict.refresh(PFD_BUSINESS_DICTIONARY_TYPE_KEYS);
  }

  return { items, source, refresh };
}
