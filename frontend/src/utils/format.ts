/**
 * 通用格式化工具函数
 */

/**
 * 格式化日期时间
 * @param dateStr 日期字符串或 Date 对象
 * @param format 格式类型：'date' | 'datetime' | 'time'
 * @returns 格式化后的字符串
 */
export function formatDate(
  dateStr: string | Date | null | undefined,
  format: 'date' | 'datetime' | 'time' = 'datetime'
): string {
  if (!dateStr) return '-';
  
  try {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    if (isNaN(date.getTime())) return '-';

    if (format === 'date') {
      return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    }

    if (format === 'time') {
      return date.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    }

    // datetime (default)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

/**
 * 格式化日期时间（完整格式，包含秒）
 */
export function formatDateTime(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return '-';
  
  try {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    if (isNaN(date.getTime())) return '-';

    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '-';
  }
}

/**
 * 格式化外包费用（元转万元）
 * @param cost 费用（元）
 * @param showUnit 是否显示单位
 * @returns 格式化后的字符串
 */
export function formatOutsourceCost(
  cost: number | null | undefined,
  showUnit: boolean = true
): string {
  if (cost === null || cost === undefined || cost === 0) {
    return showUnit ? '-' : '0.0';
  }
  const wan = cost / 10000;
  return showUnit ? `${wan.toFixed(1)}万元` : wan.toFixed(1);
}

/**
 * 格式化人月数
 * @param personMonths 人月数
 * @returns 格式化后的字符串
 */
export function formatPersonMonths(
  personMonths: number | string | null | undefined
): string {
  if (personMonths == null || personMonths === '') return '';
  
  // 转换为数字
  const num = typeof personMonths === 'string' ? parseFloat(personMonths) : personMonths;
  if (isNaN(num)) return '';
  
  // 如果是整数，不显示小数；如果有小数，保留1位小数
  if (Number.isInteger(num)) {
    return num.toString();
  }
  return num.toFixed(1);
}

/**
 * 格式化百分比
 * @param percentage 百分比数值
 * @returns 格式化后的字符串
 */
export function formatPercentage(percentage: number): string {
  if (Number.isInteger(percentage)) {
    return percentage.toString();
  }
  return percentage.toFixed(1);
}

