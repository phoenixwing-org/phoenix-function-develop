import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PermissionEntity } from '../database/entities/permission.entity';
import { ALL_PERMISSIONS } from './permissions.registry';

@Injectable()
export class PermissionSyncService {
  private readonly logger = new Logger(PermissionSyncService.name);

  constructor(
    @InjectRepository(PermissionEntity)
    private readonly permissionRepository: Repository<PermissionEntity>,
  ) {}

  async getAllPermissions(): Promise<PermissionEntity[]> {
    return this.permissionRepository.find({
      order: { module: 'ASC', action: 'ASC', code: 'ASC' } as any,
    });
  }

  /**
   * 将代码中的 ALL_PERMISSIONS 同步到数据库
   *
   * 规则：
   * - TS 中存在、DB 中不存在的权限点：插入
   * - TS 与 DB 都存在（按 code 匹配）：更新 module/action/name/description/enabled
   * - DB 中存在但 TS 中已删除的权限点：仅将 enabled 置为 false（不物理删除）
   */
  async syncPermissionsFromRegistry(): Promise<void> {
    const allFromRegistry = ALL_PERMISSIONS;

    // 1. 读取数据库中现有的所有权限
    const allFromDb = await this.permissionRepository.find();
    const dbByCode = new Map<string, PermissionEntity>();
    for (const p of allFromDb) {
      dbByCode.set(p.code, p);
    }

    const registryCodes = new Set(allFromRegistry.map(p => p.code));

    // 2. 同步新增和更新
    for (const def of allFromRegistry) {
      const existing = dbByCode.get(def.code);
      if (!existing) {
        // 新增
        const entity = this.permissionRepository.create({
          code: def.code,
          module: def.module,
          action: def.action,
          name: def.name,
          description: def.description ?? null,
          enabled: true,
        });
        await this.permissionRepository.save(entity);
        this.logger.log(`新增权限点: ${def.code} (${def.name})`);
      } else {
        // 更新字段（不修改 id 和 code）
        const needUpdate =
          existing.module !== def.module ||
          existing.action !== def.action ||
          existing.name !== def.name ||
          (existing.description ?? null) !== (def.description ?? null) ||
          existing.enabled !== true;

        if (needUpdate) {
          existing.module = def.module;
          existing.action = def.action;
          existing.name = def.name;
          existing.description = def.description ?? null;
          existing.enabled = true;
          await this.permissionRepository.save(existing);
          this.logger.log(`更新权限点: ${def.code} (${def.name})`);
        }
      }
    }

    // 3. 处理 DB 中多余的权限点：标记为 disabled
    for (const dbPerm of allFromDb) {
      if (!registryCodes.has(dbPerm.code) && dbPerm.enabled) {
        dbPerm.enabled = false;
        await this.permissionRepository.save(dbPerm);
        this.logger.log(`禁用已废弃权限点: ${dbPerm.code} (${dbPerm.name})`);
      }
    }

    this.logger.log('权限点同步完成');
  }
}


