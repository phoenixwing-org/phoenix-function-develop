import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { AuthenticatedRequest } from './auth.guard';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 获取需要的角色
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // 如果没有设置角色要求，允许访问
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    // 如果没有用户信息，拒绝访问
    if (!user) {
      throw new ForbiddenException('未授权访问');
    }

    // 检查用户角色
    if (!requiredRoles.includes(user.role)) {
      // 获取角色中文名称
      const roleNames: Record<string, string> = {
        admin: '管理员',
        editor: '可修改用户',
        viewer: '浏览用户',
        pending: '待审批',
      };
      const userRoleName = roleNames[user.role] || user.role;
      const requiredRoleNames = requiredRoles.map(r => roleNames[r] || r).join('或');
      throw new ForbiddenException(`权限不足：需要${requiredRoleNames}权限，当前为${userRoleName}`);
    }

    return true;
  }
}

