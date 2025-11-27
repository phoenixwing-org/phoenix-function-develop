import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserEntity } from '../../database/entities/user.entity';
import { AuthenticatedRequest } from '../guards/auth.guard';

/**
 * 获取当前登录用户信息的装饰器
 * 使用方式: @CurrentUser() user: UserEntity
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): UserEntity => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user!;
  },
);

