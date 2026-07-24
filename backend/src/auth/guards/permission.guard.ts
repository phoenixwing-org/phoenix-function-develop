import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { AuthenticatedRequest } from './auth.guard';
import { ALL_PERMISSIONS, PERMISSIONS } from '../permissions.registry';
import { UserEntity } from '../../database/entities/user.entity';

/**
 * 基于「权限点」的守卫
 *
 * 当前阶段实现策略（与角色并行）：
 * - 从 handler/class 上读取 @Permissions(...) 元数据
 * - 通过用户的 role 映射出一组权限点（后续可替换为“权限组 + 权限点”）
 * - 判断用户是否至少拥有其中一个 required permission
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // 未声明 @Permissions 时，认为不做权限点校验
    if (!required || required.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();
    const user = request.user as UserEntity | undefined;

    if (!user) {
      throw new ForbiddenException('未授权访问');
    }

    const userPerms = this.getPermissionsForUser(user);

    const ok = required.some((code) => userPerms.includes(code));
    if (!ok) {
      throw new ForbiddenException(
        `权限不足：需要 ${required.join(' 或 ')} 权限`,
      );
    }

    return true;
  }

  /**
   * 计算用户拥有的权限点集合
   *
   * 当前阶段实现策略：
   * - 如果 user.permissions 已经存在（如后续从权限组展开），优先使用
   * - 否则按 role → permissions 的映射回退（与之前行为兼容）
   */
  private getPermissionsForUser(user: UserEntity): string[] {
    // 后续会在 AuthGuard / AuthService 中把权限点挂到 user.permissions 上
    const runtimePermissions =
      (user as any).permissions as string[] | undefined;
    if (Array.isArray(runtimePermissions) && runtimePermissions.length > 0) {
      return runtimePermissions;
    }

    const allCodes = ALL_PERMISSIONS.map((p) => p.code);

    // admin 拥有所有权限点
    if (user.role === 'admin') {
      return allCodes;
    }

    // editor：可编辑功能/计划/评估，但不能做高危操作（如 DB 初始化）
    if (user.role === 'editor') {
      return [
        // 功能数据
        PERMISSIONS.FUNCTION_VIEW.code,
        PERMISSIONS.FUNCTION_CREATE.code,
        PERMISSIONS.FUNCTION_UPDATE.code,
        PERMISSIONS.FUNCTION_DELETE.code,
        PERMISSIONS.FUNCTION_IMPORT.code,

        // 计划排期
        PERMISSIONS.PLAN_VIEW.code,
        PERMISSIONS.PLAN_SAVE.code,
        PERMISSIONS.PLAN_SAVE_CHANGES.code,

        // 配置（只读 + 修改）
        PERMISSIONS.CONFIG_VIEW.code,
        PERMISSIONS.CONFIG_UPDATE.code,

        // Excel 导入导出
        PERMISSIONS.EXCEL_IMPORT.code,
        PERMISSIONS.EXCEL_EXPORT.code,

        // 评估
        PERMISSIONS.EVALUATION_VIEW.code,
        PERMISSIONS.EVALUATION_STATS.code,
        PERMISSIONS.EVALUATION_CREATE.code,
        PERMISSIONS.EVALUATION_UPDATE.code,
        PERMISSIONS.EVALUATION_DELETE.code,

        // 用户：只能查看自己
        PERMISSIONS.USERS_ME.code,

        // 变更记录：允许业务编辑流程写入和查看
        PERMISSIONS.ACTIONS_VIEW.code,
        PERMISSIONS.ACTIONS_CREATE.code,

        // 数据库状态可见，但不可初始化
        PERMISSIONS.DATA_DB_STATUS.code,

        // 工时分析
        PERMISSIONS.WORK_HOURS_VIEW.code,
      ];
    }

    // viewer：只读权限
    if (user.role === 'viewer') {
      return [
        PERMISSIONS.FUNCTION_VIEW.code,
        PERMISSIONS.PLAN_VIEW.code,
        PERMISSIONS.CONFIG_VIEW.code,
        PERMISSIONS.EXCEL_EXPORT.code,
        PERMISSIONS.EVALUATION_VIEW.code,
        PERMISSIONS.EVALUATION_STATS.code,
        PERMISSIONS.USERS_ME.code,
        PERMISSIONS.ACTIONS_VIEW.code,
        PERMISSIONS.DATA_DB_STATUS.code,
        // 工时分析
        PERMISSIONS.WORK_HOURS_VIEW.code,
      ];
    }

    // pending 或其他未知角色：仅允许最小只读权限
    return [PERMISSIONS.USERS_ME.code];
  }
}

