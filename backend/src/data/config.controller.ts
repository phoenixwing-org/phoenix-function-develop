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
   * 需要 CAN_IMPORT_DATA=true 才能执行
   */
  @Post('reset')
  async resetConfig(@Body() body: { configKey?: string }) {
    try {
      const { configKey } = body;

      // 检查是否允许导入数据（配置恢复也视为数据操作）
      const canImport = await this.authService.canImportData();
      if (!canImport) {
        return {
          code: HttpStatus.FORBIDDEN,
          message: '配置恢复功能已禁用或数据库已有数据，请联系管理员',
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
