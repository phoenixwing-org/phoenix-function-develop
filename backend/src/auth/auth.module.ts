import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { FunctionEntity } from '../database/entities/function.entity';
import { UserEntity } from '../database/entities/user.entity';
import { PermissionEntity } from '../database/entities/permission.entity';
import { UserService } from '../user/user.service';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { PermissionGuard } from './guards/permission.guard';
import { PermissionSyncService } from './permission-sync.service';
import { PermissionSyncController } from './permission-sync.controller';

@Module({
  imports: [TypeOrmModule.forFeature([FunctionEntity, UserEntity, PermissionEntity])],
  controllers: [AuthController, PermissionSyncController],
  providers: [
    AuthService,
    UserService,
    AuthGuard,
    RolesGuard,
    PermissionGuard,
    PermissionSyncService,
  ],
  exports: [
    AuthService,
    AuthGuard,
    RolesGuard,
    PermissionGuard,
  ], // 导出供其他模块使用
})
export class AuthModule {}
