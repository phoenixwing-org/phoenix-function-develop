import { Module, forwardRef } from '@nestjs/common';
import { ExcelController } from './excel.controller';
import { ExcelService } from './excel.service';
import { AuthModule } from '../auth/auth.module';
import { DataModule } from '../data/data.module';

@Module({
  imports: [AuthModule, forwardRef(() => DataModule)],
  controllers: [ExcelController],
  providers: [ExcelService],
  exports: [ExcelService],
})
export class ExcelModule {}

