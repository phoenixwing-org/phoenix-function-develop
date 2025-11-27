/**
 * 用户角色常量
 */
export enum UserRole {
  ADMIN = 'admin',
  EDITOR = 'editor',
  VIEWER = 'viewer',
  PENDING = 'pending',
}

/**
 * 用户状态常量
 */
export enum UserStatus {
  ACTIVE = 'active',
  PENDING = 'pending',
  DISABLED = 'disabled',
  DELETED = 'deleted',
}

/**
 * 权限检查辅助函数
 */
export class PermissionHelper {
  /**
   * 检查用户是否有数据操作权限（增删改、导入导出）
   * admin 和 editor 有权限
   */
  static canModifyData(role: string): boolean {
    return role === UserRole.ADMIN || role === UserRole.EDITOR;
  }

  /**
   * 检查用户是否有查看权限
   * admin、editor、viewer 有权限，但必须是 active 状态
   */
  static canViewData(role: string, status: string): boolean {
    return (
      status === UserStatus.ACTIVE &&
      (role === UserRole.ADMIN ||
        role === UserRole.EDITOR ||
        role === UserRole.VIEWER)
    );
  }

  /**
   * 检查用户是否有用户管理权限
   * 只有 admin 有权限
   */
  static canManageUsers(role: string): boolean {
    return role === UserRole.ADMIN;
  }

  /**
   * 检查用户是否可以访问系统
   * pending 状态的用户不能访问
   */
  static canAccessSystem(status: string): boolean {
    return status === UserStatus.ACTIVE;
  }
}

