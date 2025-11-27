import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';
import { PHOENIX_TABLE } from '../constants';

@Entity(PHOENIX_TABLE.USERS)
export class UserEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100, unique: true })
  @Index()
  username: string;

  @Column({ length: 100 })
  realName: string;

  @Column({ length: 50, default: 'pending' })
  @Index()
  role: string; // admin, editor, viewer, pending

  @Column({ length: 50, default: 'pending' })
  @Index()
  status: string; // active, pending, disabled, deleted

  @Column({ length: 255, nullable: true })
  password: string; // 加密存储，普通登录用

  @Column({ length: 100, nullable: true, unique: true })
  @Index()
  feishuUserId: string; // 飞书用户ID

  @Column({ length: 100, nullable: true, unique: true })
  @Index()
  feishuOpenId: string; // 飞书OpenID

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}

