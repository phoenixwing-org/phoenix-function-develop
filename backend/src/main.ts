import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { json, urlencoded } from 'express';

const PfdBackendEnvFile = '.env';

// NestFactory 初始化前读取本地配置，让 PFD_DEBUG_LOGS 同样控制启动阶段日志。
if (existsSync(PfdBackendEnvFile)) {
  process.loadEnvFile(PfdBackendEnvFile);
}

const PfdDetailedLogValues = new Set(['1', 'true', 'yes', 'on']);

function pfdIsDetailedBackendLogEnabled(): boolean {
  const value = process.env.PFD_DEBUG_LOGS ?? process.env.BACKEND_LOG ?? '';
  return PfdDetailedLogValues.has(value.toLowerCase());
}

async function bootstrap() {
  try {
    const pfdDetailedBackendLog = pfdIsDetailedBackendLogEnabled();
    const app = await NestFactory.create(AppModule, {
      // 日常启动只显示异常和警告；排障时与 LoggerService 共用 PFD_DEBUG_LOGS 开关。
      logger: pfdDetailedBackendLog
        ? ['error', 'warn', 'log', 'debug', 'verbose']
        : ['error', 'warn'],
    });
    
    // 增加请求体大小限制（默认100KB，增加到50MB）
    app.use(json({ limit: '50mb' }));
    app.use(urlencoded({ extended: true, limit: '50mb' }));
    
    // 启用 CORS
    app.enableCors({
      origin: true,
      credentials: true,
    });
    
    const configService = app.get(ConfigService);
    const port = configService.get('PORT') || 9201;
    
    await app.listen(port);
    console.log(`✅ 后端服务运行在 http://localhost:${port}`);
    console.log(
      `📡 API 基础路径: http://localhost:${port}/api（详细日志：${pfdDetailedBackendLog ? '开启' : '关闭'}）`,
    );
  } catch (error) {
    console.error('❌ 后端服务启动失败:', error);
    process.exit(1);
  }
}
bootstrap();
