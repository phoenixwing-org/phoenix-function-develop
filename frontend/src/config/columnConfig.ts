import type { ColumnConfig } from '../stores/configStore';

/**
 * 功能列表默认列配置
 * 这个配置用于：
 * 1. FunctionList.vue - 初始化列配置
 * 2. ConfigManagement.vue - 重置列配置和确保列配置完整性
 */
export const DEFAULT_FUNCTION_LIST_COLUMNS: ColumnConfig[] = [
  { prop: 'function', label: '功能名称', width: 200, fixed: 'left', visible: true, sortable: true },
  { prop: 'id', label: 'ID', width: 80, visible: true, sortable: true },
  { prop: 'competitor', label: '对标软件', width: 150, visible: true, sortable: true },
  { prop: 'competitorMore', label: '多个竞争方', width: 180, visible: true, sortable: true },
  { prop: 'targetYear', label: '目标年份', width: 100, visible: true, sortable: true },
  { prop: 'personMonths', label: '人月', width: 100, visible: true, sortable: true },
  { prop: 'outsourceCost', label: '外包费用', width: 120, visible: true, sortable: true },
  // 添加排期字段
  { prop: 'scheduleStartDate', label: '排期开始', width: 120, sortable: true },
  { prop: 'scheduleEndDate', label: '排期结束', width: 120, sortable: true },
  { prop: 'clientGroup', label: '自定义分组', width: 120, visible: true, sortable: true },
  { prop: 'tag', label: '标签', width: 100, visible: true, sortable: true },
  { prop: 'developGroup', label: '开发分组', width: 120, visible: true, sortable: true },
  { prop: 'phase', label: '阶段', width: 100, visible: true, sortable: true },
  { prop: 'fatherFunction', label: '父功能', width: 150, visible: false, sortable: true },
  { prop: 'fatherFunctionId', label: '父功能ID', width: 100, visible: false, sortable: true },
  { prop: 'updatedAt', label: '更新时间', width: 160, visible: true, sortable: true },
  { prop: 'adoptedEvaluationId', label: '采纳评估ID', width: 120, visible: true, sortable: true },
  { prop: 'attributes', label: '扩展属性', width: 120, visible: false, sortable: false },
];

