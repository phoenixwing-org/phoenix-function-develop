import { Controller, Get, Post, Body, HttpStatus } from '@nestjs/common';
import { ConfigService } from './config.service';
import { AuthService } from '../auth/auth.service';

@Controller('api/config')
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

  /**
   * 获取默认配置（从 config.default.json）
   */
  @Get('default')
  async getDefaultConfig() {
    try {
      const defaultConfig = this.configService.getDefaultConfig();
      return {
        code: 200,
        message: 'success',
        data: defaultConfig,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '获取默认配置失败',
        data: null,
      };
    }
  }

  /**
   * 重置配置为默认值（从 config.default.json）
   * @param configKey 可选，如果提供则只重置该配置项，否则重置所有配置
   * @param resetPassword 重置密码（ADMIN_RESET_PASSWORD）
   */
  @Post('reset')
  async resetConfig(@Body() body: { configKey?: string; resetPassword?: string }) {
    try {
      const { configKey, resetPassword } = body;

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

      await this.configService.resetConfig(configKey);
      return {
        code: 200,
        message: configKey ? `配置项 ${configKey} 重置成功` : '所有配置重置成功',
        data: null,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '重置失败',
        data: null,
      };
    }
  }
}
