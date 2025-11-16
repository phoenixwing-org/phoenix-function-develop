import { Controller, Get, Post, Query, Body } from '@nestjs/common';
import { DataService } from './data.service';

@Controller('api/data')
export class DataController {
  constructor(private readonly dataService: DataService) {}

  @Get('json')
  async getJson() {
    const data = await this.dataService.getJsonData();
    return {
      code: 200,
      message: 'success',
      data,
    };
  }

  @Get('list')
  async getList(@Query() query: any) {
    const data = await this.dataService.getListData(query);
    return {
      code: 200,
      message: 'success',
      data,
    };
  }

  @Get('table')
  async getTable() {
    const data = await this.dataService.getTableData();
    return {
      code: 200,
      message: 'success',
      data,
    };
  }

  @Post('save')
  async save(@Body() body: { format?: string; data: any[] }) {
    try {
      const { format = 'both', data } = body;
      if (!data || !Array.isArray(data)) {
        return {
          code: 400,
          message: '数据格式错误，需要数组格式',
          data: null,
        };
      }
      const result = await this.dataService.saveData(data, format);
      return {
        code: 200,
        message: '保存成功',
        data: result,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '保存失败',
        data: null,
      };
    }
  }

  @Get('files')
  async getFiles() {
    const files = await this.dataService.getSavedFiles();
    return {
      code: 200,
      message: 'success',
      data: files,
    };
  }

  @Get('load')
  async loadFile(@Query('filename') filename: string) {
    if (!filename) {
      return {
        code: 400,
        message: '文件名不能为空',
        data: null,
      };
    }
    try {
      const data = await this.dataService.loadSavedFile(filename);
      return {
        code: 200,
        message: '加载成功',
        data,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '加载失败',
        data: null,
      };
    }
  }
}

