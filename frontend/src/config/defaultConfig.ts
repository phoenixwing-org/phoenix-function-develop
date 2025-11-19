import type { YearColor } from '../stores/configStore';

/**
 * 默认配置常量（仅作为 fallback）
 * 注意：配置现在由数据库管理，这些默认值仅在数据库没有配置时使用
 */

/**
 * 默认年份颜色配置（fallback）
 * 当数据库没有配置时，year-color.config.ts 会使用此配置
 */
export const DEFAULT_YEAR_COLORS: YearColor[] = [
  { year: 'before', label: '2024年及以前', color: '#909399' },
  { year: 2025, label: '2025年', color: '#409EFF' },
  { year: 2026, label: '2026年', color: '#67C23A' },
  { year: 2027, label: '2027年', color: '#E6A23C' },
  { year: 2028, label: '2028年', color: '#F56C6C' },
  { year: 2029, label: '2029年', color: '#9C27B0' },
  { year: 'after', label: '2030年及以后', color: '#303133' },
];

/**
 * 年份选项（用于年份选择器）
 * 这是 UI 逻辑，不是配置，生成从 2024 到 2034 的年份数组
 */
export const YEAR_OPTIONS = Array.from({ length: 11 }, (_, i) => 2024 + i);

