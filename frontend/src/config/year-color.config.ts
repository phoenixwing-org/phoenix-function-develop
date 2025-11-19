import { useConfigStore } from '../stores/configStore';
import { DEFAULT_YEAR_COLORS } from './defaultConfig';

/**
 * 全景图配置
 * 注意：配置现在由数据库管理，这里只保留接口定义
 */
export interface PanoramaConfig {
  width: number; // 全景图宽度（像素）
  contrastThreshold?: number; // 黑白文字对比度阈值（0-1），默认0.4
}

/**
 * 获取全景图配置（从数据库）
 * 如果数据库没有配置，返回默认值作为 fallback
 */
export function getPanoramaConfig(): PanoramaConfig {
  const configStore = useConfigStore();
  const panorama = configStore.config.panorama;
  
  if (panorama && panorama.width) {
    return {
      width: panorama.width,
      contrastThreshold: panorama.contrastThreshold ?? 0.4,
    };
  }
  
  // Fallback 默认值（当数据库没有配置时）
  return {
    width: 1400,
    contrastThreshold: 0.4,
  };
}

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

/**
 * 根据年份获取颜色
 */
export function getYearColor(year: number): string {
  const config = findYearConfig(year);
  if (config?.color) {
    return config.color;
  }
  
  // 如果没有配置，使用默认颜色
  const defaultConfig = (DEFAULT_YEAR_COLORS as YearColorConfig[]).find(c => {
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

