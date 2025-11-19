import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class AuthService {
  constructor(private configService: ConfigService) {}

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
   * 验证重置密码（用于数据重置操作）
   * 条件：
   * 1. .env文件的修改日期在6小时内
   * 2. ADMIN_RESET_PASSWORD不为空
   * 3. 客户端传入的密码与ADMIN_RESET_PASSWORD相同
   */
  validateResetPassword(password: string): boolean {
    const resetPassword = this.configService.get<string>('ADMIN_RESET_PASSWORD');
    
    // 检查密码是否为空
    if (!resetPassword || resetPassword.trim() === '') {
      return false;
    }

    // 检查密码是否匹配
    if (password !== resetPassword) {
      return false;
    }

    // 检查.env文件的修改时间（6小时内）
    const envPath = this.getEnvFilePath();
    if (!envPath || !fs.existsSync(envPath)) {
      return false;
    }

    try {
      const stats = fs.statSync(envPath);
      const now = Date.now();
      const modifiedTime = stats.mtimeMs;
      const sixHoursInMs = 6 * 60 * 60 * 1000; // 6小时 = 6 * 60 * 60 * 1000 毫秒
      
      // 检查文件修改时间是否在6小时内
      if (now - modifiedTime > sixHoursInMs) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('检查.env文件修改时间失败:', error);
      return false;
    }
  }

  /**
   * 获取.env文件路径（仅查找 backend/.env）
   */
  private getEnvFilePath(): string | null {
    // __dirname 在编译后可能是 backend/dist/auth/ 或 backend/src/auth/
    // 从 __dirname 向上两级，找到 backend 目录
    const backendDir = path.join(__dirname, '../..');
    const envPath = path.join(backendDir, '.env');
    
    if (fs.existsSync(envPath)) {
      return envPath;
    }

    // 如果上述方法找不到，尝试从 process.cwd() 查找
    const cwd = process.cwd();
    
    // 如果当前工作目录是 backend，直接查找 .env
    if (path.basename(cwd) === 'backend') {
      const envPath = path.join(cwd, '.env');
      if (fs.existsSync(envPath)) {
        return envPath;
      }
    }
    
    // 如果当前工作目录是项目根目录，查找 backend/.env
    const backendEnvPath = path.join(cwd, 'backend', '.env');
    if (fs.existsSync(backendEnvPath)) {
      return backendEnvPath;
    }

    return null;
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

