import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { FunctionService } from '../function/function.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserEntity } from '../database/entities/user.entity';

@Controller('api/plan')
@UseGuards(AuthGuard) // 所有计划排期接口都需要认证
export class PlanController {
  constructor(private readonly dataService: FunctionService) {}

  @Post('save')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以保存
  @Permissions('plan.save')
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

  @Get('load')
  @UseGuards(PermissionGuard)
  @Permissions('plan.view')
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

  @Post('save-changes')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以保存变更
  @Permissions('plan.saveChanges')
  async saveChangeLogs(
    @Body() body: { logs: any[]; changeUser?: string },
    @CurrentUser() user: UserEntity,
  ) {
    try {
      const { logs } = body;
      if (!logs || !Array.isArray(logs) || logs.length === 0) {
        return {
          code: 400,
          message: '变更日志数据不能为空',
          data: null,
        };
      }

      // 保存变更日志到数据库
      const result = await this.dataService.saveChangeLogs(
        logs,
        user.username,
      );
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

  @Get('change-logs')
  @UseGuards(PermissionGuard)
  @Permissions('plan.view')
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

  @Get('files')
  @UseGuards(PermissionGuard)
  @Permissions('plan.view')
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
}

