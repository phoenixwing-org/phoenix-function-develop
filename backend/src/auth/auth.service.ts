import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(private configService: ConfigService) {}

  /**
   * 验证密码
   */
  validatePassword(password: string): boolean {
    const correctPassword = this.configService.get<string>('LOGIN_PASSWORD');
    if (!correctPassword) {
      // 如果没有配置密码，默认使用 'admin'
      return password === 'admin';
    }
    return password === correctPassword;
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

