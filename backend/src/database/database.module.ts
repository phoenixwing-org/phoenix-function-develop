import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { FunctionEntity } from './entities/function.entity';
import { ActionEntity } from './entities/action.entity';
import { EvaluationEntity } from './entities/evaluation.entity';
import { ConfigEntity } from './entities/config.entity';
import { PlanEntity } from './entities/plan.entity';
import { UserEntity } from './entities/user.entity';
import { PermissionEntity } from './entities/permission.entity';
import { PermissionGroupEntity } from './entities/permission-group.entity';
import { DatabaseService } from './database.service';
import { DatabaseController } from './database.controller';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get('DB_PORT', 5432),
        username: configService.get('DB_USERNAME', 'phoenix-function-develop'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('DB_NAME', 'phoenix-function-develop'),
        entities: [FunctionEntity, ActionEntity, EvaluationEntity, ConfigEntity, PlanEntity, UserEntity, PermissionEntity, PermissionGroupEntity],
        synchronize: false, // 关闭自动同步，避免创建外键约束（已手动管理表结构）
        logging: false, // 关闭 SQL 查询日志
        // 连接池配置
        extra: {
          max: 10, // 最大连接数
          min: 2, // 最小连接数
        },
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([FunctionEntity, ActionEntity, EvaluationEntity, ConfigEntity, PlanEntity, UserEntity, PermissionEntity, PermissionGroupEntity]),
    AuthModule, // 提供 AuthService、AuthGuard、RolesGuard
    UserModule, // 提供 UserService，满足 AuthGuard 依赖
  ],
  controllers: [DatabaseController],
  providers: [DatabaseService],
  exports: [TypeOrmModule, DatabaseService],
})
export class DatabaseModule {}

