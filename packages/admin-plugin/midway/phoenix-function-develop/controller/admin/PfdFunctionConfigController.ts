// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { Body, Get, Inject, Post, Provide } from '@midwayjs/core';
import { BaseController, CoolController } from '@cool-midway/core';
import { PfdFunctionConfigService } from '../../service/PfdFunctionConfigService';

@Provide()
@CoolController('/admin/phoenix-function-develop')
export class PfdFunctionConfigController extends BaseController {
  @Inject()
  pfdFunctionConfigService: PfdFunctionConfigService;

  /** phoenix-function-develop:config:read -> /admin/phoenix-function-develop/config/read。 */
  @Get('/config/read', { summary: '读取 Function 业务配置' })
  async read() {
    return this.ok(await this.pfdFunctionConfigService.readConfig());
  }

  /** phoenix-function-develop:config:update -> /admin/phoenix-function-develop/config/update。 */
  @Post('/config/update', { summary: '保存 Function 业务配置' })
  async updateConfig(@Body('data') data: unknown) {
    return this.ok(await this.pfdFunctionConfigService.updateConfig(data));
  }
}
