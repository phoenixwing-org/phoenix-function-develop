import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { PHOENIX_TABLE } from '../constants';

@Entity(PHOENIX_TABLE.FUNCTIONS)
export class FunctionEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 500 })
  functionName: string;

  @Column({ length: 200 })
  @Index()
  competitor: string;

  @Column({ type: 'text', nullable: true })
  competitorMore?: string;

  @Column({ type: 'int' })
  @Index()
  targetYear: number;

  @Column({ length: 100, nullable: true })
  phase?: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  personMonths: number;

  @Column({
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
  })
  outsourceCost: number;

  @Column({ length: 200 })
  @Index()
  clientGroup: string;

  @Column({ length: 200 })
  @Index()
  tag: string;

  @Column({ length: 200 })
  @Index()
  developGroup: string;

  @Column({ type: 'int', default: 0 })
  @Index()
  fatherFunctionId: number; // 0 表示没有父功能

  @ManyToOne(() => FunctionEntity, { nullable: true })
  @JoinColumn({ name: 'fatherFunctionId' })
  fatherFunction?: FunctionEntity;

  @Column({ length: 500, nullable: true })
  fatherFunctionName?: string;

  @Column({ type: 'jsonb', nullable: true })
  attributes?: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  remark?: string;

  @Column({ type: 'text', nullable: true })
  requirementDetail?: string;

  @Column({ type: 'int', default: 0 })
  @Index()
  adoptedEvaluationId: number; // 0 表示未采纳

  @CreateDateColumn()
  @Index()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt?: Date;

  @Column({ type: 'date', nullable: true, name: 'scheduleStartDate' })
  scheduleStartDate?: Date;

  @Column({ type: 'date', nullable: true, name: 'scheduleEndDate' })
  scheduleEndDate?: Date;
}

