import { useAuthStore } from '../stores/authStore';

/**
 * 检查当前用户是否拥有指定权限点
 * @param code 权限点编码，例如：'function.update'
 */
export function hasPermission(code: string): boolean {
  if (!code) return false;
  const auth = useAuthStore();
  return auth.permissions.includes(code);
}

/**
 * 检查当前用户是否拥有给定权限点列表中的任意一个
 * @param codes 权限点编码列表
 */
export function hasAnyPermission(codes: string[]): boolean {
  if (!codes || codes.length === 0) return false;
  const auth = useAuthStore();
  return codes.some(code => auth.permissions.includes(code));
}


