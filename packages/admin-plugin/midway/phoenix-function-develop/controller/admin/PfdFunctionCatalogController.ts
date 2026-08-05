import { Body, Fields, Files, Get, Inject, Post, Provide } from '@midwayjs/core';
import { BaseController, CoolController } from '@cool-midway/core';
import { pfdReadSingleUploadedFunctionFile, type PfdUploadedFunctionFile } from '../../domain/PfdFunctionUploadFile';
import { PfdFunctionCatalogService, type PfdFunctionMutationInput } from '../../service/PfdFunctionCatalogService';

@Provide()
@CoolController('/admin/phoenix-function-develop')
export class PfdFunctionCatalogController extends BaseController {
  @Inject()
  pfdFunctionCatalogService: PfdFunctionCatalogService;

  /**
   * URL 与 manifest capability 一一对应：
   * phoenix-function-develop:function:read -> phoenix-function-develop/function/read。
   */
  @Get('/function/read', { summary: '读取软件开发评估功能列表' })
  async read() {
    return this.ok(await this.pfdFunctionCatalogService.readCatalog());
  }

  /** manifest capability: phoenix-function-develop:function:create。 */
  @Post('/function/create', { summary: '创建软件开发评估功能' })
  async create(@Body('data') data: PfdFunctionMutationInput) {
    return this.ok(await this.pfdFunctionCatalogService.createFunction(data));
  }

  /** manifest capability: phoenix-function-develop:function:update。 */
  @Post('/function/update', { summary: '更新软件开发评估功能' })
  async updateFunction(@Body('id') id: number, @Body('data') data: PfdFunctionMutationInput) {
    return this.ok(await this.pfdFunctionCatalogService.updateFunction(Number(id), data));
  }

  /** manifest capability: phoenix-function-develop:function:delete。 */
  @Post('/function/delete', { summary: '软删除一条或多条软件开发评估功能' })
  async deleteFunctions(@Body('ids') ids: number[] = []) {
    return this.ok(await this.pfdFunctionCatalogService.deleteFunctions(ids));
  }

  /** manifest capability: phoenix-function-develop:function:import。 */
  @Post('/function/import', { summary: '预览或向空库导入软件开发评估功能资料' })
  async importFunctions(
    @Body() body: { data?: unknown; mode?: string } = {},
    @Fields() fields: { data?: unknown; mode?: string } = {},
    @Files() files: PfdUploadedFunctionFile[] = [],
  ) {
    const { data, mode } = Object.keys(fields).length > 0 ? fields : body;
    const file = pfdReadSingleUploadedFunctionFile(files);
    if (mode === 'preview') return this.ok(await this.pfdFunctionCatalogService.previewFunctionImport(data, file));
    if (mode !== 'commit') throw new Error('导入操作必须先预览，再明确提交');
    return this.ok(await this.pfdFunctionCatalogService.importFunctions(data, file));
  }

  /** manifest capability: phoenix-function-develop:function:backup:preview。 */
  @Post('/function/backup/preview', { summary: '只读预览 Function 版本化备份包' })
  async previewLegacyFunctionBackup(@Body('data') data: unknown) {
    return this.ok(await this.pfdFunctionCatalogService.previewLegacyFunctionBackup(data));
  }

  /** manifest capability: phoenix-function-develop:function:backup:export。 */
  @Get('/function/backup/export', { summary: '下载 Function functions-only 版本化备份包' })
  async exportLegacyFunctionBackup() {
    return this.ok(await this.pfdFunctionCatalogService.exportLegacyFunctionBackup());
  }

  /** manifest capability: phoenix-function-develop:function:backup:restore。 */
  @Post('/function/backup/restore', { summary: '向空库恢复 Function 版本化备份包' })
  async restoreLegacyFunctionBackup(@Body('data') data: unknown) {
    return this.ok(await this.pfdFunctionCatalogService.restoreLegacyFunctionBackup(data));
  }
}
