import api from './request';

export interface FunctionItem {
  id?: number;
  function: string;
  competitor: string; // 单个竞争方
  targetYear: number;
  phase?: string; // 阶段
  personMonths?: number | null; // 人月数（内部开发）
  outsourceCost?: number | null; // 外包费用（RMB，外部采购）
  clientGroup: string; // 自定义分组
  tag: string;
  developGroup: string;
  fatherFunctionId?: number; // 父功能ID
  fatherFunction?: string; // 父功能名称
  competitorMore?: string; // 多个竞争方（用逗号分隔的字符串）
  attributes?: Record<string, any>; // 扩展属性（JSON对象）
  remark?: string; // 备注（纯文本）
  requirementDetail?: string; // 需求详情（Markdown格式）
  deletedAt?: string | null; // 删除时间（软删除标记）
  adoptedEvaluationId?: number; // 采纳的评估记录ID（0表示未采纳）
}

export interface ListParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  clientGroup?: string;
  competitor?: string;
  targetYear?: number;
  tag?: string;
  developGroup?: string;
  keyword?: string;
}

export const dataApi = {
  // 获取完整JSON数据
  getJsonData: () => api.get<{ code: number; message: string; data: FunctionItem[] }>('/api/data/json'),
  
  // 获取列表数据
  getListData: (params: ListParams) => 
    api.get<{ code: number; message: string; data: { list: FunctionItem[]; total: number; page: number; pageSize: number } }>('/api/data/list', { params }),
  
  // 获取分组表格数据
  getTableData: () => 
    api.get<{ code: number; message: string; data: { rows: string[]; columns: string[]; matrix: Record<string, string[]> } }>('/api/data/table'),
  
  // 保存数据
  saveData: (data: FunctionItem[], format: 'json' | 'excel' | 'both' = 'both') =>
    api.post<{ code: number; message: string; data: { jsonFile?: string; excelFile?: string; count: number } }>('/api/data/save', { format, data }),
  
  // 导入Excel
  importExcel: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<{ code: number; message: string; data: { total: number; inserted: number; updated: number; errors?: string[] } | FunctionItem[] }>('/api/excel/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  
  // 导出Excel
  exportExcel: (data: FunctionItem[], columnConfigs?: any[]) => {
    return api.post('/api/excel/export', { data, columnConfigs }, {
      responseType: 'blob',
    });
  },
  
  // 获取配置选项（从数据库）
  getConfig: () => 
    api.get<{ code: number; message: string; data: { company?: { name?: string; author?: string; owner?: string; [key: string]: any }; panorama?: { title?: string; subtitle?: string; width?: number; contrastThreshold?: number }; clientGroups: string[]; competitors: string[]; tags: string[]; developGroups: string[]; phases: string[]; tagIcons: Array<{ tag: string; icon: string }>; yearColors: Array<{ year: number | 'before' | 'after'; label: string; color: string }>; functionListColumns?: any[] } }>('/api/config'),
  
  // 保存配置（到数据库）
  saveConfig: (config: any) =>
    api.post<{ code: number; message: string; data: null }>('/api/config', { data: config }),
  
  // 获取默认配置（从 config.default.json）
  getDefaultConfig: () =>
    api.get<{ code: number; message: string; data: any }>('/api/config/default'),
  
  // 重置配置为默认值（从 config.default.json，可选：只重置某个配置项）
  resetConfig: (configKey?: string) =>
    api.post<{ code: number; message: string; data: null }>('/api/config/reset', { configKey }),
  
  // 加载指定的数据文件（已废弃，改用 importFromJson）
  loadSavedFile: (filename: string) =>
    api.get<{ code: number; message: string; data: FunctionItem[] }>('/api/data/load', { params: { filename } }),
  
  // 从 JSON 文件导入到数据库（更新/插入模式）
  importFromJson: (filename: string) =>
    api.post<{ code: number; message: string; data: { total: number; inserted: number; updated: number } }>('/api/data/import', { filename }),
  
  // 从数据数组导入到数据库（统一导入接口）
  importFromData: (data: any[]) =>
    api.post<{ code: number; message: string; data: { total: number; inserted: number; updated: number; errors?: string[] } }>('/api/data/import', { data }),
  
  // 删除功能（标记删除）
  deleteFunction: (id: number, author?: string) =>
    api.post<{ code: number; message: string; data: null }>('/api/data/delete', { id, author }),
  
  // 批量删除功能（标记删除）
  batchDeleteFunctions: (ids: number[], author?: string) =>
    api.post<{ code: number; message: string; data: null }>('/api/data/batch-delete', { ids, author }),
  
  // 创建功能数据
  createFunction: (data: Partial<FunctionItem>, author?: string) =>
    api.post<{ code: number; message: string; data: FunctionItem }>('/api/data/create', { data, author }),
  
  // 更新功能数据
  updateFunction: (id: number, data: Partial<FunctionItem>, author?: string) =>
    api.post<{ code: number; message: string; data: FunctionItem }>('/api/data/update', { id, data, author }),
  
  // 获取数据库状态
  getDbStatus: () =>
    api.get<{ code: number; message: string; data: { connected: boolean; database: string; host: string; totalRecords: number; tableExists: boolean } }>('/api/data/db-status'),
  
  // 初始化数据库
  initializeDatabase: () =>
    api.post<{ code: number; message: string; data: { executed?: number; errors?: string[]; tableCreated?: boolean } }>('/api/data/db-init'),
};

