import type { ModuleConfig } from '/@/cool';
import { installPfdPahPrimaryAdapter } from './adapters/PfdPahPrimaryAdapter';

installPfdPahPrimaryAdapter();

/**
 * 业务路由和菜单均由 Pah manifest 重物化；此处仅参与 COOL 编译期模块发现。
 */
export default (): ModuleConfig => ({
  order: 80,
  views: [{ path: '/function-develop', redirect: '/function-develop/catalog' }],
});
