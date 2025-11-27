import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigController } from './config.controller';
import { ConfigService } from './config.service';
import { ConfigEntity } from '../database/entities/config.entity';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';

/**
 * 业务配置模块（对应 /api/config）
 * 注意：为避免与 @nestjs/config 的 ConfigModule 混淆，这里命名为 AppConfigModule
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([ConfigEntity]),
    AuthModule,
    UserModule, // 提供 UserService，满足 AuthGuard 依赖
  ],
  controllers: [ConfigController],
  providers: [ConfigService],
  exports: [ConfigService],
})
export class AppConfigModule {}


