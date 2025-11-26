import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('plan_schedule_config')
export class PlanScheduleConfigEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'lastPlanId', type: 'integer', default: 0 })
  lastPlanId: number;

  @Column({ name: 'currentYear', type: 'integer', default: 2026 })
  currentYear: number;

  @Column({ name: 'leftColumnWidth', type: 'integer', default: 200 })
  leftColumnWidth: number;

  @Column({ name: 'viewMode', type: 'varchar', length: 20, default: 'timeline' })
  viewMode: 'timeline' | 'list';

  @Column({ name: 'tableWidth', type: 'integer', default: 1000 })
  tableWidth: number;

  @CreateDateColumn({ name: 'createdAt', type: 'timestamp' })
  createdAt?: Date;

  @UpdateDateColumn({ name: 'updatedAt', type: 'timestamp' })
  updatedAt?: Date;
}

