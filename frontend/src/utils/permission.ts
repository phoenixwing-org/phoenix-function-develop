import { useAuthStore } from '../stores/authStore';
import type { PermissionCode } from '../types/permissions';

/**
 * 检查用户是否拥有指定权限
 * 使用 Map 缓存优化性能（O(1) 查找）
 */
export function hasPermission(code: PermissionCode | string): boolean {
  if (!code) return false;
  const auth = useAuthStore();
  
  // 确保 permissionsMap 是有效的 Map 实例（修复可能的序列化问题）
  if (auth.permissions && (!auth.permissionsMap || !(auth.permissionsMap instanceof Map))) {
    (auth as any).ensurePermissionsMap();
  }
  
  // 如果权限 Map 已初始化且是真正的 Map 实例，使用 Map 查找（O(1)）
  if (auth.permissionsMap && auth.permissionsMap instanceof Map) {
    return auth.permissionsMap.has(code) || false;
  }
  
  // 否则使用数组查找（O(n)）
  return auth.permissions.includes(code);
}

/**
 * 检查用户是否拥有任意一个权限
 */
export function hasAnyPermission(codes: (PermissionCode | string)[]): boolean {
  if (!codes || codes.length === 0) return false;
  const auth = useAuthStore();
  
  // 确保 permissionsMap 是有效的 Map 实例（修复可能的序列化问题）
  if (auth.permissions && (!auth.permissionsMap || !(auth.permissionsMap instanceof Map))) {
    (auth as any).ensurePermissionsMap();
  }
  
  // 如果权限 Map 已初始化且是真正的 Map 实例，使用 Map 查找
  if (auth.permissionsMap && auth.permissionsMap instanceof Map) {
    return codes.some(code => auth.permissionsMap!.has(code));
  }
  
  // 否则使用数组查找
  return codes.some(code => auth.permissions.includes(code));
}
