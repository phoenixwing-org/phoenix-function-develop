import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ExcelModule } from './excel/excel.module';
import { FunctionModule } from './function/function.module';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { ActionModule } from './action/action.module';
import { EvaluationModule } from './evaluation/evaluation.module';
import { CommonModule } from './common/common.module';
import { UserModule } from './user/user.module';
import { PlanModule } from './plan/plan.module';
import { AppConfigModule } from './config/app-config.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    CommonModule, // 公共模块（提供全局日志服务等）
    DatabaseModule,
    ExcelModule,
    FunctionModule,
    AuthModule,
    ActionModule,
    EvaluationModule,
    UserModule,
    PlanModule,
    AppConfigModule, // 业务配置模块（/api/config）
  ],
})
export class AppModule {}

