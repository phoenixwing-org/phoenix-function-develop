import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { json, urlencoded } from 'express';

async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule, {
      logger: ['error', 'warn', 'log', 'debug', 'verbose'],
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
    console.log(`📡 API 基础路径: http://localhost:${port}/api`);
  } catch (error) {
    console.error('❌ 后端服务启动失败:', error);
    process.exit(1);
  }
}
bootstrap();

