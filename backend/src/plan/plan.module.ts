import { Module } from '@nestjs/common';
import { PlanController } from './plan.controller';
import { FunctionModule } from '../function/function.module';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    FunctionModule, // 提供 FunctionService（已由 FunctionModule 导出）
    AuthModule, // 提供 AuthGuard / RolesGuard
    UserModule, // 提供 UserService（AuthGuard 依赖）
  ],
  controllers: [PlanController],
})
export class PlanModule {}


