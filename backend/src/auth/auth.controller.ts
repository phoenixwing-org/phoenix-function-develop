import { Controller, Post, Get, Body, Res, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { UserService } from '../user/user.service';

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {}

  /**
   * 普通登录
   */
  @Post('login')
  async login(@Body() body: { username: string; password: string }, @Res() res: Response) {
    try {
      // 检查是否允许普通登录
      const allowedMethods = this.authService.getAllowedLoginMethods();
      if (!allowedMethods.includes('normal')) {
        return res.status(HttpStatus.FORBIDDEN).json({
          code: 403,
          message: '普通登录方式未启用',
          data: null,
        });
      }

      if (!body.username || !body.username.trim()) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          code: 400,
          message: '用户名不能为空',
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

      // 尝试使用用户表验证
      const result = await this.authService.validateUserLogin(body.username.trim(), body.password);
      
      if (result.user) {
        const token = this.authService.generateToken(result.user);
        const { password, ...userWithoutPassword } = result.user;
        return res.json({
          code: 200,
          message: '登录成功',
          data: {
            token,
            user: userWithoutPassword,
          },
        });
      } else {
        // 如果用户表验证失败，尝试兼容旧方式（如果配置了LOGIN_PASSWORD）
        const isValid = this.authService.validatePassword(body.password);
        if (isValid) {
          const token = this.authService.generateToken();
          return res.json({
            code: 200,
            message: '登录成功',
            data: {
              token,
              user: { username: body.username.trim(), role: 'viewer', status: 'active' },
            },
          });
        } else {
          return res.status(HttpStatus.UNAUTHORIZED).json({
            code: 401,
            message: result.error || '用户名或密码错误',
            data: null,
          });
        }
      }
    } catch (error: any) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        code: 500,
        message: error.message || '登录失败',
        data: null,
      });
    }
  }

  /**
   * 飞书登录
   */
  @Post('feishu-login')
  async feishuLogin(@Body() body: { code: string }, @Res() res: Response) {
    try {
      // 检查是否允许飞书登录
      const allowedMethods = this.authService.getAllowedLoginMethods();
      if (!allowedMethods.includes('feishu')) {
        return res.status(HttpStatus.FORBIDDEN).json({
          code: 403,
          message: '飞书登录方式未启用',
          data: null,
        });
      }

      // TODO: 实现飞书 OAuth 登录流程
      // 1. 使用 code 换取 access_token
      // 2. 使用 access_token 获取用户信息
      // 3. 创建或查找用户
      // 4. 生成 token

      return res.status(HttpStatus.NOT_IMPLEMENTED).json({
        code: 501,
        message: '飞书登录功能待实现',
        data: null,
      });
    } catch (error: any) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        code: 500,
        message: error.message || '飞书登录失败',
        data: null,
      });
    }
  }

  @Post('verify')
  async verify(@Body() body: { token: string }, @Res() res: Response) {
    try {
      if (!body.token) {
        return res.status(HttpStatus.UNAUTHORIZED).json({
          code: 401,
          message: 'Token无效',
          data: { valid: false },
        });
      }

      // 解析token获取用户信息
      const userInfo = this.authService.parseToken(body.token);
      if (userInfo && userInfo.userId) {
        // 验证用户是否仍然存在且状态正常
        const user = await this.userService.findById(userInfo.userId);
        if (user && user.status === 'active') {
          const { password, ...userWithoutPassword } = user;
          return res.json({
            code: 200,
            message: 'Token有效',
            data: {
              valid: true,
              user: userWithoutPassword,
            },
          });
        }
      }

      // 兼容旧token（没有用户信息）
      return res.json({
        code: 200,
        message: 'Token有效',
        data: { valid: true },
      });
    } catch (error: any) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        code: 500,
        message: error.message || '验证失败',
        data: null,
      });
    }
  }

  /**
   * 获取允许的登录方式
   */
  @Get('login-methods')
  async getLoginMethods(@Res() res: Response) {
    try {
      const methods = this.authService.getAllowedLoginMethods();
      return res.json({
        code: 200,
        message: '获取成功',
        data: { methods },
      });
    } catch (error: any) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        code: 500,
        message: error.message || '获取失败',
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

