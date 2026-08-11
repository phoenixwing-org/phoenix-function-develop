// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

export type PfdFunctionConfigColumn = {
  prop: string;
  label: string;
  width: number;
  visible: boolean;
  fixed?: 'left' | 'right';
};

export type PfdFunctionYearColor = {
  year: number | 'before' | 'after';
  label: string;
  color: string;
};

export type PfdFunctionConfigSnapshot = {
  company: { name: string; author: string; owner: string };
  panorama: { title: string; subtitle: string; width: number; contrastThreshold: number };
  yearColors: PfdFunctionYearColor[];
  functionListColumns: PfdFunctionConfigColumn[];
};

export const PFD_FUNCTION_CONFIG_READ_KEYS = [
  'company',
  'panorama',
  'yearColors',
  'functionListColumns',
] as const;

export type PfdFunctionConfigKey = (typeof PFD_FUNCTION_CONFIG_READ_KEYS)[number];

const PFD_DEFAULT_YEAR_COLORS: PfdFunctionYearColor[] = [
  { year: 'before', label: '2024年及以前', color: '#909399' },
  { year: 2025, label: '2025年', color: '#409EFF' },
  { year: 2026, label: '2026年', color: '#67C23A' },
  { year: 2027, label: '2027年', color: '#E6A23C' },
  { year: 2028, label: '2028年', color: '#F56C6C' },
  { year: 2029, label: '2029年', color: '#9C27B0' },
  { year: 'after', label: '2030年及以后', color: '#303133' },
];

const PFD_DEFAULT_COLUMNS: PfdFunctionConfigColumn[] = [
  { prop: 'function', label: '功能名称', width: 200, visible: true, fixed: 'left' },
  { prop: 'id', label: 'ID', width: 80, visible: true },
  { prop: 'competitor', label: '对标软件', width: 150, visible: true },
  { prop: 'competitorMore', label: '多个竞争方', width: 180, visible: true },
  { prop: 'targetYear', label: '目标年份', width: 100, visible: true },
  { prop: 'personMonths', label: '人月', width: 100, visible: true },
  { prop: 'outsourceCost', label: '外包费用', width: 120, visible: true },
  { prop: 'clientGroup', label: '自定义分组', width: 120, visible: true },
  { prop: 'tag', label: '标签', width: 100, visible: true },
  { prop: 'developGroup', label: '开发分组', width: 120, visible: true },
  { prop: 'phase', label: '阶段', width: 100, visible: true },
  { prop: 'fatherFunction', label: '父功能', width: 150, visible: false },
  { prop: 'fatherFunctionId', label: '父功能ID', width: 100, visible: false },
  { prop: 'updatedAt', label: '更新时间', width: 160, visible: true },
  { prop: 'adoptedEvaluationId', label: '采纳评估ID', width: 120, visible: true },
  { prop: 'attributes', label: '扩展属性', width: 120, visible: false },
];

function pfdRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function pfdText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function pfdNumber(value: unknown, fallback: number, minimum: number, maximum: number): number {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) && numberValue >= minimum && numberValue <= maximum
    ? numberValue
    : fallback;
}

function pfdYearColors(value: unknown): PfdFunctionYearColor[] {
  if (!Array.isArray(value)) return PFD_DEFAULT_YEAR_COLORS.map(item => ({ ...item }));
  const colors = value.flatMap((item): PfdFunctionYearColor[] => {
    const record = pfdRecord(item);
    const year = record.year === 'before' || record.year === 'after'
      ? record.year
      : Number.isInteger(Number(record.year)) ? Number(record.year) : undefined;
    const label = pfdText(record.label);
    const color = pfdText(record.color);
    return year !== undefined && label && color ? [{ year, label, color }] : [];
  });
  return colors.length ? colors : PFD_DEFAULT_YEAR_COLORS.map(item => ({ ...item }));
}

function pfdColumns(value: unknown): PfdFunctionConfigColumn[] {
  if (!Array.isArray(value)) return PFD_DEFAULT_COLUMNS.map(item => ({ ...item }));
  const columns = value.flatMap((item): PfdFunctionConfigColumn[] => {
    const record = pfdRecord(item);
    const prop = pfdText(record.prop);
    const label = pfdText(record.label);
    if (!prop || !label) return [];
    const fixed = record.fixed === 'left' || record.fixed === 'right' ? record.fixed : undefined;
    return [{
      prop,
      label,
      width: pfdNumber(record.width, 120, 50, 500),
      visible: record.visible !== false,
      ...(fixed ? { fixed } : {}),
    }];
  });
  return columns.length ? columns : PFD_DEFAULT_COLUMNS.map(item => ({ ...item }));
}

function pfdIsRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * 配置写入的窄白名单校验。读取可以为历史脏值降级，写入则必须明确提交四个
 * Function 自有配置键，不能让调用方顺手覆盖 Host 字典、用户或计划配置。
 */
export function pfdNormalizeFunctionConfigUpdate(value: unknown): PfdFunctionConfigSnapshot {
  if (!pfdIsRecord(value)) throw new Error('配置保存数据必须是对象');
  const keys = Object.keys(value);
  const unexpected = keys.filter(key => !PFD_FUNCTION_CONFIG_READ_KEYS.includes(key as PfdFunctionConfigKey));
  if (unexpected.length) throw new Error(`配置保存不允许包含字段：${unexpected.join('、')}`);
  const missing = PFD_FUNCTION_CONFIG_READ_KEYS.filter(key => !(key in value));
  if (missing.length) throw new Error(`配置保存缺少字段：${missing.join('、')}`);
  if (!pfdIsRecord(value.company) || !pfdIsRecord(value.panorama)
    || !Array.isArray(value.yearColors) || !Array.isArray(value.functionListColumns)) {
    throw new Error('配置保存字段类型不正确');
  }

  const snapshot = pfdBuildFunctionConfigSnapshot(new Map(
    PFD_FUNCTION_CONFIG_READ_KEYS.map(key => [key, value[key]]),
  ));
  if (!snapshot.company.name || !snapshot.panorama.title || !snapshot.panorama.subtitle) {
    throw new Error('公司名称、全景图标题和副标题不能为空');
  }
  return snapshot;
}

/**
 * 旧站配置的只读白名单投影。字典、用户、权限和 Host 设置不进入此快照。
 * 写入策略将在独立 config:update 纵切中定义，不能由本读取转换隐式推断。
 */
export function pfdBuildFunctionConfigSnapshot(values: ReadonlyMap<string, unknown>): PfdFunctionConfigSnapshot {
  const company = pfdRecord(values.get('company'));
  const panorama = pfdRecord(values.get('panorama'));
  return {
    company: {
      name: pfdText(company.name, 'Phoenix'),
      author: pfdText(company.author),
      owner: pfdText(company.owner),
    },
    panorama: {
      title: pfdText(panorama.title, '软件开发评估'),
      subtitle: pfdText(panorama.subtitle, '没有银弹 - 《人月神话》'),
      width: pfdNumber(panorama.width, 1400, 800, 5000),
      contrastThreshold: pfdNumber(panorama.contrastThreshold, 0.4, 0, 1),
    },
    yearColors: pfdYearColors(values.get('yearColors')),
    functionListColumns: pfdColumns(values.get('functionListColumns')),
  };
}
