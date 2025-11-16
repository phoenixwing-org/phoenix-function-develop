import { useConfigStore } from '../stores/configStore';

/**
 * 全景图配置
 */
export interface PanoramaConfig {
  width: number; // 全景图宽度（像素）
}

export const panoramaConfig: PanoramaConfig = {
  width: 1400, // 推荐值，可根据实际数据量调整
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

/**
 * 根据年份获取颜色
 */
export function getYearColor(year: number): string {
  return findYearConfig(year)?.color || '';
}

/**
 * 根据年份获取标签
 */
export function getYearLabel(year: number): string {
  return findYearConfig(year)?.label || '';
}

