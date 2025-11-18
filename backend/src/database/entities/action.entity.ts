import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { PHOENIX_TABLE } from '../constants';

@Entity(PHOENIX_TABLE.ACTIONS)
export class ActionEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  @Index()
  module: string;

  @Column({ type: 'int' })
  @Index()
  targetId: number;

  @Column({ type: 'varchar', length: 50 })
  @Index()
  actionType: string;

  @Column({ type: 'jsonb' })
  changes: Record<string, [any | null, any | null]>;
  // 注意：GIN 索引在数据库层面通过 SQL 脚本创建，不需要在装饰器中指定

  @Column({ type: 'varchar', length: 100, nullable: true })
  author: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn()
  @Index()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

