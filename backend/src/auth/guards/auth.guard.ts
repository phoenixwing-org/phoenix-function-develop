import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from '../auth.service';
import { UserService } from '../../user/user.service';
import { UserEntity } from '../../database/entities/user.entity';

// 扩展 Request 类型，添加 user 属性
export interface AuthenticatedRequest extends Request {
  user?: UserEntity;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;

    if (!authorization) {
      throw new UnauthorizedException('未提供认证 token');
    }

    // 从 Authorization 头中提取 token
    // 格式: "Bearer <token>" 或直接是 "<token>"
    let token: string;
    if (authorization.startsWith('Bearer ')) {
      token = authorization.substring(7);
    } else {
      token = authorization;
    }

    if (!token) {
      throw new UnauthorizedException('未提供认证 token');
    }

    // 解析 token 获取用户信息
    const userInfo = this.authService.parseToken(token);
    if (!userInfo || !userInfo.userId) {
      throw new UnauthorizedException('Token 无效或已过期');
    }

    // 从数据库获取用户信息并缓存到 request
    const user = await this.userService.findById(userInfo.userId);
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }

    // 检查用户状态
    if (user.status === 'disabled') {
      throw new UnauthorizedException('账号已被禁用');
    }
    
    if (user.status === 'deleted') {
      throw new UnauthorizedException('账号已被删除');
    }

    // 将用户信息缓存到 request 对象中
    request.user = user;

    return true;
  }
}

