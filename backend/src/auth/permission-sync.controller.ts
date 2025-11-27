import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { PermissionSyncService } from './permission-sync.service';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { PermissionEntity } from '../database/entities/permission.entity';

/**
 * 权限点同步接口
 *
 * 说明：
 * - 仅 admin 用户可以调用
 * - 建议仅在内部使用（例如运维手动触发），避免普通用户访问
 */
@Controller('api/system/permissions')
@UseGuards(AuthGuard)
export class PermissionSyncController {
  constructor(private readonly syncService: PermissionSyncService) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles('admin')
  async list(): Promise<{ code: number; message: string; data: PermissionEntity[] }> {
    const data = await this.syncService.getAllPermissions();
    return {
      code: 200,
      message: 'success',
      data,
    };
  }

  @Post('sync')
  @UseGuards(RolesGuard)
  @Roles('admin')
  async sync() {
    await this.syncService.syncPermissionsFromRegistry();
    return {
      code: 200,
      message: '权限点同步完成',
      data: null,
    };
  }
}


