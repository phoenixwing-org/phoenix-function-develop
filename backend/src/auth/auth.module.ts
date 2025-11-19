import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { FunctionEntity } from '../database/entities/function.entity';

@Module({
  imports: [TypeOrmModule.forFeature([FunctionEntity])],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService], // 导出AuthService供其他模块使用
})
export class AuthModule {}

