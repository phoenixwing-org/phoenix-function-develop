import { Controller, Post, UseInterceptors, UploadedFile, Get, Body, Res, HttpStatus, Inject, forwardRef, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ExcelService } from './excel.service';
import { AuthService } from '../auth/auth.service';
import { FunctionService } from '../function/function.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PermissionGuard } from '../auth/guards/permission.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('api/excel')
@UseGuards(AuthGuard) // 所有接口都需要认证
export class ExcelController {
  constructor(
    private readonly excelService: ExcelService,
    private readonly authService: AuthService,
    @Inject(forwardRef(() => FunctionService))
    private readonly dataService: FunctionService,
  ) {}

  @Get('convert')
  async convert() {
    const data = await this.excelService.convertExcelToJson();
    return {
      code: 200,
      message: '转换成功',
      data: {
        count: data.length,
        file: 'functions.json',
      },
    };
  }

  @Post('import')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以导入
  @Permissions('excel.import')
  @UseInterceptors(FileInterceptor('file'))
  async import(@UploadedFile() file: Express.Multer.File) {
    // 检查是否允许导入数据
    const canImport = await this.authService.canImportData();
    if (!canImport) {
      return {
        code: HttpStatus.FORBIDDEN,
        message: '数据导入功能已禁用或数据库已有数据，请联系管理员',
        data: null,
      };
    }

    try {
      // 读取 Excel 文件数据
      const data = await this.excelService.importExcel(file);
      console.log(`[Excel导入] 从Excel读取到 ${data.length} 条数据`);
      
      // 使用与JSON导入相同的算法导入到数据库
      const result = await this.dataService.importFromJson(undefined, data);
      
      return {
        code: 200,
        message: `导入成功: 总计 ${result.total} 条，新增 ${result.inserted} 条，更新 ${result.updated} 条`,
        data: result,
      };
    } catch (error: any) {
      return {
        code: 500,
        message: error.message || '导入失败',
        data: null,
      };
    }
  }

  @Post('export')
  @UseGuards(RolesGuard, PermissionGuard)
  @Roles('admin', 'editor') // 只有 admin 和 editor 可以导出
  @Permissions('excel.export')
  async export(@Body() body: { data: any[]; columnConfigs?: any[] }, @Res() res: Response) {
    try {
      if (!body.data || !Array.isArray(body.data)) {
        return res.status(400).json({
          code: 400,
          message: '数据格式错误，需要数组格式',
          data: null,
        });
      }

      const buffer = await this.excelService.exportExcel(body.data, body.columnConfigs);
      
      // 生成文件名（格式：功能列表_YYYYMMDD_HHmm.xlsx）
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const filename = `功能列表_${year}${month}${day}_${hours}${minutes}.xlsx`;

      // 设置响应头
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
      res.setHeader('Content-Length', buffer.length);

      // 发送文件
      res.send(buffer);
    } catch (error: any) {
      return res.status(500).json({
        code: 500,
        message: error.message || '导出失败',
        data: null,
      });
    }
  }
}

