import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { FunctionEntity } from '../database/entities/function.entity';
import { UserEntity } from '../database/entities/user.entity';
import { UserService } from '../user/user.service';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Module({
  imports: [TypeOrmModule.forFeature([FunctionEntity, UserEntity])],
  controllers: [AuthController],
  providers: [AuthService, UserService, AuthGuard, RolesGuard],
  exports: [AuthService, AuthGuard, RolesGuard], // 导出供其他模块使用
})
export class AuthModule {}

