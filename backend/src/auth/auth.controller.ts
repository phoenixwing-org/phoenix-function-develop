import { Controller, Post, Get, Body, Res, HttpStatus, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { UserService } from '../user/user.service';
import { AuthGuard } from './guards/auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { UserEntity } from '../database/entities/user.entity';
import { PermissionGuard } from './guards/permission.guard';

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {}

  /**
   * 移除用户对象中的敏感字段
   * 确保返回的对象中不包含 password, feishuUserId, feishuOpenId
   */
  private removeSensitiveFields(user: any): any {
    const {
      id,
      username,
      realName,
      role,
      status,
      createdAt,
      updatedAt,
      deletedAt,
    } = user;
    return {
      id,
      username,
      realName,
      role,
      status,
      createdAt,
      updatedAt,
      deletedAt,
    };
  }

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

      // 使用数据库用户表验证
      const result = await this.authService.validateUserLogin(body.username.trim(), body.password);
      
      if (result.user) {
        const token = this.authService.generateToken(result.user);
        // 去除敏感字段
        const userWithoutSensitive = this.removeSensitiveFields(result.user);
        return res.json({
          code: 200,
          message: '登录成功',
          data: {
            token,
            user: userWithoutSensitive,
          },
        });
      } else {
        // 数据库验证失败，返回错误
        return res.status(HttpStatus.UNAUTHORIZED).json({
          code: 401,
          message: result.error || '用户名或密码错误',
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

      if (!body.code || !body.code.trim()) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          code: 400,
          message: '授权码不能为空',
          data: null,
        });
      }

      // 验证飞书登录并获取用户
      const result = await this.authService.validateFeishuLogin(body.code.trim());
      
      if (result.user) {
        const token = this.authService.generateToken(result.user);
        // 去除敏感字段
        const userWithoutSensitive = this.removeSensitiveFields(result.user);
        return res.json({
          code: 200,
          message: '登录成功',
          data: {
            token,
            user: userWithoutSensitive,
          },
        });
      } else {
        // 验证失败，返回错误
        return res.status(HttpStatus.UNAUTHORIZED).json({
          code: 401,
          message: result.error || '飞书登录失败',
          data: null,
        });
      }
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
          // 去除敏感字段
          const userWithoutSensitive = this.removeSensitiveFields(user);
          return res.json({
            code: 200,
            message: 'Token有效',
            data: {
              valid: true,
              user: userWithoutSensitive,
            },
          });
        }
      }

      return res.status(HttpStatus.UNAUTHORIZED).json({
        code: 401,
        message: 'Token无效或已过期',
        data: { valid: false },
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

  /**
   * 获取当前用户的权限列表
   */
  @Get('me/permissions')
  @UseGuards(AuthGuard)
  async getMyPermissions(@CurrentUser() user: UserEntity, @Res() res: Response) {
    try {
      // 使用 PermissionGuard 中的逻辑计算用户权限
      const permissions = this.authService.getUserPermissions(user);
      return res.json({
        code: 200,
        message: '获取成功',
        data: {
          permissions,
        },
      });
    } catch (error: any) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        code: 500,
        message: error.message || '获取权限失败',
        data: null,
      });
    }
  }
}
