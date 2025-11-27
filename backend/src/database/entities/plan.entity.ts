import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { PHOENIX_TABLE } from '../constants';

@Entity(PHOENIX_TABLE.PLAN)
export class PlanEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'planId', type: 'integer', unique: true })
  planId: number;

  @Column({ name: 'planName', type: 'varchar', length: 500, nullable: true })
  planName?: string;

  @Column({ name: 'startDate', type: 'date' })
  startDate: string;

  @Column({ name: 'endDate', type: 'date' })
  endDate: string;

  @Column({ name: 'functionId', type: 'integer', nullable: true })
  functionId?: number;

  @Column({ name: 'functionName', type: 'varchar', length: 500, nullable: true })
  functionName?: string;

  @Column({ name: 'targetYear', type: 'integer', nullable: true })
  targetYear?: number;

  @Column({ name: 'developGroup', type: 'varchar', length: 200, nullable: true })
  developGroup?: string;

  @Column({ type: 'varchar', length: 50, default: '未开始' })
  status?: string;

  @Column({ type: 'numeric', precision: 5, scale: 2, default: 0, nullable: true })
  progress?: number;

  @Column({ type: 'text', nullable: true })
  remark?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  color?: string;

  @CreateDateColumn({ name: 'createdAt', type: 'timestamp' })
  createdAt?: Date;

  @UpdateDateColumn({ name: 'updatedAt', type: 'timestamp' })
  updatedAt?: Date;

  @Column({ name: 'deletedAt', type: 'timestamp', nullable: true })
  deletedAt?: Date;
}

