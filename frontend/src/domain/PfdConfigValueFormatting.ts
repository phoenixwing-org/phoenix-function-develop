// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

/**
 * Formats a configuration value for the change summary while preserving the
 * existing shallow display and coercion rules.
 */
export function pfdFormatConfigValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '空';
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '空数组';
    }
    if (typeof value[0] === 'object') {
      return `${value.length} 项`;
    }
    if (value.length <= 3) {
      return value.join(', ');
    }
    return `${value.slice(0, 3).join(', ')}... (共 ${value.length} 项)`;
  }

  if (typeof value === 'object') {
    const pfdEntries = Object.entries(value).filter(
      ([, pfdValue]) => pfdValue !== null && pfdValue !== undefined && pfdValue !== '',
    );
    if (pfdEntries.length === 0) {
      return '空对象';
    }
    return pfdEntries
      .map(([pfdKey, pfdValue]) => `${pfdKey}: ${pfdValue}`)
      .join(', ');
  }

  return String(value);
}
