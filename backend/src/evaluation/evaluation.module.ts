import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EvaluationEntity } from '../database/entities/evaluation.entity';
import { UserEntity } from '../database/entities/user.entity';
import { EvaluationService } from './evaluation.service';
import { EvaluationController } from './evaluation.controller';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([EvaluationEntity, UserEntity]),
    AuthModule, // 提供 AuthService、AuthGuard、RolesGuard
    UserModule, // 提供并导出 UserService，供 AuthGuard 使用
  ],
  controllers: [EvaluationController],
  providers: [EvaluationService],
  exports: [EvaluationService],
})
export class EvaluationModule {}

