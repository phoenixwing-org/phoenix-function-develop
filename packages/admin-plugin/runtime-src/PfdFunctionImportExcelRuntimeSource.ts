import { extname } from 'node:path';
import { pfdBuildFunctionImportPreview, type PfdFunctionImportPreview } from '../midway/phoenix-function-develop/domain/PfdFunctionImport';

export type PfdFunctionImportRuntimeFile = {
  data: Buffer;
  filename?: string;
};

const PFD_IMPORT_MAX_BYTES = 5 * 1024 * 1024;

/**
 * 此文件是 Node runtime bundle 的唯一源码入口。构建后 ExcelJS 及其依赖位于
 * `midway/.../runtime/`，Host 不需要也不得安装产品依赖。
 */
export async function pfdBuildFunctionFileImportPreview(file: PfdFunctionImportRuntimeFile): Promise<PfdFunctionImportPreview> {
  if (!file?.data?.length) throw new Error('导入文件不能为空');
  if (file.data.length > PFD_IMPORT_MAX_BYTES) throw new Error('导入文件不得超过 5 MB');
  const extension = extname(file.filename || '').toLowerCase();
  if (extension === '.json') {
    try {
      return pfdBuildFunctionImportPreview(JSON.parse(file.data.toString('utf8')));
    } catch (error) {
      if (error instanceof SyntaxError) throw new Error('JSON 文件格式错误，无法解析');
      throw error;
    }
  }
  if (extension !== '.xlsx') throw new Error('只支持 .json 或 .xlsx 文件');

  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(file.data);
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error('Excel 文件不包含工作表');
  const headerValues = sheet.getRow(1).values as unknown[];
  const headers = headerValues.slice(1).map(header => String(header ?? '').trim());
  if (!headers.includes('id') || !headers.includes('function')) throw new Error('Excel 首行必须包含 id 与 function 列');
  const rows = sheet.getRows(2, Math.max(sheet.rowCount - 1, 0))
    ?.map(row => Object.fromEntries(headers.map((header, index) => [header, row.getCell(index + 1).value ?? undefined])))
    .filter(row => Object.values(row).some(value => value !== undefined && value !== '')) || [];
  return pfdBuildFunctionImportPreview(rows);
}
