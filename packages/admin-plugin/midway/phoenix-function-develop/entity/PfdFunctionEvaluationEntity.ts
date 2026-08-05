import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * 功能评估是 Function 的独立业务资源。评估人只保存 Host 的稳定用户 ID；
 * 显示名由 Host 身份适配层在后续批次批量解析，不能从旧站复制 username/realName。
 */
@Entity('phoenix_function_evaluation')
export class PfdFunctionEvaluationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: 'int' })
  functionId: number;

  @Index()
  @Column({ type: 'int' })
  evaluatorUserId: number;

  @Index()
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  evaluatedAt: Date;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0 })
  personMonths: number;

  @Column({ type: 'numeric', precision: 15, scale: 2, default: 0 })
  outsourceCost: number;

  @Column({ type: 'text', nullable: true })
  reason?: string;

  @Index()
  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: 'draft' | 'archived';

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;
}
