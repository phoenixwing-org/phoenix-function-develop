import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from '../database/entities/user.entity';
import * as bcrypt from 'bcrypt';

export interface CreateUserDto {
  username: string;
  realName: string;
  password?: string;
  role?: string;
  status?: string;
}

export interface UpdateUserDto {
  realName?: string;
  role?: string;
  status?: string;
  password?: string;
}

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  /**
   * 根据用户名查找用户
   */
  async findByUsername(username: string): Promise<UserEntity | null> {
    return await this.userRepository.findOne({
      where: { username },
    });
  }

  /**
   * 根据ID查找用户
   */
  async findById(id: number): Promise<UserEntity | null> {
    return await this.userRepository.findOne({
      where: { id },
    });
  }

  /**
   * 根据飞书用户ID查找用户
   */
  async findByFeishuUserId(feishuUserId: string): Promise<UserEntity | null> {
    return await this.userRepository.findOne({
      where: { feishuUserId },
    });
  }

  /**
   * 根据飞书OpenID查找用户
   */
  async findByFeishuOpenId(feishuOpenId: string): Promise<UserEntity | null> {
    return await this.userRepository.findOne({
      where: { feishuOpenId },
    });
  }

  /**
   * 创建用户
   */
  async createUser(dto: CreateUserDto): Promise<UserEntity> {
    // 检查用户名是否已存在
    const existingUser = await this.findByUsername(dto.username);
    if (existingUser) {
      throw new BadRequestException('用户名已存在');
    }

    const user = new UserEntity();
    user.username = dto.username;
    user.realName = dto.realName;
    user.role = dto.role || 'pending';
    user.status = dto.status || 'pending';

    // 如果有密码，加密存储
    if (dto.password) {
      user.password = await this.hashPassword(dto.password);
    }

    return await this.userRepository.save(user);
  }

  /**
   * 创建飞书用户（首次登录）
   */
  async createFeishuUser(
    feishuUserId: string,
    feishuOpenId: string,
    realName: string,
  ): Promise<UserEntity> {
    // 检查飞书用户是否已存在
    const existingUser = await this.findByFeishuUserId(feishuUserId);
    if (existingUser) {
      return existingUser;
    }

    // 生成用户名（使用飞书用户ID或OpenID）
    const username = `feishu_${feishuUserId}`;

    const user = new UserEntity();
    user.username = username;
    user.realName = realName;
    user.feishuUserId = feishuUserId;
    user.feishuOpenId = feishuOpenId;
    user.role = 'pending';
    user.status = 'pending';

    return await this.userRepository.save(user);
  }

  /**
   * 更新用户
   */
  async updateUser(id: number, dto: UpdateUserDto): Promise<UserEntity> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    if (dto.realName !== undefined) {
      user.realName = dto.realName;
    }
    if (dto.role !== undefined) {
      user.role = dto.role;
    }
    if (dto.status !== undefined) {
      user.status = dto.status;
    }
    if (dto.password !== undefined) {
      user.password = await this.hashPassword(dto.password);
    }

    return await this.userRepository.save(user);
  }

  /**
   * 审批用户（待审批 → 激活）
   */
  async approveUser(id: number, role: string): Promise<UserEntity> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    if (user.status !== 'pending') {
      throw new BadRequestException('只能审批待审批状态的用户');
    }

    user.status = 'active';
    user.role = role;

    return await this.userRepository.save(user);
  }

  /**
   * 获取所有用户列表
   */
  async findAll(): Promise<UserEntity[]> {
    return await this.userRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * 删除用户（将状态改为 deleted）
   */
  async deleteUser(id: number): Promise<void> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 将状态改为 deleted，而不是软删除
    user.status = 'deleted';
    await this.userRepository.save(user);
  }

  /**
   * 验证密码
   */
  async validatePassword(user: UserEntity, password: string): Promise<boolean> {
    if (!user.password) {
      return false;
    }
    return await bcrypt.compare(password, user.password);
  }

  /**
   * 加密密码
   */
  private async hashPassword(password: string): Promise<string> {
    const saltRounds = 10;
    return await bcrypt.hash(password, saltRounds);
  }
}

