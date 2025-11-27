import { Controller, Get, Post, Body, HttpStatus, UseGuards } from '@nestjs/common';
import { ConfigService } from './config.service';
import { AuthService } from '../auth/auth.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('api/config')
@UseGuards(AuthGuard) // 所有接口都需要认证
export class ConfigController {
  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {}

  /**
   * 获取配置（从数据库读取并合并）
   */
  @Get()
  async getConfig() {
    try {
      const config = await this.configService.getConfig();
      return {
        code: 200,
        message: 'success',
        data: config,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '获取配置失败',
        data: null,
      };
    }
  }

  /**
   * 保存配置到数据库
   */
  @Post()
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以保存配置
  @Permissions('config.update')
  async saveConfig(@Body() body: { data: any }) {
    try {
      const { data } = body;
      if (!data) {
        return {
          code: 400,
          message: '配置数据不能为空',
          data: null,
        };
      }
      await this.configService.saveConfig(data);
      return {
        code: 200,
        message: '保存成功',
        data: null,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '保存失败',
        data: null,
      };
    }
  }

}
