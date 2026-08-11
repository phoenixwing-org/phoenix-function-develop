// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { service } from '/@/cool';
import type { PfdFunctionConfigSnapshot } from '../midway-types/PfdFunctionConfigTypes';

/** 与 phoenix-function-develop:config:read 精确对应的只读业务配置入口。 */
export async function pfdFetchFunctionConfig(): Promise<PfdFunctionConfigSnapshot> {
  return service.request({
    url: 'admin/phoenix-function-develop/config/read',
    method: 'GET',
  }) as Promise<PfdFunctionConfigSnapshot>;
}

/** 与 phoenix-function-develop:config:update 精确对应；仅提交四个插件自有键。 */
export async function pfdUpdateFunctionConfig(data: PfdFunctionConfigSnapshot): Promise<PfdFunctionConfigSnapshot> {
  return service.request({
    url: 'admin/phoenix-function-develop/config/update',
    method: 'POST',
    data: { data },
  }) as Promise<PfdFunctionConfigSnapshot>;
}
