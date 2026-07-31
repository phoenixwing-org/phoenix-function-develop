import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * 公共日志服务
 * 支持通过环境变量控制日志输出
 * 
 * 环境变量：
 * - PFD_DEBUG_LOGS: 控制普通日志输出（'true' 或 '1' 时启用）
 * - BACKEND_LOG: 旧配置兼容项；新配置应使用 PFD_DEBUG_LOGS
 * - 默认情况下，error 和 warn 始终输出，log 需要启用
 */
@Injectable()
export class LoggerService {
  private enableLog: boolean = false;

  constructor(private readonly configService: ConfigService) {
    // 读取日志控制环境变量
    const logEnabled = this.configService.get<string>('PFD_DEBUG_LOGS')
      ?? this.configService.get<string>('BACKEND_LOG');
    this.enableLog = ['1', 'true', 'yes', 'on'].includes((logEnabled || '').toLowerCase());
  }

  /**
   * 普通日志输出（受环境变量控制）
   * @param args 日志参数
   */
  log(...args: any[]): void {
    if (this.enableLog) {
      console.log(...args);
    }
  }

  /**
   * 错误日志输出（始终输出）
   * @param args 日志参数
   */
  error(...args: any[]): void {
    console.error(...args);
  }

  /**
   * 警告日志输出（始终输出）
   * @param args 日志参数
   */
  warn(...args: any[]): void {
    console.warn(...args);
  }

  /**
   * 信息日志输出（受环境变量控制）
   * @param args 日志参数
   */
  info(...args: any[]): void {
    if (this.enableLog) {
      console.info(...args);
    }
  }

  /**
   * 调试日志输出（受环境变量控制）
   * @param args 日志参数
   */
  debug(...args: any[]): void {
    if (this.enableLog) {
      console.debug(...args);
    }
  }

  /**
   * 检查日志是否启用
   */
  isLogEnabled(): boolean {
    return this.enableLog;
  }
}
