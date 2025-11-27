import { Module, forwardRef } from '@nestjs/common';
import { ExcelController } from './excel.controller';
import { ExcelService } from './excel.service';
import { AuthModule } from '../auth/auth.module';
import { FunctionModule } from '../function/function.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    AuthModule, // 提供 AuthService、AuthGuard、RolesGuard
    UserModule, // 提供并导出 UserService，供 AuthGuard 依赖注入
    forwardRef(() => FunctionModule),
  ],
  controllers: [ExcelController],
  providers: [ExcelService],
  exports: [ExcelService],
})
export class ExcelModule {}

