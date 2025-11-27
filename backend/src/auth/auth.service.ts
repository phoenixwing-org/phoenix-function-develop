import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { FunctionEntity } from '../database/entities/function.entity';
import { UserEntity } from '../database/entities/user.entity';
import { UserService } from '../user/user.service';
import { ALL_PERMISSIONS, PERMISSIONS } from './permissions.registry';

@Injectable()
export class AuthService {
  constructor(
    private configService: ConfigService,
    @InjectRepository(FunctionEntity)
    private readonly functionRepository: Repository<FunctionEntity>,
    private readonly userService: UserService,
  ) {}

  /**
   * 获取允许的登录方式
   */
  getAllowedLoginMethods(): string[] {
    const methods = this.configService.get<string>('ALLOWED_LOGIN_METHODS', 'normal');
    return methods.split(',').map(m => m.trim()).filter(m => m);
  }

  /**
   * 验证用户登录（普通登录）
   */
  async validateUserLogin(username: string, password: string): Promise<{ user: UserEntity | null; error?: string }> {
    const user = await this.userService.findByUsername(username);
    if (!user) {
      return { user: null, error: '用户名或密码错误' };
    }

    // 检查用户状态
    if (user.status === 'disabled') {
      return { user: null, error: '账号已被禁用' };
    }

    if (user.status === 'deleted') {
      return { user: null, error: '账号已被删除' };
    }

    if (user.status === 'pending') {
      return { user: null, error: '账号待审批，请联系管理员' };
    }

    // 验证密码
    const isValid = await this.userService.validatePassword(user, password);
    if (!isValid) {
      return { user: null, error: '用户名或密码错误' };
    }

    return { user };
  }


  /**
   * 检查是否允许导入数据
   * 条件：
   * 1. CAN_IMPORT_DATA 环境变量必须为 'true'
   * 2. 数据库中不能有数据（防止意外覆盖）
   */
  async canImportData(): Promise<boolean> {
    // 检查环境变量
    const canImport = this.configService.get<string>('CAN_IMPORT_DATA');
    if (canImport !== 'true') {
      return false;
    }

    // 检查数据库中是否已有数据
    try {
      const count = await this.functionRepository.count();
      if (count > 0) {
        console.log(`[canImportData] 数据库已有 ${count} 条数据，不允许导入`);
        return false;
      }
      return true;
    } catch (error) {
      // 如果数据库连接失败，也不允许导入
      console.error('[canImportData] 检查数据库数据失败:', error);
      return false;
    }
  }

  /**
   * 生成简单的token（实际项目中应该使用JWT）
   * 包含用户信息
   */
  generateToken(user?: UserEntity): string {
    // 简单的token生成，实际应该使用JWT
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2);
    const userInfo = user ? `${user.id}:${user.username}:${user.role}:${user.status}` : '';
    return Buffer.from(`${timestamp}-${random}-${userInfo}`).toString('base64');
  }

  /**
   * 解析token获取用户信息
   */
  parseToken(token: string): { userId?: number; username?: string; role?: string; status?: string } | null {
    try {
      const decoded = Buffer.from(token, 'base64').toString();
      const parts = decoded.split('-');
      if (parts.length >= 3 && parts[2]) {
        const userInfo = parts[2].split(':');
        if (userInfo.length >= 4) {
          return {
            userId: parseInt(userInfo[0]),
            username: userInfo[1],
            role: userInfo[2],
            status: userInfo[3],
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * 获取用户权限列表
   * 与 PermissionGuard 中的逻辑保持一致
   */
  getUserPermissions(user: UserEntity): string[] {
    // 如果 user.permissions 已经存在（如后续从权限组展开），优先使用
    const runtimePermissions = (user as any).permissions as string[] | undefined;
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

        // 变更记录只读
        PERMISSIONS.ACTIONS_VIEW.code,

        // 数据库状态可见，但不可初始化
        PERMISSIONS.DATA_DB_STATUS.code,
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
      ];
    }

    // pending 或其他未知角色：仅允许最小只读权限
    return [PERMISSIONS.USERS_ME.code];
  }
}

