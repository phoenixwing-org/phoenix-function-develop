import { Controller, Post, Get, Body, Res, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { AuthService } from './auth.service';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() body: { username: string; password: string }, @Res() res: Response) {
    try {
      if (!body.username || !body.username.trim()) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          code: 400,
          message: '姓名不能为空',
          data: null,
        });
      }
      
      if (!body.password) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          code: 400,
          message: '密码不能为空',
          data: null,
        });
      }

      const isValid = this.authService.validatePassword(body.password);
      
      if (isValid) {
        const token = this.authService.generateToken();
        return res.json({
          code: 200,
          message: '登录成功',
          data: {
            token,
          },
        });
      } else {
        // 检查是否因为LOGIN_PASSWORD为空而拒绝登录
        const loginPassword = process.env.LOGIN_PASSWORD;
        if (!loginPassword || loginPassword.trim() === '') {
          return res.status(HttpStatus.UNAUTHORIZED).json({
            code: 401,
            message: '登录密码未配置，请联系管理员',
            data: null,
          });
        }
        return res.status(HttpStatus.UNAUTHORIZED).json({
          code: 401,
          message: '密码错误',
          data: null,
        });
      }
    } catch (error: any) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        code: 500,
        message: error.message || '登录失败',
        data: null,
      });
    }
  }

  @Post('verify')
  async verify(@Body() body: { token: string }, @Res() res: Response) {
    try {
      // 简单的token验证，实际应该使用JWT
      if (body.token) {
        return res.json({
          code: 200,
          message: 'Token有效',
          data: { valid: true },
        });
      } else {
        return res.status(HttpStatus.UNAUTHORIZED).json({
          code: 401,
          message: 'Token无效',
          data: { valid: false },
        });
      }
    } catch (error: any) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        code: 500,
        message: error.message || '验证失败',
        data: null,
      });
    }
  }

  /**
   * 检查是否允许导入数据
   */
  @Get('can-import-data')
  async canImportData() {
    try {
      const canImport = await this.authService.canImportData();
      return {
        code: 200,
        message: 'success',
        data: { canImport },
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '检查失败',
        data: null,
      };
    }
  }
}

