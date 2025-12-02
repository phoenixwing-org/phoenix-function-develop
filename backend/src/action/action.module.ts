import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActionEntity } from '../database/entities/action.entity';
import { UserEntity } from '../database/entities/user.entity';
import { ActionService } from './action.service';
import { ActionController } from './action.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ActionEntity, UserEntity])],
  controllers: [ActionController],
  providers: [ActionService],
  exports: [ActionService],
})
export class ActionModule {}

