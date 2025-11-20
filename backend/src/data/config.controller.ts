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

}
