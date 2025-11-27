import { Module } from '@nestjs/common';
import { PlanController } from './plan.controller';
import { DataModule } from '../data/data.module';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    DataModule, // 提供 DataService（已由 DataModule 导出）
    AuthModule, // 提供 AuthGuard / RolesGuard
    UserModule, // 提供 UserService（AuthGuard 依赖）
  ],
  controllers: [PlanController],
})
export class PlanModule {}


