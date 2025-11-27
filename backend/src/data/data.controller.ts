import { Controller, Get, Post, Query, Body, HttpStatus, UseGuards, Headers } from '@nestjs/common';
import { DataService } from './data.service';
import { DatabaseService } from '../database/database.service';
import { AuthService } from '../auth/auth.service';
import { LoggerService } from '../common/logger.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('api/data')
@UseGuards(AuthGuard) // 所有接口都需要认证
export class DataController {
  constructor(
    private readonly dataService: DataService,
    private readonly databaseService: DatabaseService,
    private readonly authService: AuthService,
    private readonly logger: LoggerService,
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
  @UseGuards(RolesGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以保存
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
  @UseGuards(RolesGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以导入
  async importFromJson(@Body() body: { filename?: string; data?: any[] }) {
    try {
      const { filename, data } = body;

      // 检查是否允许导入数据
      const canImport = await this.authService.canImportData();
      if (!canImport) {
        return {
          code: HttpStatus.FORBIDDEN,
          message: '数据导入功能已禁用或数据库已有数据，请联系管理员',
          data: null,
        };
      }
      
      // 统一的导入逻辑：如果传入了数据数组，优先使用；否则使用文件名
      let result;
      if (data && Array.isArray(data)) {
        console.log(`[JSON导入] 接收到 ${data.length} 条数据`);
        result = await this.dataService.importFromJson(undefined, data);
      } else if (filename) {
        console.log(`[JSON导入] 从文件读取: ${filename}`);
        result = await this.dataService.importFromJson(filename);
      } else {
        // 默认导入 functions.json
        console.log(`[JSON导入] 使用默认文件: functions.json`);
        result = await this.dataService.importFromJson();
      }
      
      return {
        code: 200,
        message: `导入成功: 总计 ${result.total} 条，新增 ${result.inserted} 条，更新 ${result.updated} 条`,
        data: result,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '导入失败',
        data: null,
      };
    }
  }

  @Post('plan-schedule/save')
  @UseGuards(RolesGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以保存
  async savePlanSchedule(@Body() body: { data: any }) {
    try {
      const { data } = body;
      if (!data) {
        return {
          code: 400,
          message: '计划排期数据不能为空',
          data: null,
        };
      }

      // 只保存到数据库
      const result = await this.dataService.savePlanScheduleToDatabase(data);
      return {
        code: 200,
        message: '保存到数据库成功',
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

  @Get('plan-schedule/load')
  async loadPlanSchedule() {
    try {
      // 只从数据库加载
      const data = await this.dataService.loadPlanScheduleFromDatabase();
      return {
        code: 200,
        message: data ? '从数据库加载成功' : '暂无数据',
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

  @Post('plan-schedule/save-changes')
  @UseGuards(RolesGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以保存变更
  async saveChangeLogs(@Body() body: { logs: any[]; changeUser?: string }, @Headers('x-username') username?: string) {
    try {
      const { logs, changeUser } = body;
      if (!logs || !Array.isArray(logs) || logs.length === 0) {
        return {
          code: 400,
          message: '变更日志数据不能为空',
          data: null,
        };
      }

      // 获取变更人（优先使用请求体中的changeUser，其次使用请求头中的username）
      const user = changeUser || username || '未知用户';

      // 保存变更日志到数据库
      const result = await this.dataService.saveChangeLogs(logs, user);
      return {
        code: 200,
        message: '保存变更日志成功',
        data: result,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '保存变更日志失败',
        data: null,
      };
    }
  }

  @Get('plan-schedule/change-logs')
  async getChangeLogs(@Query('planId') planId?: string) {
    try {
      const result = await this.dataService.getChangeLogs(planId ? parseInt(planId) : undefined);
      return {
        code: 200,
        message: '获取变更日志成功',
        data: result,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '获取变更日志失败',
        data: null,
      };
    }
  }

  @Get('plan-schedule/files')
  async getPlanScheduleFiles() {
    try {
      const files = await this.dataService.getPlanScheduleFiles();
      return {
        code: 200,
        message: 'success',
        data: files,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '获取文件列表失败',
        data: [],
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
  @UseGuards(RolesGuard)
  @Roles('admin') // 只有 admin 可以初始化数据库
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
  @UseGuards(RolesGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以删除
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
  @UseGuards(RolesGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以批量删除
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
  @UseGuards(RolesGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以创建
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
  @UseGuards(RolesGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以更新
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
      
      // 检查是否无变更
      if ((updated as any)?._noChange) {
        return {
          code: 200,
          message: '数据与数据库一致，无需更新',
          data: updated,
        };
      }
      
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

