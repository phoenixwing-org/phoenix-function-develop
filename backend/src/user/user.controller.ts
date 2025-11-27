import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { UserService, CreateUserDto, UpdateUserDto } from './user.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserEntity } from '../database/entities/user.entity';

@Controller('api/users')
@UseGuards(AuthGuard) // 所有接口都需要认证
export class UserController {
  constructor(
    private readonly userService: UserService,
  ) {}

  /**
   * 移除用户对象中的敏感字段
   * 确保返回的对象中不包含 password, feishuUserId, feishuOpenId
   */
  private removeSensitiveFields(user: any): any {
    const {
      id,
      username,
      realName,
      role,
      status,
      createdAt,
      updatedAt,
      deletedAt,
    } = user;
    return {
      id,
      username,
      realName,
      role,
      status,
      createdAt,
      updatedAt,
      deletedAt,
    };
  }

  /**
   * 获取当前用户信息
   */
  @Get('me')
  @UseGuards(PermissionGuard)
  @Permissions('users.me')
  async getCurrentUser(@CurrentUser() user: UserEntity) {
    // 去除敏感字段
    const userWithoutSensitive = this.removeSensitiveFields(user);
    return {
      code: 200,
      message: '获取成功',
      data: userWithoutSensitive,
    };
  }

  /**
   * 获取用户列表（管理员）
   */
  @Get()
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin')
  @Permissions('users.list')
  async getUserList() {
    try {
      const users = await this.userService.findAll();
      // 去除敏感字段
      const usersWithoutSensitive = users.map(user => this.removeSensitiveFields(user));
      return {
        code: 200,
        message: '获取成功',
        data: usersWithoutSensitive,
      };
    } catch (error: any) {
      throw new HttpException(
        {
          code: 500,
          message: error.message || '获取用户列表失败',
          data: null,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * 获取用户详情
   */
  @Get(':id')
  async getUserById(@Param('id') id: string) {
    try {
      const userId = parseInt(id);
      const user = await this.userService.findById(userId);
      if (!user) {
        throw new HttpException(
          {
            code: 404,
            message: '用户不存在',
            data: null,
          },
          HttpStatus.NOT_FOUND,
        );
      }
      // 去除敏感字段
      const userWithoutSensitive = this.removeSensitiveFields(user);
      return {
        code: 200,
        message: '获取成功',
        data: userWithoutSensitive,
      };
    } catch (error: any) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        {
          code: 500,
          message: error.message || '获取用户详情失败',
          data: null,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * 创建用户（管理员）
   */
  @Post()
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin')
  @Permissions('users.create')
  async createUser(@Body() dto: CreateUserDto) {
    try {
      const user = await this.userService.createUser(dto);
      // 去除敏感字段
      const userWithoutSensitive = this.removeSensitiveFields(user);
      return {
        code: 200,
        message: '创建成功',
        data: userWithoutSensitive,
      };
    } catch (error: any) {
      throw new HttpException(
        {
          code: 400,
          message: error.message || '创建用户失败',
          data: null,
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * 更新用户（管理员）
   */
  @Put(':id')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin')
  @Permissions('users.update')
  async updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    try {
      const userId = parseInt(id);
      const user = await this.userService.updateUser(userId, dto);
      // 去除敏感字段
      const userWithoutSensitive = this.removeSensitiveFields(user);
      return {
        code: 200,
        message: '更新成功',
        data: userWithoutSensitive,
      };
    } catch (error: any) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        {
          code: 400,
          message: error.message || '更新用户失败',
          data: null,
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * 审批用户（管理员）
   */
  @Put(':id/approve')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin')
  @Permissions('users.approve')
  async approveUser(@Param('id') id: string, @Body() body: { role: string }) {
    try {
      const userId = parseInt(id);
      const user = await this.userService.approveUser(userId, body.role);
      // 去除敏感字段
      const userWithoutSensitive = this.removeSensitiveFields(user);
      return {
        code: 200,
        message: '审批成功',
        data: userWithoutSensitive,
      };
    } catch (error: any) {
      throw new HttpException(
        {
          code: 400,
          message: error.message || '审批用户失败',
          data: null,
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * 重置密码（管理员）
   */
  @Put(':id/reset-password')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin')
  @Permissions('users.resetPassword')
  async resetPassword(@Param('id') id: string, @Body() body: { password: string }) {
    try {
      const userId = parseInt(id);
      await this.userService.updateUser(userId, { password: body.password });
      return {
        code: 200,
        message: '重置密码成功',
        data: null,
      };
    } catch (error: any) {
      throw new HttpException(
        {
          code: 400,
          message: error.message || '重置密码失败',
          data: null,
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * 删除用户（管理员，软删除）
   */
  @Delete(':id')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin')
  @Permissions('users.delete')
  async deleteUser(@Param('id') id: string) {
    try {
      const userId = parseInt(id);
      await this.userService.deleteUser(userId);
      return {
        code: 200,
        message: '删除成功',
        data: null,
      };
    } catch (error: any) {
      throw new HttpException(
        {
          code: 400,
          message: error.message || '删除用户失败',
          data: null,
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}

