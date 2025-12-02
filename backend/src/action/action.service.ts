import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActionEntity } from '../database/entities/action.entity';
import { UserEntity } from '../database/entities/user.entity';
import { PHOENIX_TABLE } from '../database/constants';

@Injectable()
export class ActionService {
  constructor(
    @InjectRepository(ActionEntity)
    private readonly actionRepository: Repository<ActionEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  /**
   * 记录 action
   */
  async logAction(params: {
    module: string;
    targetId: number;
    actionType: string;
    changes: Record<string, [any | null, any | null]>;
    author?: string;
    description?: string;
  }): Promise<ActionEntity> {
    const action = this.actionRepository.create({
      module: params.module,
      targetId: params.targetId,
      actionType: params.actionType,
      changes: params.changes,
      author: params.author,
      description: params.description,
    });

    return await this.actionRepository.save(action);
  }

  /**
   * 获取某个目标的 action 记录（联表查询用户真实姓名）
   */
  async getActionsByTarget(module: string, targetId: number): Promise<(ActionEntity & { authorRealName?: string })[]> {
    const queryRunner = this.actionRepository.manager.connection.createQueryRunner();
    try {
      const results = await queryRunner.query(
        `
        SELECT 
          a.id,
          a.module,
          a."targetId" as "targetId",
          a."actionType" as "actionType",
          a.changes,
          a.author,
          a.description,
          a."createdAt" as "createdAt",
          a."updatedAt" as "updatedAt",
          u."realName" as "authorRealName"
        FROM ${PHOENIX_TABLE.ACTION} a
        LEFT JOIN ${PHOENIX_TABLE.USER} u ON u.username = a.author
        WHERE a.module = $1 AND a."targetId" = $2
        ORDER BY a."createdAt" DESC
        `,
        [module, targetId],
      );

      return results.map((row: any) => ({
        id: row.id,
        module: row.module,
        targetId: row.targetId,
        actionType: row.actionType,
        changes: row.changes,
        author: row.author,
        description: row.description,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        authorRealName: row.authorRealName || null,
      }));
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * 获取某个模块的所有 action 记录（联表查询用户真实姓名）
   */
  async getActionsByModule(
    module: string,
    filters?: {
      actionType?: string;
      startDate?: Date;
      endDate?: Date;
      author?: string;
    },
  ): Promise<(ActionEntity & { authorRealName?: string })[]> {
    const queryRunner = this.actionRepository.manager.connection.createQueryRunner();
    try {
      let sql = `
        SELECT 
          a.id,
          a.module,
          a."targetId" as "targetId",
          a."actionType" as "actionType",
          a.changes,
          a.author,
          a.description,
          a."createdAt" as "createdAt",
          a."updatedAt" as "updatedAt",
          u."realName" as "authorRealName"
        FROM ${PHOENIX_TABLE.ACTION} a
        LEFT JOIN ${PHOENIX_TABLE.USER} u ON u.username = a.author
        WHERE a.module = $1
      `;
      const params: any[] = [module];
      let paramIndex = 2;

      if (filters?.actionType) {
        sql += ` AND a."actionType" = $${paramIndex}`;
        params.push(filters.actionType);
        paramIndex++;
      }

      if (filters?.startDate) {
        sql += ` AND a."createdAt" >= $${paramIndex}`;
        params.push(filters.startDate);
        paramIndex++;
      }

      if (filters?.endDate) {
        sql += ` AND a."createdAt" <= $${paramIndex}`;
        params.push(filters.endDate);
        paramIndex++;
      }

      if (filters?.author) {
        sql += ` AND a.author = $${paramIndex}`;
        params.push(filters.author);
        paramIndex++;
      }

      sql += ` ORDER BY a."createdAt" DESC`;

      const results = await queryRunner.query(sql, params);

      return results.map((row: any) => ({
        id: row.id,
        module: row.module,
        targetId: row.targetId,
        actionType: row.actionType,
        changes: row.changes,
        author: row.author,
        description: row.description,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        authorRealName: row.authorRealName || null,
      }));
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * 根据 ID 获取 action（联表查询用户真实姓名）
   */
  async getActionById(id: number): Promise<(ActionEntity & { authorRealName?: string }) | null> {
    const queryRunner = this.actionRepository.manager.connection.createQueryRunner();
    try {
      const results = await queryRunner.query(
        `
        SELECT 
          a.id,
          a.module,
          a."targetId" as "targetId",
          a."actionType" as "actionType",
          a.changes,
          a.author,
          a.description,
          a."createdAt" as "createdAt",
          a."updatedAt" as "updatedAt",
          u."realName" as "authorRealName"
        FROM ${PHOENIX_TABLE.ACTION} a
        LEFT JOIN ${PHOENIX_TABLE.USER} u ON u.username = a.author
        WHERE a.id = $1
        LIMIT 1
        `,
        [id],
      );

      if (results.length === 0) {
        return null;
      }

      const row = results[0];
      return {
        id: row.id,
        module: row.module,
        targetId: row.targetId,
        actionType: row.actionType,
        changes: row.changes,
        author: row.author,
        description: row.description,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        authorRealName: row.authorRealName || null,
      };
    } finally {
      await queryRunner.release();
    }
  }
}

