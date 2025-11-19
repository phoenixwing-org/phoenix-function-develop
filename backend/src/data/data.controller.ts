import { Controller, Get, Post, Query, Body, HttpStatus } from '@nestjs/common';
import { DataService } from './data.service';
import { DatabaseService } from '../database/database.service';
import { AuthService } from '../auth/auth.service';

@Controller('api/data')
export class DataController {
  constructor(
    private readonly dataService: DataService,
    private readonly databaseService: DatabaseService,
    private readonly authService: AuthService,
  ) {}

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

  @Post('import')
  async importFromJson(@Body() body: { filename?: string; data?: any[]; resetPassword?: string }) {
    try {
      const { filename, data, resetPassword } = body;

      // 验证重置密码
      if (!resetPassword) {
        return {
          code: HttpStatus.BAD_REQUEST,
          message: '重置密码不能为空',
          data: null,
        };
      }

      const isValid = this.authService.validateResetPassword(resetPassword);
      if (!isValid) {
        return {
          code: HttpStatus.UNAUTHORIZED,
          message: '重置密码验证失败：密码错误、密码未配置或.env文件修改时间超过6小时',
          data: null,
        };
      }
      
      // 如果传入了数据数组，优先使用；否则使用文件名
      if (data && Array.isArray(data)) {
        const result = await this.dataService.importFromJson(undefined, data);
        return {
          code: 200,
          message: `导入成功: 总计 ${result.total} 条，新增 ${result.inserted} 条，更新 ${result.updated} 条`,
          data: result,
        };
      } else if (filename) {
        const result = await this.dataService.importFromJson(filename);
        return {
          code: 200,
          message: `导入成功: 总计 ${result.total} 条，新增 ${result.inserted} 条，更新 ${result.updated} 条`,
          data: result,
        };
      } else {
        // 默认导入 functions.json
        const result = await this.dataService.importFromJson();
        return {
          code: 200,
          message: `导入成功: 总计 ${result.total} 条，新增 ${result.inserted} 条，更新 ${result.updated} 条`,
          data: result,
        };
      }
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '导入失败',
        data: null,
      };
    }
  }

  @Get('db-status')
  async getDbStatus() {
    try {
      const stats = await this.databaseService.getStats();
      return {
        code: 200,
        message: 'success',
        data: stats,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '获取数据库状态失败',
        data: {
          connected: false,
          tableExists: false,
          error: error.message,
        },
      };
    }
  }

  @Post('db-init')
  async initializeDatabase() {
    try {
      const result = await this.databaseService.initializeDatabase();
      return {
        code: result.success ? 200 : 400,
        message: result.message,
        data: result.details || null,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '数据库初始化失败',
        data: null,
      };
    }
  }

  @Post('delete')
  async deleteFunction(@Body() body: { id: number; author?: string }) {
    try {
      const { id, author } = body;
      if (!id) {
        return {
          code: 400,
          message: 'ID 不能为空',
          data: null,
        };
      }
      await this.dataService.deleteFunction(id, author);
      return {
        code: 200,
        message: '删除成功',
        data: null,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '删除失败',
        data: null,
      };
    }
  }

  @Post('batch-delete')
  async batchDeleteFunctions(@Body() body: { ids: number[]; author?: string }) {
    try {
      const { ids, author } = body;
      if (!ids || ids.length === 0) {
        return {
          code: 400,
          message: 'ID 列表不能为空',
          data: null,
        };
      }
      await this.dataService.deleteFunctions(ids, author);
      return {
        code: 200,
        message: '批量删除成功',
        data: null,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '批量删除失败',
        data: null,
      };
    }
  }

  @Post('create')
  async createFunction(@Body() body: { data: any; author?: string }) {
    try {
      const { data, author } = body;
      if (!data) {
        return {
          code: 400,
          message: '数据不能为空',
          data: null,
        };
      }
      const created = await this.dataService.createFunction(data, author);
      return {
        code: 200,
        message: '创建成功',
        data: created,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '创建失败',
        data: null,
      };
    }
  }

  @Post('update')
  async updateFunction(@Body() body: { id: number; data: any; author?: string }) {
    try {
      const { id, data, author } = body;
      if (!id) {
        return {
          code: 400,
          message: 'ID 不能为空',
          data: null,
        };
      }
      if (!data) {
        return {
          code: 400,
          message: '数据不能为空',
          data: null,
        };
      }
      const updated = await this.dataService.updateFunction(id, data, author);
      return {
        code: 200,
        message: '更新成功',
        data: updated,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '更新失败',
        data: null,
      };
    }
  }
}

