import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataController } from './data.controller';
import { DataService } from './data.service';
import { ConfigController } from './config.controller';
import { ConfigService } from './config.service';
import { ExcelModule } from '../excel/excel.module';
import { ActionModule } from '../action/action.module';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { FunctionEntity } from '../database/entities/function.entity';
import { ConfigEntity } from '../database/entities/config.entity';
import { PlanScheduleEntity } from '../database/entities/plan-schedule.entity';
import { PlanScheduleConfigEntity } from '../database/entities/plan-schedule-config.entity';
import { PlanScheduleChangeLogEntity } from '../database/entities/plan-schedule-change-log.entity';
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
    TypeOrmModule.forFeature([FunctionEntity, ConfigEntity, PlanScheduleEntity, PlanScheduleConfigEntity, PlanScheduleChangeLogEntity]),
  ],
  controllers: [DataController, ConfigController],
  providers: [DataService, ConfigService],
  exports: [DataService], // 导出 DataService 供 ExcelModule 使用
})
export class DataModule {}

