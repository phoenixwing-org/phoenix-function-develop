import { Body, Get, Inject, Post, Provide } from '@midwayjs/core';
import { BaseController, CoolController } from '@cool-midway/core';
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
}
