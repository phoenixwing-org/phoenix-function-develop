import { Controller, Get, Post, Query, Body, HttpStatus, UseGuards } from '@nestjs/common';
import { FunctionService } from './function.service';
import { DatabaseService } from '../database/database.service';
import { AuthService } from '../auth/auth.service';
import { LoggerService } from '../common/logger.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserEntity } from '../database/entities/user.entity';

@Controller('api/function')
@UseGuards(AuthGuard) // 所有接口都需要认证
export class FunctionController {
  constructor(
    private readonly dataService: FunctionService,
    private readonly databaseService: DatabaseService,
    private readonly authService: AuthService,
    private readonly logger: LoggerService,
  ) {}

  @Get('json')
  @UseGuards(PermissionGuard)
  @Permissions('function.view')
  async getJson() {
    const data = await this.dataService.getJsonData();
    return {
      code: 200,
      message: 'success',
      data,
    };
  }

  @Get('list')
  @UseGuards(PermissionGuard)
  @Permissions('function.view')
  async getList(@Query() query: any) {
    const data = await this.dataService.getListData(query);
    return {
      code: 200,
      message: 'success',
      data,
    };
  }

  @Get('table')
  @UseGuards(PermissionGuard)
  @Permissions('function.view')
  async getTable() {
    const data = await this.dataService.getTableData();
    return {
      code: 200,
      message: 'success',
      data,
    };
  }

  @Post('save')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 角色仍保留作为兜底
  @Permissions('function.update')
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
  @UseGuards(PermissionGuard)
  @Permissions('function.view')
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
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以导入
  @Permissions('function.import')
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

  @Post('delete')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以删除
  @Permissions('function.delete')
  async deleteFunction(
    @Body() body: { id: number; author?: string },
    @CurrentUser() user: UserEntity,
  ) {
    try {
      const { id } = body;
      if (!id) {
        return {
          code: 400,
          message: 'ID 不能为空',
          data: null,
        };
      }
      await this.dataService.deleteFunction(id, user.username);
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
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以批量删除
  @Permissions('function.delete')
  async batchDeleteFunctions(
    @Body() body: { ids: number[]; author?: string },
    @CurrentUser() user: UserEntity,
  ) {
    try {
      const { ids } = body;
      if (!ids || ids.length === 0) {
        return {
          code: 400,
          message: 'ID 列表不能为空',
          data: null,
        };
      }
      await this.dataService.deleteFunctions(ids, user.username);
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
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以创建
  @Permissions('function.create')
  async createFunction(
    @Body() body: { data: any; author?: string },
    @CurrentUser() user: UserEntity,
  ) {
    try {
      const { data } = body;
      if (!data) {
        return {
          code: 400,
          message: '数据不能为空',
          data: null,
        };
      }
      const created = await this.dataService.createFunction(
        data,
        user.username,
      );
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
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以更新
  @Permissions('function.update')
  async updateFunction(
    @Body() body: { id: number; data: any; author?: string },
    @CurrentUser() user: UserEntity,
  ) {
    try {
      const { id, data } = body;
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
      const updated = await this.dataService.updateFunction(
        id,
        data,
        user.username,
      );
      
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
