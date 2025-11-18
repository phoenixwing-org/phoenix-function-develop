import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ExcelModule } from './excel/excel.module';
import { DataModule } from './data/data.module';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    DatabaseModule,
    ExcelModule,
    DataModule,
    AuthModule,
  ],
})
export class AppModule {}

