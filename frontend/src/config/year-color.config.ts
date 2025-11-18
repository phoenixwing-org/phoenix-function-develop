import { useConfigStore } from '../stores/configStore';

/**
 * 全景图配置
 */
export interface PanoramaConfig {
  width: number; // 全景图宽度（像素）
  contrastThreshold?: number; // 黑白文字对比度阈值（0-1），默认0.4
}

export const panoramaConfig: PanoramaConfig = {
  width: 1400, // 推荐值，可根据实际数据量调整
  contrastThreshold: 0.4, // 默认阈值，亮度小于此值使用白色文字
};

/**
 * 年份颜色配置
 * 根据targetYear返回对应的颜色
 */
export interface YearColorConfig {
  year: number | 'before' | 'after';
  label: string;
  color: string;
}

/**
 * 查找匹配的年份配置
 */
function findYearConfig(year: number): YearColorConfig | undefined {
  const configStore = useConfigStore();
  const yearColors = (configStore.config.yearColors || []) as YearColorConfig[];
  
  if (yearColors.length === 0) {
    return undefined;
  }
  
  return yearColors.find(config => {
    if (config.year === 'before' && year <= 2024) return true;
    if (config.year === 'after' && year >= 2030) return true;
    if (typeof config.year === 'number' && config.year === year) return true;
    return false;
  });
}

// 默认颜色配置（当后端没有配置时使用）
const DEFAULT_YEAR_COLORS: YearColorConfig[] = [
  { year: 'before', label: '2024年及以前', color: '#909399' },
  { year: 2025, label: '2025年', color: '#409EFF' },
  { year: 2026, label: '2026年', color: '#67C23A' },
  { year: 2027, label: '2027年', color: '#E6A23C' },
  { year: 2028, label: '2028年', color: '#F56C6C' },
  { year: 2029, label: '2029年', color: '#9C27B0' },
  { year: 'after', label: '2030年及以后', color: '#303133' },
];

/**
 * 根据年份获取颜色
 */
export function getYearColor(year: number): string {
  const config = findYearConfig(year);
  if (config?.color) {
    return config.color;
  }
  
  // 如果没有配置，使用默认颜色
  const defaultConfig = DEFAULT_YEAR_COLORS.find(c => {
    if (c.year === 'before' && year <= 2024) return true;
    if (c.year === 'after' && year >= 2030) return true;
    if (typeof c.year === 'number' && c.year === year) return true;
    return false;
  });
  
  return defaultConfig?.color || '#409EFF'; // 默认蓝色
}

/**
 * 根据年份获取标签
 */
export function getYearLabel(year: number): string {
  return findYearConfig(year)?.label || '';
}

