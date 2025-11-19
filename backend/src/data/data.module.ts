import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataController } from './data.controller';
import { DataService } from './data.service';
import { ConfigController } from './config.controller';
import { ConfigService } from './config.service';
import { ExcelModule } from '../excel/excel.module';
import { ActionModule } from '../action/action.module';
import { AuthModule } from '../auth/auth.module';
import { FunctionEntity } from '../database/entities/function.entity';
import { ConfigEntity } from '../database/entities/config.entity';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [
    forwardRef(() => ExcelModule),
    DatabaseModule,
    ActionModule,
    AuthModule, // 导入AuthModule以使用AuthService
    TypeOrmModule.forFeature([FunctionEntity, ConfigEntity]),
  ],
  controllers: [DataController, ConfigController],
  providers: [DataService, ConfigService],
  exports: [DataService], // 导出 DataService 供 ExcelModule 使用
})
export class DataModule {}

