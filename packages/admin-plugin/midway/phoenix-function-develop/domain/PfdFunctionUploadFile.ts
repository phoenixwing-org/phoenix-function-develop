import { lstatSync, readFileSync } from 'node:fs';

const PFD_FUNCTION_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

export type PfdUploadedFunctionFile = { data: Buffer | string; filename?: string };
export type PfdFunctionImportFile = { data: Buffer; filename?: string };

function pfdAssertUploadBuffer(data: Buffer): Buffer {
  if (data.length === 0) throw new Error('导入文件不能为空');
  if (data.length > PFD_FUNCTION_UPLOAD_MAX_BYTES) throw new Error('导入文件不得超过 5 MB');
  return data;
}

/**
 * Host multipart 上传会给出 Buffer 或其受控临时文件路径。路径只在 Controller
 * 边界读取，禁止由 Body/Fields 提供；领域运行时始终只接收 Buffer。
 */
export function pfdReadUploadedFunctionFile(file: PfdUploadedFunctionFile | undefined): PfdFunctionImportFile | undefined {
  if (!file) return undefined;
  if (Buffer.isBuffer(file.data)) return { filename: file.filename, data: pfdAssertUploadBuffer(file.data) };
  if (typeof file.data !== 'string' || !file.data) throw new Error('导入临时文件无效');

  let stat;
  try {
    stat = lstatSync(file.data);
  } catch {
    throw new Error('导入临时文件不可读取');
  }
  if (stat.isSymbolicLink() || !stat.isFile()) throw new Error('导入临时文件无效');
  if (stat.size === 0) throw new Error('导入文件不能为空');
  if (stat.size > PFD_FUNCTION_UPLOAD_MAX_BYTES) throw new Error('导入文件不得超过 5 MB');

  try {
    return { filename: file.filename, data: pfdAssertUploadBuffer(readFileSync(file.data)) };
  } catch {
    throw new Error('导入临时文件不可读取');
  }
}

export function pfdReadSingleUploadedFunctionFile(files: readonly PfdUploadedFunctionFile[]): PfdFunctionImportFile | undefined {
  if (files.length > 1) throw new Error('一次只能导入一个文件');
  return pfdReadUploadedFunctionFile(files[0]);
}
