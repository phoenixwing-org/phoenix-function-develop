import type { ModuleConfig } from '@cool-midway/core';

/** 编译期发现入口；业务 API 与实体均保留在插件自己的命名空间。 */
export default (): ModuleConfig => ({
  name: 'Phoenix Function Develop Plugin',
  description: '软件开发评估功能基础资料插件',
  order: 80,
});
