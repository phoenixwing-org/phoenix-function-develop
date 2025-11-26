import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { UserService, CreateUserDto, UpdateUserDto } from './user.service';

@Controller('api/users')
export class UserController {
  constructor(
    private readonly userService: UserService,
  ) {}

  /**
   * 获取当前用户信息
   */
  @Get('me')
  async getCurrentUser(@Body() body: { token: string }) {
    try {
      // TODO: 从 token 中解析用户信息
      // 暂时返回示例
      return {
        code: 200,
        message: '获取成功',
        data: null,
      };
    } catch (error: any) {
      throw new HttpException(
        {
          code: 500,
          message: error.message || '获取用户信息失败',
          data: null,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * 获取用户列表（管理员）
   */
  @Get()
  async getUserList() {
    try {
      const users = await this.userService.findAll();
      return {
        code: 200,
        message: '获取成功',
        data: users,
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
      return {
        code: 200,
        message: '获取成功',
        data: user,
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
  async createUser(@Body() dto: CreateUserDto) {
    try {
      const user = await this.userService.createUser(dto);
      // 不返回密码
      const { password, ...userWithoutPassword } = user;
      return {
        code: 200,
        message: '创建成功',
        data: userWithoutPassword,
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
  async updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    try {
      const userId = parseInt(id);
      const user = await this.userService.updateUser(userId, dto);
      // 不返回密码
      const { password, ...userWithoutPassword } = user;
      return {
        code: 200,
        message: '更新成功',
        data: userWithoutPassword,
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
  async approveUser(@Param('id') id: string, @Body() body: { role: string }) {
    try {
      const userId = parseInt(id);
      const user = await this.userService.approveUser(userId, body.role);
      // 不返回密码
      const { password, ...userWithoutPassword } = user;
      return {
        code: 200,
        message: '审批成功',
        data: userWithoutPassword,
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

