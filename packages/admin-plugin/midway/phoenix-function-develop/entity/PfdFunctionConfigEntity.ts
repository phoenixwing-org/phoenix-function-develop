import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** 只读取 Function 列配置；配置写入仍由后续配置批次决定。 */
@Entity('phoenix_config')
export class PfdFunctionConfigEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100 })
  configKey: string;

  @Column({ type: 'jsonb' })
  configValue: Record<string, unknown>;
}
