import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { ExcelService } from '../excel/excel.service';

@Injectable()
export class DataService {
  constructor(
    private readonly excelService: ExcelService,
  ) {}

  private getDataDir(): string {
    if (process.env.NODE_ENV === 'production') {
      return path.join(__dirname, '../../data');
    }
    // 开发模式：检查当前工作目录
    const cwd = process.cwd();
    // 如果当前目录已经是 backend 目录，直接使用 data
    if (path.basename(cwd) === 'backend') {
      return path.join(cwd, 'data');
    }
    // 否则从项目根目录计算
    return path.join(cwd, 'backend/data');
  }

  private get jsonPath(): string {
    return path.join(this.getDataDir(), 'functions.json');
  }

  /**
   * 读取JSON数据
   */
  async getJsonData(): Promise<any[]> {
    if (!fs.existsSync(this.jsonPath)) {
      return [];
    }
    const data = fs.readFileSync(this.jsonPath, 'utf-8');
    return JSON.parse(data);
  }

  /**
   * 获取列表数据（支持分页、排序、筛选）
   */
  async getListData(params: any): Promise<any> {
    let data = await this.getJsonData();
    
    // 筛选
    if (params.clientGroup) {
      data = data.filter(item => item.clientGroup === params.clientGroup);
    }
    if (params.competitor) {
      data = data.filter(item => item.competitor === params.competitor);
    }
    if (params.targetYear) {
      data = data.filter(item => item.targetYear === parseInt(params.targetYear));
    }
    if (params.tag) {
      data = data.filter(item => item.tag === params.tag);
    }
    if (params.developGroup) {
      data = data.filter(item => item.developGroup === params.developGroup);
    }
    if (params.keyword) {
      const keyword = params.keyword.toLowerCase();
      data = data.filter(item => 
        item.function?.toLowerCase().includes(keyword)
      );
    }
    
    // 排序
    if (params.sortBy) {
      data.sort((a, b) => {
        const aVal = a[params.sortBy];
        const bVal = b[params.sortBy];
        if (params.sortOrder === 'desc') {
          return bVal > aVal ? 1 : -1;
        }
        return aVal > bVal ? 1 : -1;
      });
    }
    
    // 分页
    const page = parseInt(params.page) || 1;
    const pageSize = parseInt(params.pageSize) || 20;
    const total = data.length;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const list = data.slice(start, end);
    
    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 获取分组表格数据
   */
  async getTableData(): Promise<any> {
    const data = await this.getJsonData();
    
    const rows = [...new Set(data.map(item => item.clientGroup).filter(Boolean))];
    const columns = [...new Set(data.map(item => item.competitor).filter(Boolean))];
    
    const matrix: Record<string, string[]> = {};
    
    rows.forEach(row => {
      columns.forEach(col => {
        const key = `${row}-${col}`;
        const functions = data
          .filter(item => item.clientGroup === row && item.competitor === col)
          .map(item => item.function)
          .filter(Boolean);
        matrix[key] = functions;
      });
    });
    
    return {
      rows,
      columns,
      matrix,
    };
  }

  /**
   * 保存数据
   */
  async saveData(data: any[], format: string): Promise<any> {
    const dataDir = this.getDataDir();
    
    // 确保目录存在
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    const now = new Date();
    const dateStr = now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');
    
    const result: any = {
      count: data.length,
    };
    
    try {
      // 只保存 JSON，使用压缩格式（不格式化）
      if (format === 'json' || format === 'both' || format === 'excel') {
        const jsonPath = path.join(dataDir, `functions_${dateStr}.json`);
        // 使用压缩格式，不格式化（null 表示不格式化）
        fs.writeFileSync(jsonPath, JSON.stringify(data), 'utf-8');
        result.jsonFile = `functions_${dateStr}.json`;
      }
    } catch (error: any) {
      throw new Error(`保存文件失败: ${error.message}`);
    }
    
    return result;
  }

  /**
   * 获取已保存的数据文件列表
   */
  async getSavedFiles(): Promise<Array<{ name: string; type: 'json' | 'xlsx'; date: string; size: number }>> {
    const dataDir = this.getDataDir();
    console.log('获取保存文件列表，数据目录:', dataDir);
    console.log('目录是否存在:', fs.existsSync(dataDir));
    
    if (!fs.existsSync(dataDir)) {
      console.warn('数据目录不存在:', dataDir);
      return [];
    }
    
    const files = fs.readdirSync(dataDir);
    console.log('目录中的文件:', files);
    const savedFiles: Array<{ name: string; type: 'json' | 'xlsx'; date: string; size: number }> = [];
    
    files.forEach(file => {
      if (file.startsWith('functions_') && (file.endsWith('.json') || file.endsWith('.xlsx'))) {
        const filePath = path.join(dataDir, file);
        const stats = fs.statSync(filePath);
        const type = file.endsWith('.json') ? 'json' : 'xlsx';
        // 从文件名提取日期：functions_20251113110323.json -> 20251113110323
        const dateMatch = file.match(/functions_(\d+)\./);
        const date = dateMatch ? dateMatch[1] : '';
        
        savedFiles.push({
          name: file,
          type,
          date,
          size: stats.size,
        });
      }
    });
    
    // 按日期倒序排列（最新的在前）
    return savedFiles.sort((a, b) => b.date.localeCompare(a.date));
  }

  /**
   * 读取指定的数据文件
   */
  async loadSavedFile(filename: string): Promise<any[]> {
    const dataDir = this.getDataDir();
    const filePath = path.join(dataDir, filename);
    
    console.log('加载文件，数据目录:', dataDir);
    console.log('文件路径:', filePath);
    console.log('文件是否存在:', fs.existsSync(filePath));
    
    if (!fs.existsSync(filePath)) {
      console.error('文件不存在:', filePath);
      throw new Error(`文件不存在: ${filename}，路径: ${filePath}`);
    }
    
    if (filename.endsWith('.json')) {
      const data = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(data);
    } else if (filename.endsWith('.xlsx')) {
      // TODO: 实现 Excel 读取
      throw new Error('Excel 文件读取功能待实现');
    }
    
    throw new Error('不支持的文件格式');
  }
}

