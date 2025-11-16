import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ExcelService {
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

  private get dataDir(): string {
    return this.getDataDir();
  }
  
  private get excelPath(): string {
    // 从环境变量读取Excel文件路径
    const envPath = process.env.EXCEL_FILE_PATH || process.env.FUNCTION_EXAMPLE_FILE;
    
    if (envPath) {
      // 如果是绝对路径，直接使用
      if (path.isAbsolute(envPath)) {
        return envPath;
      }
      // 如果是相对路径，根据运行环境解析
      if (process.env.NODE_ENV === 'production') {
        return path.join(__dirname, '../../..', envPath);
      }
      return path.join(process.cwd(), envPath);
    }
    
    // 如果没有配置环境变量，返回空字符串
    return '';
  }
  
  private get jsonPath(): string {
    return path.join(this.dataDir, 'functions.json');
  }

  /**
   * 读取Excel文件并转换为JSON
   */
  async convertExcelToJson(): Promise<any[]> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(this.excelPath);
    
    const worksheet = workbook.worksheets[0];
    const rows: any[] = [];
    
    // 读取表头（第一行）
    const headers: string[] = [];
    worksheet.getRow(1).eachCell((cell, colNumber) => {
      headers[colNumber - 1] = cell.value?.toString() || '';
    });
    
    // 读取数据行（从第二行开始）
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const rowData: any = {};
      
      headers.forEach((header, index) => {
        const cell = row.getCell(index + 1);
        let value = cell.value;
        
        // 处理不同类型的值
        if (value instanceof Date) {
          value = value.getFullYear();
        } else if (typeof value === 'object' && value !== null) {
          value = value.toString();
        }
        
        rowData[header] = value;
      });
      
      // 只添加有数据的行
      if (Object.keys(rowData).length > 0 && rowData[Object.keys(rowData)[0]]) {
        rows.push(rowData);
      }
    }
    
    // 确保数据目录存在
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    
    // 保存为JSON文件（使用压缩格式）
    fs.writeFileSync(this.jsonPath, JSON.stringify(rows), 'utf-8');
    
    return rows;
  }

  /**
   * 导入Excel文件（用于前端上传）
   */
  async importExcel(file: Express.Multer.File): Promise<any[]> {
    const workbook = new ExcelJS.Workbook();
    // 处理buffer类型问题 - 转换为标准的Buffer
    let buffer: Buffer;
    if (Buffer.isBuffer(file.buffer)) {
      buffer = file.buffer;
    } else {
      buffer = Buffer.from(new Uint8Array(file.buffer as unknown as ArrayBuffer));
    }
    // 使用类型断言解决exceljs的类型兼容性问题
    await workbook.xlsx.load(buffer as any);
    
    const worksheet = workbook.worksheets[0];
    const rows: any[] = [];
    
    // 读取表头
    const headers: string[] = [];
    worksheet.getRow(1).eachCell((cell, colNumber) => {
      headers[colNumber - 1] = cell.value?.toString() || '';
    });
    
    // 读取数据行
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const rowData: any = {};
      
      headers.forEach((header, index) => {
        const cell = row.getCell(index + 1);
        let value = cell.value;
        
        if (value instanceof Date) {
          value = value.getFullYear();
        } else if (typeof value === 'object' && value !== null) {
          value = value.toString();
        }
        
        rowData[header] = value;
      });
      
      if (Object.keys(rowData).length > 0 && rowData[Object.keys(rowData)[0]]) {
        rows.push(rowData);
      }
    }
    
    return rows;
  }

  /**
   * 导出数据为Excel文件
   */
  async exportExcel(data: any[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('功能列表');

    // 定义表头（根据 FunctionItem 接口）
    const headers = [
      'id',
      'function',
      'competitor',
      'competitorMore',
      'targetYear',
      'clientGroup',
      'tag',
      'developGroup',
      'phase',
      'fatherFunctionId',
      'fatherFunction',
      'personMonths',
    ];

    // 设置表头
    worksheet.addRow(headers);

    // 设置表头样式
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // 添加数据行
    data.forEach((item) => {
      const row = [
        item.id || '',
        item.function || '',
        item.competitor || '',
        item.competitorMore || '',
        item.targetYear || '',
        item.clientGroup || '',
        item.tag || '',
        item.developGroup || '',
        item.phase || '',
        item.fatherFunctionId || '',
        item.fatherFunction || '',
        item.personMonths ?? '',
      ];
      worksheet.addRow(row);
    });

    // 自动调整列宽
    worksheet.columns.forEach((column) => {
      let maxLength = 0;
      column.eachCell({ includeEmpty: true }, (cell) => {
        const cellValue = cell.value?.toString() || '';
        if (cellValue.length > maxLength) {
          maxLength = cellValue.length;
        }
      });
      column.width = Math.min(Math.max(maxLength + 2, 10), 50);
    });

    // 生成Buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}

