import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FunctionController } from './function.controller';
import { FunctionService } from './function.service';
import { ExcelModule } from '../excel/excel.module';
import { ActionModule } from '../action/action.module';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { FunctionEntity } from '../database/entities/function.entity';
import { ConfigEntity } from '../database/entities/config.entity';
import { PlanEntity } from '../database/entities/plan.entity';
import { DatabaseModule } from '../database/database.module';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [
    forwardRef(() => ExcelModule),
    DatabaseModule,
    CommonModule, // 导入CommonModule以使用LoggerService
    ActionModule,
    AuthModule, // 导入AuthModule以使用AuthService和AuthGuard
    UserModule, // 导入UserModule以使用UserService（AuthGuard需要）
    // FunctionService 仍然需要访问 ConfigEntity（计划排期相关配置），因此这里保留 ConfigEntity
    TypeOrmModule.forFeature([FunctionEntity, ConfigEntity, PlanEntity]),
  ],
  controllers: [FunctionController],
  providers: [FunctionService],
  exports: [FunctionService], // 导出 FunctionService 供 ExcelModule / PlanModule 使用
})
export class FunctionModule {}

