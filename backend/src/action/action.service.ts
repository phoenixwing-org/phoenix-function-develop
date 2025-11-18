import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActionEntity } from '../database/entities/action.entity';

@Injectable()
export class ActionService {
  constructor(
    @InjectRepository(ActionEntity)
    private readonly actionRepository: Repository<ActionEntity>,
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
   * 获取某个目标的 action 记录
   */
  async getActionsByTarget(module: string, targetId: number): Promise<ActionEntity[]> {
    return await this.actionRepository.find({
      where: {
        module,
        targetId,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  /**
   * 获取某个模块的所有 action 记录
   */
  async getActionsByModule(
    module: string,
    filters?: {
      actionType?: string;
      startDate?: Date;
      endDate?: Date;
      author?: string;
    },
  ): Promise<ActionEntity[]> {
    const queryBuilder = this.actionRepository.createQueryBuilder('action').where('action.module = :module', { module });

    if (filters?.actionType) {
      queryBuilder.andWhere('action.actionType = :actionType', { actionType: filters.actionType });
    }

    if (filters?.startDate) {
      queryBuilder.andWhere('action.createdAt >= :startDate', { startDate: filters.startDate });
    }

    if (filters?.endDate) {
      queryBuilder.andWhere('action.createdAt <= :endDate', { endDate: filters.endDate });
    }

    if (filters?.author) {
      queryBuilder.andWhere('action.author = :author', { author: filters.author });
    }

    return await queryBuilder.orderBy('action.createdAt', 'DESC').getMany();
  }

  /**
   * 根据 ID 获取 action
   */
  async getActionById(id: number): Promise<ActionEntity | null> {
    return await this.actionRepository.findOne({
      where: { id },
    });
  }
}

