import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Legacy 计划排期的只读表映射。
 *
 * 写入、导入与变更记录不在本纵切实现，避免把只读恢复误报成完整计划能力。
 */
@Entity('phoenix_plan')
export class PfdPlanEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ type: 'int' })
  planId: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  planName?: string;

  @Index()
  @Column({ type: 'date' })
  startDate: string;

  @Index()
  @Column({ type: 'date' })
  endDate: string;

  @Index()
  @Column({ type: 'int', nullable: true })
  functionId?: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  functionName?: string;

  @Index()
  @Column({ type: 'int', nullable: true })
  targetYear?: number;

  @Index()
  @Column({ type: 'varchar', length: 200, nullable: true })
  developGroup?: string;

  @Column({ type: 'varchar', length: 50, default: '未开始' })
  status?: string;

  @Column({ type: 'numeric', precision: 5, scale: 2, default: 0, nullable: true })
  progress?: number;

  @Column({ type: 'text', nullable: true })
  remark?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  color?: string;

  @Column({ type: 'timestamp', nullable: true })
  createdAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt?: Date;

  @Index()
  @Column({ type: 'timestamp', nullable: true })
  deletedAt?: Date;
}
