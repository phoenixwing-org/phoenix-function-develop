import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActionEntity } from '../database/entities/action.entity';
import { UserEntity } from '../database/entities/user.entity';
import { ActionService } from './action.service';
import { ActionController } from './action.controller';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ActionEntity, UserEntity]),
    AuthModule,
    UserModule,
  ],
  controllers: [ActionController],
  providers: [ActionService],
  exports: [ActionService],
})
export class ActionModule {}
