import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('api/database')
@UseGuards(AuthGuard)
export class DatabaseController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Get('status')
  @UseGuards(PermissionGuard)
  @Permissions('data.db.status')
  async getStatus() {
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

  @Post('init')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin')
  @Permissions('data.db.init')
  async initialize() {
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
}


