/**
 * 颜色工具函数
 * 用于根据背景色自动选择合适的文字颜色
 */

import { useConfigStore } from '../stores/configStore';
import { getPanoramaConfig } from '../config/year-color.config';

/**
 * 将 hex 颜色转换为 RGB 值
 * @param hex 十六进制颜色值，如 '#RRGGBB' 或 'RRGGBB'
 * @returns RGB 值数组 [R, G, B]，每个值范围 0-255
 */
function hexToRgb(hex: string): [number, number, number] | null {
  // 移除 # 号
  const cleanHex = hex.replace('#', '');
  
  // 验证格式
  if (!/^[0-9A-Fa-f]{6}$/.test(cleanHex)) {
    return null;
  }
  
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  
  return [r, g, b];
}

/**
 * 计算颜色的相对亮度（W3C 标准）
 * @param hex 十六进制颜色值
 * @returns 亮度值，范围 0-1，值越大越亮
 */
export function getLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  
  if (!rgb) {
    // 无效颜色，返回默认值 0（视为深色）
    return 0;
  }
  
  const [r, g, b] = rgb;
  
  // 将 RGB 值归一化到 0-1 范围
  const normalize = (value: number) => {
    value = value / 255;
    return value <= 0.03928 
      ? value / 12.92 
      : Math.pow((value + 0.055) / 1.055, 2.4);
  };
  
  const rNorm = normalize(r);
  const gNorm = normalize(g);
  const bNorm = normalize(b);
  
  // W3C 相对亮度公式
  const luminance = 0.2126 * rNorm + 0.7152 * gNorm + 0.0722 * bNorm;
  
  return luminance;
}

/**
 * 根据背景色返回合适的文字颜色
 * @param backgroundColor 背景颜色（hex 格式）
 * @returns '#000'（黑色）或 '#fff'（白色）
 */
export function getContrastColor(backgroundColor: string): string {
  if (!backgroundColor) {
    // 如果没有背景色，默认返回黑色（通常背景是白色或浅色）
    return '#000';
  }
  
  // 确保是 hex 格式
  let hex = backgroundColor.trim();
  if (!hex.startsWith('#')) {
    hex = '#' + hex;
  }
  
  // 计算亮度
  const luminance = getLuminance(hex);
  
  // 如果亮度计算失败（无效颜色），默认返回黑色
  if (isNaN(luminance)) {
    return '#000';
  }
  
  // 从配置中获取阈值，如果没有配置或为0则使用默认值 0.4
  const configStore = useConfigStore();
  const panorama = configStore.config.panorama;
  const configThreshold = panorama?.contrastThreshold;
  // 如果配置值为0或未定义，使用默认值 0.4
  const threshold = (configThreshold && configThreshold > 0) 
    ? configThreshold 
    : (getPanoramaConfig().contrastThreshold ?? 0.4);
  
  // 如果亮度小于阈值，使用白色文字；否则使用黑色文字
  return luminance < threshold ? '#fff' : '#000';
}

