import { Module, forwardRef } from '@nestjs/common';
import { ExcelController } from './excel.controller';
import { ExcelService } from './excel.service';
import { AuthModule } from '../auth/auth.module';
import { DataModule } from '../data/data.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    AuthModule, // 提供 AuthService、AuthGuard、RolesGuard
    UserModule, // 提供并导出 UserService，供 AuthGuard 依赖注入
    forwardRef(() => DataModule),
  ],
  controllers: [ExcelController],
  providers: [ExcelService],
  exports: [ExcelService],
})
export class ExcelModule {}

