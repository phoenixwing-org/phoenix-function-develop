import { Module, Global } from '@nestjs/common';
import { LoggerService } from './logger.service';

/**
 * 公共模块
 * 提供全局可用的服务（如日志服务）
 */
@Global()
@Module({
  providers: [LoggerService],
  exports: [LoggerService],
})
export class CommonModule {}

