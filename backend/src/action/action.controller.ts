import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ActionService } from './action.service';
import { ActionEntity } from '../database/entities/action.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { PERMISSIONS } from '../auth/permissions.registry';
import { UserEntity } from '../database/entities/user.entity';

type ActionWithRealName = ActionEntity & { authorRealName?: string };

@Controller('api/actions')
@UseGuards(AuthGuard, PermissionGuard)
export class ActionController {
  constructor(private readonly actionService: ActionService) {}

  /**
   * 记录 Action
   */
  @Post()
  @Permissions(PERMISSIONS.ACTIONS_CREATE.code)
  async createAction(
    @Body() body: {
      module: string;
      targetId: number;
      actionType: string;
      changes: Record<string, [any | null, any | null]>;
      author?: string;
      description?: string;
    },
    @CurrentUser() user: UserEntity,
  ): Promise<{ code: number; data: ActionEntity; message: string }> {
    const action = await this.actionService.logAction({
      ...body,
      author: user.username,
    });
    return {
      code: 200,
      data: action,
      message: '创建成功',
    };
  }

  /**
   * 查询 Action（根据模块和目标ID）
   */
  @Get()
  @Permissions(PERMISSIONS.ACTIONS_VIEW.code)
  async getActions(
    @Query('module') module: string,
    @Query('targetId', ParseIntPipe) targetId?: number,
    @Query('actionType') actionType?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('author') author?: string,
  ): Promise<{ code: number; data: ActionWithRealName[]; message: string }> {
    let actions: ActionWithRealName[];

    if (module && targetId) {
      // 查询特定目标的 action
      actions = await this.actionService.getActionsByTarget(module, targetId);
    } else if (module) {
      // 查询模块的所有 action（带筛选）
      actions = await this.actionService.getActionsByModule(module, {
        actionType,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        author,
      });
    } else {
      actions = [];
    }

    return {
      code: 200,
      data: actions,
      message: '查询成功',
    };
  }

  /**
   * 根据 ID 获取 Action
   */
  @Get(':id')
  @Permissions(PERMISSIONS.ACTIONS_VIEW.code)
  async getActionById(@Param('id', ParseIntPipe) id: number): Promise<{ code: number; data: ActionWithRealName | null; message: string }> {
    const action = await this.actionService.getActionById(id);
    return {
      code: 200,
      data: action,
      message: '查询成功',
    };
  }
}
