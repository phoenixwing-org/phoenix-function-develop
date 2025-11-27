import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ExcelModule } from './excel/excel.module';
import { DataModule } from './data/data.module';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { ActionModule } from './action/action.module';
import { EvaluationModule } from './evaluation/evaluation.module';
import { CommonModule } from './common/common.module';
import { UserModule } from './user/user.module';
import { PlanModule } from './plan/plan.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    CommonModule, // 公共模块（提供全局日志服务等）
    DatabaseModule,
    ExcelModule,
    DataModule,
    AuthModule,
    ActionModule,
    EvaluationModule,
    UserModule,
    PlanModule,
  ],
})
export class AppModule {}

