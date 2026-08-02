import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Legacy 兼容表映射；不继承 Host BaseEntity，避免假定 legacy 的审计列结构。 */
@Entity('phoenix_function')
export class PfdFunctionEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 500 })
  functionName: string;

  @Index()
  @Column({ length: 200 })
  competitor: string;

  @Column({ type: 'text', nullable: true })
  competitorMore?: string;

  @Index()
  @Column({ type: 'int' })
  targetYear: number;

  @Column({ length: 100, nullable: true })
  phase?: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  personMonths: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  outsourceCost: number;

  @Index()
  @Column({ length: 200 })
  clientGroup: string;

  @Index()
  @Column({ length: 200 })
  tag: string;

  @Index()
  @Column({ length: 200 })
  developGroup: string;

  @Column({ type: 'int', default: 0 })
  fatherFunctionId: number;

  @Column({ length: 500, nullable: true })
  fatherFunctionName?: string;

  @Column({ type: 'jsonb', nullable: true })
  attributes?: Record<string, unknown>;

  @Column({ type: 'text', nullable: true })
  remark?: string;

  @Column({ type: 'text', nullable: true })
  requirementDetail?: string;

  @Column({ type: 'int', default: 0 })
  adoptedEvaluationId: number;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt?: Date;
}
