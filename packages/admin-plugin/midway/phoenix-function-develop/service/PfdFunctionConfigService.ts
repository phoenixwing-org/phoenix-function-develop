// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import { Provide } from '@midwayjs/core';
import { InjectEntityModel } from '@midwayjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  pfdBuildFunctionConfigSnapshot,
  pfdNormalizeFunctionConfigUpdate,
  PFD_FUNCTION_CONFIG_READ_KEYS,
  type PfdFunctionConfigSnapshot,
} from '../domain/PfdFunctionConfigRead';
import { PfdFunctionConfigEntity } from '../entity/PfdFunctionConfigEntity';

@Provide()
export class PfdFunctionConfigService {
  @InjectEntityModel(PfdFunctionConfigEntity)
  pfdFunctionConfigEntity: Repository<PfdFunctionConfigEntity>;

  /** 只读取四个 Function 自有配置键，字典和 Host 设置不在本接口职责内。 */
  async readConfig(): Promise<PfdFunctionConfigSnapshot> {
    const records = await this.pfdFunctionConfigEntity.find({
      where: { configKey: In([...PFD_FUNCTION_CONFIG_READ_KEYS]) },
    });
    return pfdBuildFunctionConfigSnapshot(new Map(records.map(record => [record.configKey, record.configValue])));
  }

  /**
   * 只事务性更新 Function 自有的四个配置行。其他 phoenix_config 键（如
   * planSchedule）以及 Host 的字典、用户和权限都不属于此写入口。
   */
  async updateConfig(input: unknown): Promise<PfdFunctionConfigSnapshot> {
    const snapshot = pfdNormalizeFunctionConfigUpdate(input);
    const values: Record<string, unknown> = {
      company: snapshot.company,
      panorama: snapshot.panorama,
      yearColors: snapshot.yearColors,
      functionListColumns: snapshot.functionListColumns,
    };
    await this.pfdFunctionConfigEntity.manager.transaction(async manager => {
      const repository = manager.getRepository(PfdFunctionConfigEntity);
      const existing = await repository.find({
        where: { configKey: In([...PFD_FUNCTION_CONFIG_READ_KEYS]) },
      });
      const byKey = new Map(existing.map(item => [item.configKey, item]));
      for (const key of PFD_FUNCTION_CONFIG_READ_KEYS) {
        const entity = byKey.get(key) || repository.create({ configKey: key, configValue: {} });
        entity.configValue = values[key] as Record<string, unknown>;
        await repository.save(entity);
      }
    });
    return snapshot;
  }
}
