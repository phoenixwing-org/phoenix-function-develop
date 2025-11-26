import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('plan_schedule_change_logs')
export class PlanScheduleChangeLogEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'planId', type: 'integer' })
  planId: number;

  @Column({ name: 'planName', type: 'varchar', length: 500, nullable: true })
  planName?: string;

  @Column({ type: 'jsonb' })
  changes: Array<{
    field: string;
    oldValue: any;
    newValue: any;
  }>;

  @Column({ name: 'changeUser', type: 'varchar', length: 100, nullable: true })
  changeUser?: string;

  @Column({ name: 'tag', type: 'varchar', length: 20, nullable: true })
  tag?: '新增' | '删除' | '变更';

  @Column({ name: 'changeTime', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  changeTime?: Date;

  @CreateDateColumn({ name: 'createdAt', type: 'timestamp' })
  createdAt?: Date;
}

