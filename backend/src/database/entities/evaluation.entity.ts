import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { FunctionEntity } from './function.entity';
import { PHOENIX_TABLE } from '../constants';

@Entity(PHOENIX_TABLE.EVALUATIONS)
export class EvaluationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  @Index()
  functionId: number;

  @ManyToOne(() => FunctionEntity, { nullable: true })
  @JoinColumn({ name: 'functionId' })
  function?: FunctionEntity;

  @Column({ type: 'varchar', length: 100 })
  @Index()
  evaluator: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  @Index()
  evaluatedAt: Date;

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

  @Column({ type: 'text', nullable: true })
  reason: string;

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  @Index()
  status: string; // 'draft' | 'archived'

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

