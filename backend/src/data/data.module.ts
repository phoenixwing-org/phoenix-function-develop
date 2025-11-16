import { Module } from '@nestjs/common';
import { DataController } from './data.controller';
import { DataService } from './data.service';
import { ConfigController } from './config.controller';
import { ConfigService } from './config.service';
import { ExcelModule } from '../excel/excel.module';

@Module({
  imports: [ExcelModule],
  controllers: [DataController, ConfigController],
  providers: [DataService, ConfigService],
})
export class DataModule {}

