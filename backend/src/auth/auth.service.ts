import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { FunctionEntity } from '../database/entities/function.entity';

@Injectable()
export class AuthService {
  constructor(
    private configService: ConfigService,
    @InjectRepository(FunctionEntity)
    private readonly functionRepository: Repository<FunctionEntity>,
  ) {}

  /**
   * 验证登录密码
   * 如果LOGIN_PASSWORD为空，不允许登录
   */
  validatePassword(password: string): boolean {
    const correctPassword = this.configService.get<string>('LOGIN_PASSWORD');
    if (!correctPassword || correctPassword.trim() === '') {
      // 如果密码为空，不允许登录
      return false;
    }
    return password === correctPassword;
  }

  /**
   * 检查是否允许导入数据
   * 条件：
   * 1. CAN_IMPORT_DATA 环境变量必须为 'true'
   * 2. 数据库中不能有数据（防止意外覆盖）
   */
  async canImportData(): Promise<boolean> {
    // 检查环境变量
    const canImport = this.configService.get<string>('CAN_IMPORT_DATA');
    if (canImport !== 'true') {
      return false;
    }

    // 检查数据库中是否已有数据
    try {
      const count = await this.functionRepository.count();
      if (count > 0) {
        console.log(`[canImportData] 数据库已有 ${count} 条数据，不允许导入`);
        return false;
      }
      return true;
    } catch (error) {
      // 如果数据库连接失败，也不允许导入
      console.error('[canImportData] 检查数据库数据失败:', error);
      return false;
    }
  }

  /**
   * 生成简单的token（实际项目中应该使用JWT）
   */
  generateToken(): string {
    // 简单的token生成，实际应该使用JWT
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2);
    return Buffer.from(`${timestamp}-${random}`).toString('base64');
  }
}

