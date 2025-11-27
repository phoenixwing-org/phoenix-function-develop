import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like, In, IsNull } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { ExcelService } from '../excel/excel.service';
import { FunctionEntity } from '../database/entities/function.entity';
import { PlanScheduleEntity } from '../database/entities/plan-schedule.entity';
// 已迁移到 phoenix_config 和 phoenix_actions 表，保留导入以保持向后兼容
// import { PlanScheduleConfigEntity } from '../database/entities/plan-schedule-config.entity';
// import { PlanScheduleChangeLogEntity } from '../database/entities/plan-schedule-change-log.entity';
import { ActionService } from '../action/action.service';
import { ActionEntity } from '../database/entities/action.entity';
import { ConfigEntity } from '../database/entities/config.entity';
import { LoggerService } from '../common/logger.service';

@Injectable()
export class DataService {
  private useDatabase: boolean = false;

  constructor(
    @Inject(forwardRef(() => ExcelService))
    private readonly excelService: ExcelService,
    @InjectRepository(FunctionEntity)
    private readonly functionRepository: Repository<FunctionEntity>,
    @InjectRepository(PlanScheduleEntity)
    private readonly planScheduleRepository: Repository<PlanScheduleEntity>,
    // 已迁移到 phoenix_config 和 phoenix_actions 表，不再使用这些 Repository
    // @InjectRepository(PlanScheduleConfigEntity)
    // private readonly planScheduleConfigRepository: Repository<PlanScheduleConfigEntity>,
    // @InjectRepository(PlanScheduleChangeLogEntity)
    // private readonly planScheduleChangeLogRepository: Repository<PlanScheduleChangeLogEntity>,
    @InjectRepository(ConfigEntity)
    private readonly configRepository: Repository<ConfigEntity>,
    private readonly actionService: ActionService,
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {
    // 检查数据库连接是否可用
    this.checkDatabaseConnection();
  }

  /**
   * 日志输出（使用公共日志服务）
   */
  private log(...args: any[]): void {
    this.logger.log(...args);
  }

  /**
   * 错误日志输出（使用公共日志服务）
   */
  private logError(...args: any[]): void {
    this.logger.error(...args);
  }

  /**
   * 警告日志输出（使用公共日志服务）
   */
  private logWarn(...args: any[]): void {
    this.logger.warn(...args);
  }

  /**
   * 检查数据库连接是否可用
   */
  private async checkDatabaseConnection() {
    try {
      await this.functionRepository.query('SELECT 1');
      this.useDatabase = true;
      this.log('✅ 数据库连接成功');
      return true;
    } catch (error: any) {
      this.useDatabase = false;
      this.logError('❌ 数据库连接失败:', error.message);
      return false;
    }
  }

  /**
   * 清理和转换数值类型
   */
  private cleanNumber(value: any, defaultValue: number | null = null): number | null {
    if (value === null || value === undefined || value === '') {
      return defaultValue ?? 0; // 如果 defaultValue 为 null，返回 0
    }
    const num = parseFloat(value.toString());
    return isNaN(num) ? (defaultValue ?? 0) : num; // 如果 defaultValue 为 null，返回 0
  }

  /**
   * 清理和转换整数类型
   */
  private cleanInteger(value: any, defaultValue: number | null = null): number | null {
    if (value === null || value === undefined || value === '') {
      return defaultValue ?? 0; // 如果 defaultValue 为 null，返回 0
    }
    const num = parseInt(value.toString(), 10);
    return isNaN(num) ? (defaultValue ?? 0) : num; // 如果 defaultValue 为 null，返回 0
  }

  /**
   * 清理字符串类型（空字符串转为 null）
   */
  private cleanString(value: any): string | undefined {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }
    const str = value.toString().trim();
    return str === '' ? undefined : str;
  }

  /**
   * 清理 attributes 字段（JSONB）
   * 注意：当传入 null 时，返回 null 以清空数据库字段；传入 undefined 或空字符串时，返回 undefined 表示不更新
   */
  private cleanAttributes(value: any): Record<string, any> | null | undefined {
    // 如果明确传入 null，返回 null 以清空数据库字段
    if (value === null) {
      return null;
    }
    // undefined 或空字符串表示不更新该字段
    if (value === undefined || value === '') {
      return undefined;
    }
    // 如果已经是对象，直接返回
    if (typeof value === 'object' && !Array.isArray(value)) {
      return Object.keys(value).length > 0 ? value : undefined;
    }
    // 如果是字符串，尝试解析
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed === '' || trimmed === '{}') {
        return undefined;
      }
      try {
        const parsed = JSON.parse(trimmed);
        return typeof parsed === 'object' && !Array.isArray(parsed) && Object.keys(parsed).length > 0 ? parsed : undefined;
      } catch (e) {
        this.logWarn('解析 attributes JSON 失败:', value, e);
        return undefined;
      }
    }
    return undefined;
  }

  /**
   * 将前端数据格式转换为 Entity（包含数据清理）
   * @param item 前端数据
   * @param allowId 是否允许设置 id（新建时为 false，导入时为 true）
   */
  private convertToEntity(item: any, allowId: boolean = false): Partial<FunctionEntity> {
    // 处理 id：只有在允许的情况下才设置 id
    let id: number | undefined = undefined;
    if (allowId && item.id !== null && item.id !== undefined && item.id !== '') {
      const parsedId = parseInt(item.id.toString(), 10);
      if (!isNaN(parsedId) && parsedId > 0) {
        id = parsedId;
      }
    }
    
    const entity: Partial<FunctionEntity> = {
      functionName: item.function || '',
      competitor: item.competitor || '',
      competitorMore: this.cleanString(item.competitorMore),
      targetYear: this.cleanInteger(item.targetYear, new Date().getFullYear()) || new Date().getFullYear(),
      phase: this.cleanString(item.phase),
      personMonths: this.cleanNumber(item.personMonths, 0) ?? 0, // 人月数：空值默认为 0，确保非 null
      outsourceCost: this.cleanNumber(item.outsourceCost, 0) ?? 0, // 外包费用：空值默认为 0，确保非 null
      clientGroup: item.clientGroup || '',
      tag: item.tag || '',
      developGroup: item.developGroup || '',
      fatherFunctionId: this.cleanInteger(item.fatherFunctionId, 0) ?? 0, // 父功能ID：空值默认为 0，确保非 null
      fatherFunctionName: this.cleanString(item.fatherFunction),
      attributes: this.cleanAttributes(item.attributes),
      remark: this.cleanString(item.remark) || '',
      requirementDetail: this.cleanString(item.requirementDetail) || '',
      adoptedEvaluationId: this.cleanInteger(item.adoptedEvaluationId, 0) ?? 0, // 0 表示未采纳，确保非 null
    };
    
    // 只有在 id 存在时才添加到 entity
    if (id !== undefined) {
      entity.id = id;
    }
    
    return entity;
  }

  /**
   * 将 Entity 转换为前端数据格式
   */
  private convertToFrontendFormat(entity: FunctionEntity): any {
    return {
      id: entity.id,
      function: entity.functionName,
      competitor: entity.competitor,
      competitorMore: entity.competitorMore,
      targetYear: entity.targetYear,
      phase: entity.phase,
      personMonths: entity.personMonths !== null && entity.personMonths !== undefined ? parseFloat(entity.personMonths.toString()) : 0,
      outsourceCost: entity.outsourceCost !== null && entity.outsourceCost !== undefined ? parseFloat(entity.outsourceCost.toString()) : 0,
      clientGroup: entity.clientGroup,
      tag: entity.tag,
      developGroup: entity.developGroup,
      fatherFunctionId: entity.fatherFunctionId,
      fatherFunction: entity.fatherFunctionName,
      attributes: entity.attributes || {},
      remark: entity.remark || '',
      requirementDetail: entity.requirementDetail || '',
      adoptedEvaluationId: entity.adoptedEvaluationId ?? 0, // 0 表示未采纳
      deletedAt: entity.deletedAt ? entity.deletedAt.toISOString() : null, // 添加 deletedAt 字段
    };
  }

  /**
   * 格式化日期字段为 YYYY-MM-DD 格式
   */
  private formatDateField(dateValue: any): string | null {
    if (!dateValue) {
      return null;
    }
    
    // 如果是Date对象
    if (dateValue instanceof Date) {
      return dateValue.toISOString().split('T')[0];
    }
    
    // 如果是字符串，尝试解析
    if (typeof dateValue === 'string') {
      // 如果已经是YYYY-MM-DD格式，直接返回
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        return dateValue;
      }
      // 尝试解析为Date对象
      try {
        const date = new Date(dateValue);
        if (!isNaN(date.getTime())) {
          return date.toISOString().split('T')[0];
        }
      } catch {
        // 解析失败，返回null
      }
    }
    
    return null;
  }

  private getDataDir(): string {
    // 保存到 backend/data 目录
    if (process.env.NODE_ENV === 'production') {
      return path.join(__dirname, '../../data');
    }
    const cwd = process.cwd();
    if (path.basename(cwd) === 'backend') {
      return path.join(cwd, 'data');
    }
    return path.join(cwd, 'backend/data');
  }

  private get jsonPath(): string {
    return path.join(this.getDataDir(), 'functions.json');
  }

  /**
   * 从数据库读取所有数据
   * 返回所有数据，包括已删除的（前端会过滤显示）
   */
  async getJsonData(): Promise<any[]> {
    // 重新检查数据库连接状态
    await this.checkDatabaseConnection();
    
    if (!this.useDatabase) {
      throw new Error('数据库未连接，无法读取数据。请检查数据库配置和连接状态。');
    }

    try {
      // 返回所有数据，包括已删除的
      // 使用select明确指定要查询的字段，避免查询不存在的列导致错误
      const entities = await this.functionRepository.find({
        order: { id: 'ASC' },
        // 不指定select，让TypeORM自动处理，如果列不存在会返回undefined
      });
      this.log(`[getJsonData] 从数据库查询到 ${entities.length} 条记录`);
      return entities.map(e => {
        try {
          return {
            ...this.convertToFrontendFormat(e),
            deletedAt: e.deletedAt ? e.deletedAt.toISOString() : null, // 添加 deletedAt 字段
          };
        } catch (convertError) {
          this.logError(`转换数据失败 (ID: ${e.id}):`, convertError);
          // 如果转换失败，返回基本数据
          const basicData = this.convertToFrontendFormat(e);
          return {
            ...basicData,
            deletedAt: e.deletedAt ? e.deletedAt.toISOString() : null,
          };
        }
      });
    } catch (error) {
      this.logError('从数据库读取失败:', error);
      // 输出详细错误信息以便调试
      if (error instanceof Error) {
        this.logError('错误详情:', error.stack);
      }
      throw new Error(`数据库读取失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  /**
   * 获取列表数据（支持分页、排序、筛选）
   */
  async getListData(params: any): Promise<any> {
    // 重新检查数据库连接状态
    await this.checkDatabaseConnection();
    
    if (!this.useDatabase) {
      throw new Error('数据库未连接，无法查询数据。请检查数据库配置和连接状态。');
    }

    try {
      return await this.getListDataFromDatabase(params);
    } catch (error) {
      this.logError('从数据库查询失败:', error);
      throw new Error(`数据库查询失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  /**
   * 从数据库获取列表数据
   */
  private async getListDataFromDatabase(params: any): Promise<any> {
    const where: FindOptionsWhere<FunctionEntity> = { deletedAt: null };
    
    // 构建查询条件
    if (params.clientGroup) {
      where.clientGroup = params.clientGroup;
    }
    if (params.competitor) {
      where.competitor = params.competitor;
    }
    if (params.targetYear) {
      where.targetYear = parseInt(params.targetYear);
    }
    if (params.tag) {
      where.tag = params.tag;
    }
    if (params.developGroup) {
      where.developGroup = params.developGroup;
    }
    
    // 分页
    const page = parseInt(params.page) || 1;
    const pageSize = parseInt(params.pageSize) || 20;
    const skip = (page - 1) * pageSize;

    // 构建查询
    const queryBuilder = this.functionRepository.createQueryBuilder('function')
      .where('function.deletedAt IS NULL');

    // 添加筛选条件
    if (params.clientGroup) {
      queryBuilder.andWhere('function.clientGroup = :clientGroup', { clientGroup: params.clientGroup });
    }
    if (params.competitor) {
      queryBuilder.andWhere('function.competitor = :competitor', { competitor: params.competitor });
    }
    if (params.targetYear) {
      queryBuilder.andWhere('function.targetYear = :targetYear', { targetYear: parseInt(params.targetYear) });
    }
    if (params.tag) {
      queryBuilder.andWhere('function.tag = :tag', { tag: params.tag });
    }
    if (params.developGroup) {
      queryBuilder.andWhere('function.developGroup = :developGroup', { developGroup: params.developGroup });
    }
    if (params.keyword) {
      queryBuilder.andWhere('function.functionName ILIKE :keyword', { keyword: `%${params.keyword}%` });
    }

    // 排序
    if (params.sortBy) {
      const sortOrder = params.sortOrder === 'desc' ? 'DESC' : 'ASC';
      const sortField = params.sortBy === 'function' ? 'functionName' : params.sortBy;
      queryBuilder.orderBy(`function.${sortField}`, sortOrder);
    } else {
      queryBuilder.orderBy('function.id', 'ASC');
    }

    // 获取总数和列表
    const total = await queryBuilder.getCount();
    this.log(`[getListDataFromDatabase] 查询条件:`, params);
    this.log(`[getListDataFromDatabase] 查询总数: ${total}`);
    
    const entities = await queryBuilder
      .skip(skip)
      .take(pageSize)
      .getMany();

    this.log(`[getListDataFromDatabase] 查询到 ${entities.length} 条记录`);
    const list = entities.map(e => this.convertToFrontendFormat(e));

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 获取分组表格数据
   */
  async getTableData(): Promise<any> {
    // 从数据库读取数据
    const data = await this.getJsonData();
    
    const rows = [...new Set(data.map(item => item.clientGroup).filter(Boolean))];
    const columns = [...new Set(data.map(item => item.competitor).filter(Boolean))];
    
    const matrix: Record<string, string[]> = {};
    
    rows.forEach(row => {
      columns.forEach(col => {
        const key = `${row}-${col}`;
        const functions = data
          .filter(item => item.clientGroup === row && item.competitor === col)
          .map(item => item.function)
          .filter(Boolean);
        matrix[key] = functions;
      });
    });
    
    return {
      rows,
      columns,
      matrix,
    };
  }

  /**
   * 保存数据到文件（用于备份，数据主要存储在数据库中）
   * @param data 要保存的数据数组
   * @param format 保存格式：'json' | 'excel' | 'both'
   */
  async saveData(data: any[], format: string): Promise<any> {
    // 保存到备份文件（JSON 或 Excel）
    const dataDir = this.getDataDir();
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    const now = new Date();
    const dateStr = now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');
    
    const result: any = {
      count: data.length,
    };
    
    try {
      if (format === 'json' || format === 'both' || format === 'excel') {
        const fileName = `functions_${dateStr}.json`;
        const jsonPath = path.join(dataDir, fileName);
        fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2), 'utf-8');
        // 返回路径信息
        result.jsonFile = fileName;
        // 计算相对于项目根目录的路径（显示为 backend/data/xxx.json）
        const projectRoot = path.basename(process.cwd()) === 'backend' 
          ? path.join(process.cwd(), '..') 
          : process.cwd();
        const relativePath = path.relative(projectRoot, jsonPath);
        result.jsonPath = relativePath.replace(/\\/g, '/'); // 统一使用 / 分隔符，显示为 backend/data/functions_xxx.json
        result.fullPath = jsonPath; // 完整绝对路径
      }
    } catch (error: any) {
      throw new Error(`保存文件失败: ${error.message}`);
    }
    
    return result;
  }

  /**
   * 保存数据到数据库（批量 upsert，更新/插入模式）
   */
  private async saveDataToDatabase(data: any[]): Promise<any> {
    // 重新检查数据库连接状态
    await this.checkDatabaseConnection();
    
    if (!this.useDatabase) {
      throw new Error('数据库未连接，无法保存。请检查数据库配置和连接状态。');
    }

    this.log(`💾 开始保存 ${data.length} 条数据到数据库（更新/插入模式）...`);

    const results = {
      total: data.length,
      inserted: 0,
      updated: 0,
      errors: [] as string[],
    };

    // 批量处理（每批 100 条）
    const batchSize = 100;
    for (let i = 0; i < data.length; i += batchSize) {
      const batch = data.slice(i, i + batchSize);
      
      for (const item of batch) {
        try {
          // 保存数据时允许 id（用于备份恢复）
          const entityData = this.convertToEntity(item, true);
          
          if (entityData.id) {
            // 检查是否存在
            const existing = await this.functionRepository.findOne({
              where: { id: entityData.id },
            });

            if (existing) {
              // 更新
              await this.functionRepository.update(entityData.id, {
                ...entityData,
                id: undefined, // 更新时不需要 id
              });
              results.updated++;
            } else {
              // 插入（保留原 id）
              // 使用 insert 方法可以保留指定的 id，而不是让数据库自动生成
              const expectedId = entityData.id;
              this.log(`[保存插入] 期望 ID: ${expectedId}, 数据: ${JSON.stringify({ function: entityData.functionName, id: expectedId })}`);
              
              await this.functionRepository.insert(entityData);
              
              // 验证插入后的 id
              const inserted = await this.functionRepository.findOne({
                where: { id: expectedId },
              });
              
              if (inserted) {
                const actualId = inserted.id;
                if (actualId === expectedId) {
                  this.log(`✅ [保存插入] ID 匹配成功: 期望=${expectedId}, 实际=${actualId}`);
                } else {
                  this.logError(`❌ [保存插入] ID 不匹配: 期望=${expectedId}, 实际=${actualId}`);
                }
              } else {
                this.logError(`❌ [保存插入] 插入后未找到记录: 期望 ID=${expectedId}`);
              }
              
              // 更新 PostgreSQL 序列，确保下次自动生成的 id 不会与手动插入的 id 冲突
              // 获取表名（带 schema）
              const tableName = this.functionRepository.metadata.tableName;
              const schemaName = this.functionRepository.metadata.schema || 'public';
              const sequenceName = `${tableName}_id_seq`;
              
              // 更新序列值，使其大于等于当前最大 id
              await this.functionRepository.query(
                `SELECT setval('${schemaName}.${sequenceName}', (SELECT COALESCE(MAX(id), 1) FROM ${schemaName}.${tableName}), true)`
              );
              
              results.inserted++;
            }
          } else {
            // 没有 id，直接插入
            const { id, ...insertData } = entityData;
            await this.functionRepository.save(insertData);
            results.inserted++;
          }
        } catch (error: any) {
          const errorMsg = `ID ${item.id || 'N/A'}: ${error.message}`;
          results.errors.push(errorMsg);
          this.logError(`保存失败 ${errorMsg}`, error);
        }
      }
    }

    this.log(`✅ 保存完成: 总计 ${results.total} 条，新增 ${results.inserted} 条，更新 ${results.updated} 条，错误 ${results.errors.length} 条`);

    return {
      count: results.inserted + results.updated,
      inserted: results.inserted,
      updated: results.updated,
      errors: results.errors,
    };
  }

  /**
   * 从 JSON 文件或数据数组导入数据到数据库（以 id 为基准 upsert，更新/插入模式）
   * @param filename 可选，JSON 文件名
   * @param data 可选，直接传入的数据数组
   */
  async importFromJson(filename?: string, data?: any[]): Promise<any> {
    // 重新检查数据库连接状态
    await this.checkDatabaseConnection();
    
    if (!this.useDatabase) {
      throw new Error('数据库未连接，无法导入。请检查数据库配置和连接状态。');
    }

    // 检查数据库中是否已有数据，如果有数据则不允许导入（防止意外覆盖）
    const existingCount = await this.functionRepository.count();
    if (existingCount > 0) {
      throw new Error(`数据库已有 ${existingCount} 条数据，不允许导入。如需导入，请先清空数据库。`);
    }

    // 获取数据：优先使用直接传入的数据，否则从备份文件读取
    let jsonData: any[];
    if (data && Array.isArray(data)) {
      jsonData = data;
    } else if (filename) {
      // 从备份文件读取（用于数据恢复）
      jsonData = await this.loadSavedFile(filename);
    } else {
      throw new Error('请提供数据数组或文件名。如需导入数据，请先上传文件或提供数据数组。');
    }

    if (!Array.isArray(jsonData)) {
      throw new Error('JSON 数据格式错误，需要数组格式');
    }

    // 验证所有 id：必须存在、大于 0、不重复
    const idSet = new Set<number>();
    const duplicateIds: number[] = [];
    const invalidIds: Array<{ index: number; id: any; reason: string }> = [];

    for (let i = 0; i < jsonData.length; i++) {
      const item = jsonData[i];
      const id = item.id;

      // 检查 id 是否存在
      if (id === null || id === undefined || id === '') {
        invalidIds.push({ index: i + 1, id, reason: 'ID 为空' });
        continue;
      }

      // 转换为数字
      const parsedId = parseInt(id.toString(), 10);
      
      // 检查是否为有效数字
      if (isNaN(parsedId)) {
        invalidIds.push({ index: i + 1, id, reason: 'ID 不是有效数字' });
        continue;
      }

      // 检查是否大于 0
      if (parsedId <= 0) {
        invalidIds.push({ index: i + 1, id: parsedId, reason: 'ID 必须大于 0' });
        continue;
      }

      // 检查是否重复
      if (idSet.has(parsedId)) {
        duplicateIds.push(parsedId);
      } else {
        idSet.add(parsedId);
      }
    }

    // 如果有验证错误，抛出详细错误信息
    if (invalidIds.length > 0 || duplicateIds.length > 0) {
      const errorMessages: string[] = [];
      
      if (invalidIds.length > 0) {
        const invalidDetails = invalidIds.map(inv => `第 ${inv.index} 行: ID=${inv.id} (${inv.reason})`).join('; ');
        errorMessages.push(`无效的 ID: ${invalidDetails}`);
      }
      
      if (duplicateIds.length > 0) {
        const uniqueDuplicates = [...new Set(duplicateIds)];
        errorMessages.push(`重复的 ID: ${uniqueDuplicates.sort((a, b) => a - b).join(', ')}`);
      }
      
      throw new Error(errorMessages.join('; '));
    }

    this.log(`📥 开始导入 ${jsonData.length} 条数据到数据库（更新/插入模式）...`);

    const results = {
      total: jsonData.length,
      inserted: 0,
      updated: 0,
      errors: [] as string[],
    };

    // 批量处理（每批 100 条）
    const batchSize = 100;
    let hasInserted = false; // 标记是否有新插入的记录
    
    for (let i = 0; i < jsonData.length; i += batchSize) {
      const batch = jsonData.slice(i, i + batchSize);
      
      for (const item of batch) {
        try {
          // 导入时允许指定 id
          const entityData = this.convertToEntity(item, true);
          
          // 所有 id 已经在导入前验证过，这里直接使用进行 upsert
          // 检查是否存在
          const existing = await this.functionRepository.findOne({
            where: { id: entityData.id },
          });

          if (existing) {
            // 更新（保留原 id）
            await this.functionRepository.update(entityData.id, {
              ...entityData,
              id: undefined, // 更新时不需要在更新数据中包含 id
            });
            results.updated++;
          } else {
            // 插入（使用 Excel/JSON 中的 id）
            // 使用原生 SQL 插入，确保可以指定 id（TypeORM 的 insert 会忽略 id）
            const expectedId = entityData.id;
            
            try {
              // 在插入前，确保序列值大于等于要插入的 id
              const tableName = this.functionRepository.metadata.tableName;
              const schemaName = this.functionRepository.metadata.schema || 'public';
              const sequenceName = `${tableName}_id_seq`;
              const fullTableName = `${schemaName}.${tableName}`;
              
              // 设置序列值：确保序列值至少等于要插入的 id（如果表中已有更大的 id，则使用更大的值）
              const maxIdResult = await this.functionRepository.query(
                `SELECT COALESCE(MAX(id), 0) as max_id FROM ${schemaName}.${tableName}`
              );
              const maxId = parseInt(maxIdResult[0]?.max_id || '0', 10);
              const sequenceValue = Math.max(maxId, expectedId);
              
              await this.functionRepository.query(
                `SELECT setval('${schemaName}.${sequenceName}', ${sequenceValue}, true)`
              );
              this.log(`[导入插入] ID=${expectedId}, 序列已设置为 ${sequenceValue}`);
              
              // 使用原生 SQL 插入，使用参数化查询防止 SQL 注入
              const columns: string[] = [];
              const paramValues: any[] = [];
              const paramPlaceholders: string[] = [];
              let paramIndex = 1;
              
              // 确保 id 字段在最前面
              if (entityData.id !== undefined) {
                columns.push('"id"');
                paramPlaceholders.push(`$${paramIndex}`);
                paramValues.push(entityData.id);
                paramIndex++;
              }
              
              for (const [key, value] of Object.entries(entityData)) {
                // 跳过 id，因为已经处理过了
                if (key === 'id' || value === undefined) {
                  continue;
                }
                
                columns.push(`"${key}"`);
                if (value === null) {
                  paramPlaceholders.push('NULL');
                } else if (typeof value === 'object' && value !== null) {
                  // JSONB 类型，使用参数化查询
                  paramPlaceholders.push(`$${paramIndex}::jsonb`);
                  paramValues.push(JSON.stringify(value));
                  paramIndex++;
                } else {
                  // 其他类型使用参数化查询
                  paramPlaceholders.push(`$${paramIndex}`);
                  paramValues.push(value);
                  paramIndex++;
                }
              }
              
              const sql = `INSERT INTO ${fullTableName} (${columns.join(', ')}) VALUES (${paramPlaceholders.join(', ')}) RETURNING id`;
              
              const insertResult = await this.functionRepository.query(sql, paramValues);
              
              // 从返回结果中获取实际插入的 id
              const actualId = insertResult[0]?.id;
              
              if (actualId === expectedId) {
                this.log(`✅ [导入插入] ID=${expectedId} 插入成功`);
              } else {
                this.logError(`❌ [导入插入] ID 不匹配: 期望=${expectedId}, 实际=${actualId || '未获取到'}`);
                
                // 验证插入后的 id（查询数据库）
                const inserted = await this.functionRepository.findOne({
                  where: { id: expectedId },
                });
                if (inserted) {
                  this.log(`✅ [导入插入] 查询验证成功: 期望=${expectedId}, 实际=${inserted.id}`);
                } else {
                  this.logError(`❌ [导入插入] 查询验证失败: 期望 ID=${expectedId} 的记录不存在`);
                }
              }
            } catch (insertError: any) {
              this.logError(`❌ [导入插入] 插入失败: ID=${expectedId}, 错误=${insertError.message}`, insertError);
              throw insertError; // 重新抛出以便外层 catch 处理
            }
            
            hasInserted = true;
            results.inserted++;
          }
        } catch (error: any) {
          const errorMsg = `ID ${item.id}: ${error.message}`;
          results.errors.push(errorMsg);
          this.logError(`导入失败 ${errorMsg}`, error);
        }
      }
    }
    
    // 如果有新插入的记录，更新 PostgreSQL 序列，确保下次自动生成的 id 不会与手动插入的 id 冲突
    if (hasInserted) {
      try {
        const tableName = this.functionRepository.metadata.tableName;
        const schemaName = this.functionRepository.metadata.schema || 'public';
        const sequenceName = `${tableName}_id_seq`;
        
        // 更新序列值，使其大于等于当前最大 id
        await this.functionRepository.query(
          `SELECT setval('${schemaName}.${sequenceName}', (SELECT COALESCE(MAX(id), 1) FROM ${schemaName}.${tableName}), true)`
        );
        this.log(`✅ 已更新序列 ${sequenceName} 的值`);
      } catch (error) {
        this.logError('更新序列失败:', error);
        // 不抛出错误，因为数据已经插入成功
      }
    }

    this.log(`✅ 导入完成: 总计 ${results.total} 条，新增 ${results.inserted} 条，更新 ${results.updated} 条，错误 ${results.errors.length} 条`);

    return results;
  }

  /**
   * 读取指定的数据文件
   */
  async loadSavedFile(filename: string): Promise<any[]> {
    const dataDir = this.getDataDir();
    const filePath = path.join(dataDir, filename);
    
    this.log('加载文件，数据目录:', dataDir);
    this.log('文件路径:', filePath);
    this.log('文件是否存在:', fs.existsSync(filePath));
    
    if (!fs.existsSync(filePath)) {
      this.logError('文件不存在:', filePath);
      throw new Error(`文件不存在: ${filename}，路径: ${filePath}`);
    }
    
    if (filename.endsWith('.json')) {
      const data = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(data);
    } else if (filename.endsWith('.xlsx')) {
      // 使用 ExcelService 读取 Excel 文件
      return await this.excelService.readExcelFile(filePath);
    }
    
    throw new Error('不支持的文件格式');
  }

  /**
   * 保存计划排期数据到文件（文件名格式：plan-schedule+时间戳）
   * @param data 计划排期数据对象
   */
  async savePlanSchedule(data: any): Promise<any> {
    const dataDir = this.getDataDir();
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    const now = new Date();
    const dateStr = now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');
    
    const fileName = `plan-schedule${dateStr}.json`;
    const jsonPath = path.join(dataDir, fileName);
    
    try {
      fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2), 'utf-8');
      
      // 计算相对于项目根目录的路径
      const projectRoot = path.basename(process.cwd()) === 'backend' 
        ? path.join(process.cwd(), '..') 
        : process.cwd();
      const relativePath = path.relative(projectRoot, jsonPath);
      
      const fileSize = fs.statSync(jsonPath).size;
      
      return {
        jsonFile: fileName,
        jsonPath: relativePath.replace(/\\/g, '/'), // 统一使用 / 分隔符
        fullPath: jsonPath,
        count: data.plans?.length || 0,
        fileSize: fileSize,
      };
    } catch (error: any) {
      throw new Error(`保存计划排期文件失败: ${error.message}`);
    }
  }

  /**
   * 加载计划排期数据文件
   * @param filename 文件名（可选，不传则加载最新的）
   */
  async loadPlanSchedule(filename?: string): Promise<any | null> {
    const dataDir = this.getDataDir();
    
    if (filename) {
      // 加载指定文件
      const filePath = path.join(dataDir, filename);
      if (!fs.existsSync(filePath)) {
        throw new Error(`文件不存在: ${filename}`);
      }
      const data = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(data);
    } else {
      // 加载最新的 plan-schedule 文件
      if (!fs.existsSync(dataDir)) {
        return null;
      }
      
      const files = fs.readdirSync(dataDir)
        .filter(file => file.startsWith('plan-schedule') && file.endsWith('.json'))
        .sort()
        .reverse(); // 最新的在前
      
      if (files.length === 0) {
        return null;
      }
      
      const latestFile = files[0];
      const filePath = path.join(dataDir, latestFile);
      const data = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(data);
    }
  }

  /**
   * 获取计划排期文件列表
   */
  async getPlanScheduleFiles(): Promise<string[]> {
    const dataDir = this.getDataDir();
    if (!fs.existsSync(dataDir)) {
      return [];
    }
    
    const files = fs.readdirSync(dataDir)
      .filter(file => file.startsWith('plan-schedule') && file.endsWith('.json'))
      .sort()
      .reverse(); // 最新的在前
    
    return files;
  }

  /**
   * 保存计划排期数据到数据库
   * @param data 计划排期数据对象
   */
  async savePlanScheduleToDatabase(data: any): Promise<any> {
    if (!this.useDatabase) {
      throw new Error('数据库未连接，无法保存到数据库');
    }

    try {
      // 开始事务
      const queryRunner = this.functionRepository.manager.connection.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        // 1. 获取所有现有计划（未删除的）
        const existingPlans = await queryRunner.manager.find(PlanScheduleEntity, {
          where: { deletedAt: IsNull() },
        });
        const existingPlanIdMap = new Map<number, PlanScheduleEntity>();
        existingPlans.forEach(plan => {
          existingPlanIdMap.set(plan.planId, plan);
        });

        // 2. 保存计划数据（更新或插入）
        const plans = data.plans || [];
        const planIdsToKeep = new Set<number>();
        const entitiesToSave: PlanScheduleEntity[] = [];
        const entitiesToInsert: PlanScheduleEntity[] = [];

        for (const plan of plans) {
          planIdsToKeep.add(plan.id);
          
          const existingEntity = existingPlanIdMap.get(plan.id);
          
          if (existingEntity) {
            // 更新已有记录
            existingEntity.planName = plan.name;
            existingEntity.startDate = plan.startDate;
            existingEntity.endDate = plan.endDate;
            existingEntity.functionId = plan.functionId;
            existingEntity.functionName = plan.functionName;
            existingEntity.targetYear = plan.targetYear;
            existingEntity.developGroup = plan.developGroup;
            existingEntity.status = plan.status || '未开始';
            existingEntity.progress = plan.progress || 0;
            existingEntity.remark = plan.remark;
            existingEntity.color = plan.color;
            existingEntity.deletedAt = null; // 确保未删除
            entitiesToSave.push(existingEntity);
          } else {
            // 插入新记录
            const planEntity = new PlanScheduleEntity();
            planEntity.planId = plan.id;
            planEntity.planName = plan.name;
            planEntity.startDate = plan.startDate;
            planEntity.endDate = plan.endDate;
            planEntity.functionId = plan.functionId;
            planEntity.functionName = plan.functionName;
            planEntity.targetYear = plan.targetYear;
            planEntity.developGroup = plan.developGroup;
            planEntity.status = plan.status || '未开始';
            planEntity.progress = plan.progress || 0;
            planEntity.remark = plan.remark;
            planEntity.color = plan.color;
            planEntity.deletedAt = null;
            entitiesToInsert.push(planEntity);
          }
        }

        // 批量更新已有记录
        if (entitiesToSave.length > 0) {
          await queryRunner.manager.save(PlanScheduleEntity, entitiesToSave);
        }

        // 批量插入新记录
        if (entitiesToInsert.length > 0) {
          await queryRunner.manager.save(PlanScheduleEntity, entitiesToInsert);
        }

        // 3. 软删除不在新数据中的计划
        const plansToDelete = existingPlans.filter(plan => !planIdsToKeep.has(plan.planId));
        if (plansToDelete.length > 0) {
          for (const planToDelete of plansToDelete) {
            planToDelete.deletedAt = new Date();
            await queryRunner.manager.save(PlanScheduleEntity, planToDelete);
          }
        }

        // 3. 保存配置数据到 phoenix_config 表（更新或插入）
        const configKey = 'planSchedule';
        let configEntity = await queryRunner.manager.findOne(ConfigEntity, {
          where: { configKey },
        });

        if (!configEntity) {
          configEntity = new ConfigEntity();
          configEntity.configKey = configKey;
          configEntity.description = '计划排期模块配置';
        }

        configEntity.configValue = {
          lastPlanId: data.lastPlanId || 0,
          currentYear: data.currentYear || 2026,
          leftColumnWidth: data.leftColumnWidth || 200,
          viewMode: data.viewMode || 'timeline',
          tableWidth: data.tableWidth || 1000,
        };

        await queryRunner.manager.save(ConfigEntity, configEntity);

        // 提交事务
        await queryRunner.commitTransaction();

        return {
          count: plans.length,
          lastPlanId: configEntity.configValue.lastPlanId,
          currentYear: configEntity.configValue.currentYear,
        };
      } catch (error) {
        // 回滚事务
        await queryRunner.rollbackTransaction();
        throw error;
      } finally {
        // 释放连接
        await queryRunner.release();
      }
    } catch (error: any) {
      throw new Error(`保存计划排期数据到数据库失败: ${error.message}`);
    }
  }

  /**
   * 从数据库加载计划排期数据
   */
  async loadPlanScheduleFromDatabase(): Promise<any | null> {
    if (!this.useDatabase) {
      return null;
    }

    try {
      // 1. 加载计划数据（排除已删除的）
      const planEntities = await this.planScheduleRepository.find({
        where: { deletedAt: IsNull() },
        order: { planId: 'ASC' },
      });

      // 2. 从 phoenix_config 表加载配置数据
      const configKey = 'planSchedule';
      const configEntity = await this.configRepository.findOne({
        where: { configKey },
      });

      if (!configEntity && planEntities.length === 0) {
        return null;
      }

      // 3. 转换为前端格式
      const plans = planEntities.map(entity => ({
        id: entity.planId,
        name: entity.planName,
        startDate: entity.startDate,
        endDate: entity.endDate,
        functionId: entity.functionId,
        functionName: entity.functionName,
        targetYear: entity.targetYear,
        developGroup: entity.developGroup,
        status: entity.status || '未开始',
        progress: entity.progress || 0,
        remark: entity.remark,
        color: entity.color,
        createdAt: entity.createdAt?.toISOString(),
        updatedAt: entity.updatedAt?.toISOString(),
      }));

      // 从 configValue 中读取配置
      const configValue = configEntity?.configValue || {};
      
      return {
        plans,
        lastPlanId: configValue.lastPlanId || 0,
        currentYear: configValue.currentYear || 2026,
        leftColumnWidth: configValue.leftColumnWidth || 200,
        viewMode: configValue.viewMode || 'timeline',
        tableWidth: configValue.tableWidth || 1000,
      };
    } catch (error: any) {
      throw new Error(`从数据库加载计划排期数据失败: ${error.message}`);
    }
  }

  /**
   * 保存变更日志到数据库
   * @param logs 变更日志数组
   * @param changeUser 变更人
   */
  async saveChangeLogs(logs: any[], changeUser?: string): Promise<any> {
    if (!this.useDatabase) {
      throw new Error('数据库未连接，无法保存变更日志');
    }

    try {
      let savedCount = 0;

      for (const log of logs) {
        try {
          // 将变更日志转换为 phoenix_actions 表的格式
          const changes: Record<string, [any | null, any | null]> = {};
          
          for (const change of log.changes || []) {
            changes[change.field] = [change.oldValue, change.newValue];
          }

          // 使用 actionService 记录操作日志
          await this.actionService.logAction({
            module: 'planSchedule',
            targetId: log.planId,
            actionType: log.tag === '新增' ? 'create' : 
                       log.tag === '删除' ? 'delete' : 'edit',
            changes,
            author: changeUser || '未知用户',
            description: `${log.tag}计划：${log.planName || '未命名计划'}`,
          });

          savedCount++;
        } catch (error: any) {
          this.logError(`保存计划 ${log.planId} 变更日志失败:`, error);
          // 继续处理其他日志，不中断整个流程
        }
      }

      return {
        count: savedCount,
      };
    } catch (error: any) {
      throw new Error(`保存变更日志到数据库失败: ${error.message}`);
    }
  }

  /**
   * 获取变更日志
   * @param planId 计划ID（可选，不传则获取所有）
   */
  async getChangeLogs(planId?: number): Promise<any[]> {
    if (!this.useDatabase) {
      return [];
    }

    try {
      // 使用 actionService 获取操作日志
      let actions: ActionEntity[];
      if (planId) {
        // 如果指定了 planId，获取该计划的日志
        actions = await this.actionService.getActionsByTarget('planSchedule', planId);
      } else {
        // 否则获取所有计划排期模块的日志
        actions = await this.actionService.getActionsByModule('planSchedule');
      }

      // 将 action 格式转换为前端需要的格式
      return actions.map(action => {
        // 将 changes 对象转换为数组格式
        const changesArray: Array<{ field: string; oldValue: any; newValue: any }> = [];
        
        if (action.changes) {
          // 类型断言：changes 是 Record<string, [any | null, any | null]>
          const changes = action.changes as Record<string, [any | null, any | null]>;
          for (const [field, valuePair] of Object.entries(changes)) {
            if (Array.isArray(valuePair) && valuePair.length === 2) {
              const [oldValue, newValue] = valuePair;
              changesArray.push({
                field,
                oldValue,
                newValue
              });
            }
          }
        }

        // 根据 actionType 确定 tag
        let tag: '新增' | '删除' | '变更' = '变更';
        if (action.actionType === 'create') {
          tag = '新增';
        } else if (action.actionType === 'delete') {
          tag = '删除';
        }

        return {
          id: action.id,
          planId: action.targetId,
          planName: action.description?.replace(/^(新增|删除|变更)计划：/, '') || '未命名计划',
          changes: changesArray,
          changeUser: action.author,
          tag,
          changeTime: action.createdAt?.toISOString(),
          createdAt: action.createdAt?.toISOString(),
        };
      });
    } catch (error: any) {
      throw new Error(`获取变更日志失败: ${error.message}`);
    }
  }

  /**
   * 标记删除（软删除）
   */
  async deleteFunction(id: number, author?: string): Promise<void> {
    await this.checkDatabaseConnection();
    
    if (!this.useDatabase) {
      throw new Error('数据库未连接，无法删除。请检查数据库配置和连接状态。');
    }

    // 获取删除前的数据用于记录 Action
    const existing = await this.functionRepository.findOne({
      where: { id },
    });
    
    const result = await this.functionRepository.update(id, {
      deletedAt: new Date(),
    });

    if (result.affected === 0) {
      throw new Error(`未找到 ID 为 ${id} 的记录`);
    }

    this.log(`✅ 已标记删除 ID ${id} 的记录`);
    
    // 记录删除 Action
    if (existing) {
      try {
        const frontendData = this.convertToFrontendFormat(existing);
        const changes: Record<string, [any | null, any | null]> = {};
        for (const [key, value] of Object.entries(frontendData)) {
          if (key !== 'id' && key !== 'deletedAt' && value !== null && value !== undefined) {
            changes[key] = [value, null];
          }
        }
        
        await this.actionService.logAction({
          module: 'function',
          targetId: id,
          actionType: 'delete',
          changes,
          author,
          description: `删除功能：${frontendData.function || '未知功能'}`,
        });
      } catch (error) {
        this.logError('记录 Action 失败:', error);
        // 不抛出错误，避免影响主流程
      }
    }
  }

  /**
   * 批量标记删除（软删除）
   */
  async deleteFunctions(ids: number[], author?: string): Promise<void> {
    await this.checkDatabaseConnection();
    
    if (!this.useDatabase) {
      throw new Error('数据库未连接，无法删除。请检查数据库配置和连接状态。');
    }

    if (!ids || ids.length === 0) {
      throw new Error('请提供要删除的记录 ID 列表');
    }

    // 获取删除前的数据用于记录 Action
    const existingList = await this.functionRepository.find({
      where: { id: In(ids) },
    });
    
    const result = await this.functionRepository.update(
      { id: In(ids) },
      { deletedAt: new Date() }
    );

    this.log(`✅ 已标记删除 ${result.affected} 条记录`);
    
    // 记录批量删除 Action
    try {
      for (const existing of existingList) {
        const frontendData = this.convertToFrontendFormat(existing);
        const changes: Record<string, [any | null, any | null]> = {};
        for (const [key, value] of Object.entries(frontendData)) {
          if (key !== 'id' && key !== 'deletedAt' && value !== null && value !== undefined) {
            changes[key] = [value, null];
          }
        }
        
        await this.actionService.logAction({
          module: 'function',
          targetId: existing.id,
          actionType: 'archive',
          changes,
          author,
          description: `批量归档：${frontendData.function || '未知功能'}`,
        });
      }
    } catch (error) {
      console.error('记录 Action 失败:', error);
      // 不抛出错误，避免影响主流程
    }
  }

  /**
   * 创建单个功能数据
   */
  async createFunction(data: any, author?: string): Promise<any> {
    await this.checkDatabaseConnection();
    
    if (!this.useDatabase) {
      throw new Error('数据库未连接，无法创建。请检查数据库配置和连接状态。');
    }

    // 转换为 Entity 格式（新建时不允许设置 id，让数据库自动生成）
    const entityData = this.convertToEntity(data, false);
    
    // 确保没有 id 字段（双重保险）
    delete (entityData as any).id;
    
    // 保存新记录
    const saved = await this.functionRepository.save(entityData);

    this.log(`✅ 已创建新记录，ID: ${saved.id}`);
    
    // 返回前端格式的数据（包含 deletedAt 字段）
    const frontendData = this.convertToFrontendFormat(saved);
    // this.log('创建后返回的前端数据:', frontendData);
    
    // 记录创建 Action
    try {
      const changes: Record<string, [any | null, any | null]> = {};
      for (const [key, value] of Object.entries(frontendData)) {
        if (key !== 'id' && key !== 'deletedAt' && value !== null && value !== undefined) {
          changes[key] = [null, value];
        }
      }
      
      await this.actionService.logAction({
        module: 'function',
        targetId: saved.id,
        actionType: 'create',
        changes,
        author,
        description: `创建功能：${frontendData.function || '未知功能'}`,
      });
    } catch (error) {
      console.error('记录 Action 失败:', error);
      // 不抛出错误，避免影响主流程
    }
    
    return frontendData;
  }

  /**
   * 将前端数据部分字段转换为 Entity 格式（只转换传入的字段）
   */
  private convertPartialToEntity(data: any): Partial<FunctionEntity> {
    const updateData: any = {};
    
    // 只处理传入的字段，不设置默认值
    if (data.function !== undefined) {
      updateData.functionName = data.function || '';
    }
    if (data.competitor !== undefined) {
      updateData.competitor = data.competitor || '';
    }
    if (data.competitorMore !== undefined) {
      updateData.competitorMore = this.cleanString(data.competitorMore);
    }
    if (data.targetYear !== undefined) {
      updateData.targetYear = this.cleanInteger(data.targetYear, new Date().getFullYear()) || new Date().getFullYear();
    }
    if (data.phase !== undefined) {
      updateData.phase = this.cleanString(data.phase);
    }
    if (data.personMonths !== undefined) {
      updateData.personMonths = this.cleanNumber(data.personMonths, 0);
    }
    if (data.outsourceCost !== undefined) {
      updateData.outsourceCost = this.cleanNumber(data.outsourceCost, 0);
    }
    if (data.clientGroup !== undefined) {
      updateData.clientGroup = data.clientGroup || '';
    }
    if (data.tag !== undefined) {
      // 允许设置为空字符串来清空标签
      // 如果 tag 是 null、undefined 或空字符串，都转换为空字符串
      const tagValue = (data.tag === null || data.tag === undefined || data.tag === '') ? '' : String(data.tag);
      updateData.tag = tagValue;
      // 标签字段处理（只在启用日志时输出详细信息）
      // this.log(`🏷️ 标签字段: ${JSON.stringify(data.tag)} -> ${JSON.stringify(tagValue)}`);
    }
    if (data.developGroup !== undefined) {
      updateData.developGroup = data.developGroup || '';
    }
    if (data.fatherFunctionId !== undefined) {
      updateData.fatherFunctionId = this.cleanInteger(data.fatherFunctionId, 0);
    }
    if (data.fatherFunction !== undefined) {
      updateData.fatherFunctionName = this.cleanString(data.fatherFunction);
    }
    if (data.attributes !== undefined) {
      // 如果前端明确传递 null，需要清空数据库字段
      if (data.attributes === null) {
        updateData.attributes = null;
      } else {
        updateData.attributes = this.cleanAttributes(data.attributes);
      }
    }
    if (data.remark !== undefined) {
      updateData.remark = this.cleanString(data.remark) || '';
    }
    if (data.requirementDetail !== undefined) {
      updateData.requirementDetail = this.cleanString(data.requirementDetail) || '';
    }
    if (data.adoptedEvaluationId !== undefined) {
      updateData.adoptedEvaluationId = this.cleanInteger(data.adoptedEvaluationId, 0); // 0 表示未采纳
    }
    
    return updateData;
  }

  /**
   * 将Entity字段转换为前端字段格式（用于变更记录）
   */
  private convertPartialToFrontendFormat(entityData: Partial<FunctionEntity>): any {
    const frontendData: any = {};
    
    if (entityData.functionName !== undefined) {
      frontendData.function = entityData.functionName;
    }
    if (entityData.competitor !== undefined) {
      frontendData.competitor = entityData.competitor;
    }
    if (entityData.competitorMore !== undefined) {
      frontendData.competitorMore = entityData.competitorMore;
    }
    if (entityData.targetYear !== undefined) {
      frontendData.targetYear = entityData.targetYear;
    }
    if (entityData.phase !== undefined) {
      frontendData.phase = entityData.phase;
    }
    if (entityData.personMonths !== undefined) {
      frontendData.personMonths = entityData.personMonths !== null && entityData.personMonths !== undefined ? parseFloat(entityData.personMonths.toString()) : 0;
    }
    if (entityData.outsourceCost !== undefined) {
      frontendData.outsourceCost = entityData.outsourceCost !== null && entityData.outsourceCost !== undefined ? parseFloat(entityData.outsourceCost.toString()) : 0;
    }
    if (entityData.clientGroup !== undefined) {
      frontendData.clientGroup = entityData.clientGroup;
    }
    if (entityData.tag !== undefined) {
      frontendData.tag = entityData.tag;
    }
    if (entityData.developGroup !== undefined) {
      frontendData.developGroup = entityData.developGroup;
    }
    if (entityData.fatherFunctionId !== undefined) {
      frontendData.fatherFunctionId = entityData.fatherFunctionId;
    }
    if (entityData.fatherFunctionName !== undefined) {
      frontendData.fatherFunction = entityData.fatherFunctionName;
    }
    if (entityData.attributes !== undefined) {
      frontendData.attributes = entityData.attributes;
    }
    if (entityData.remark !== undefined) {
      frontendData.remark = entityData.remark;
    }
    if (entityData.requirementDetail !== undefined) {
      frontendData.requirementDetail = entityData.requirementDetail;
    }
    if (entityData.adoptedEvaluationId !== undefined) {
      frontendData.adoptedEvaluationId = entityData.adoptedEvaluationId ?? 0; // 0 表示未采纳
    }
    
    return frontendData;
  }

  /**
   * 更新单个功能数据（只更新传入的字段）
   */
  async updateFunction(id: number, data: any, author?: string): Promise<any> {
    await this.checkDatabaseConnection();
    
    if (!this.useDatabase) {
      throw new Error('数据库未连接，无法更新。请检查数据库配置和连接状态。');
    }

    // 只记录关键信息（不输出详细数据）
    this.log(`🔵 updateFunction 调用: id=${id}, author=${author}, data keys=${Object.keys(data).join(', ')}`);

    // 检查记录是否存在
    const existing = await this.functionRepository.findOne({
      where: { id },
    });

    if (!existing) {
      throw new Error(`未找到 ID 为 ${id} 的记录`);
    }

    // 只转换传入的字段（不设置默认值）
    const updateData = this.convertPartialToEntity(data);
    
    // 只记录字段列表，不输出详细数据
    this.log(`🟡 转换后的 updateData keys: ${Object.keys(updateData).join(', ')}`);
    
    // 如果没有要更新的字段，直接返回现有数据
    if (Object.keys(updateData).length === 0) {
      this.log(`⚠️ ID ${id} 没有需要更新的字段`);
      return this.convertToFrontendFormat(existing);
    }
    
    // 检查数据是否一致（在转换后比较）
    const frontendExisting = this.convertToFrontendFormat(existing);
    const frontendUpdateData = this.convertPartialToFrontendFormat(updateData);
    
    // 深度比较函数
    const deepEqual = (a: any, b: any): boolean => {
      // 处理 null 和 undefined
      if (a === null || a === undefined) {
        return b === null || b === undefined || b === '';
      }
      if (b === null || b === undefined) {
        return a === null || a === undefined || a === '';
      }
      
      // 处理空字符串
      if (a === '' && (b === null || b === undefined)) {
        return true;
      }
      if (b === '' && (a === null || a === undefined)) {
        return true;
      }
      
      // 处理数字类型（考虑精度问题）
      if (typeof a === 'number' && typeof b === 'number') {
        return Math.abs(a - b) < 0.0001;
      }
      
      // 处理字符串
      if (typeof a === 'string' && typeof b === 'string') {
        return a.trim() === b.trim();
      }
      
      // 处理布尔值
      if (typeof a === 'boolean' && typeof b === 'boolean') {
        return a === b;
      }
      
      // 处理对象和数组
      if (typeof a === 'object' && typeof b === 'object') {
        const aStr = JSON.stringify(a, Object.keys(a).sort());
        const bStr = JSON.stringify(b, Object.keys(b).sort());
        return aStr === bStr;
      }
      
      // 其他类型直接比较
      return a === b;
    };
    
    // 检查所有要更新的字段是否与现有数据一致
    let allFieldsMatch = true;
    const mismatchedFields: string[] = [];
    
    for (const [frontendKey, newValue] of Object.entries(frontendUpdateData)) {
      const oldValue = frontendExisting[frontendKey];
      if (!deepEqual(oldValue, newValue)) {
        allFieldsMatch = false;
        mismatchedFields.push(frontendKey);
      }
    }
    
    // 如果所有字段都一致，返回提示
    if (allFieldsMatch) {
      this.log(`ℹ️ ID ${id} 所有字段与数据库一致，无需更新 (${Object.keys(frontendUpdateData).join(', ')})`);
      return {
        ...this.convertToFrontendFormat(existing),
        _noChange: true, // 标记为无变更
      };
    }
    
    // 计算变更记录（只记录实际变更的字段）
    // 注意：frontendExisting、frontendUpdateData 和 deepEqual 已在上面定义，这里直接复用
    const changes: Record<string, [any | null, any | null]> = {};
    
    this.log(`🟢 前端现有数据 keys: ${Object.keys(frontendExisting).join(', ')}`);
    this.log(`🟢 前端更新数据 keys: ${Object.keys(frontendUpdateData).join(', ')}`);
    
    // 计算变更记录（只记录实际变更的字段）
    for (const [frontendKey, newValue] of Object.entries(frontendUpdateData)) {
      const oldValue = frontendExisting[frontendKey];
      
      // 只记录实际变更的字段（使用深度比较）
      if (!deepEqual(oldValue, newValue)) {
        changes[frontendKey] = [oldValue ?? null, newValue ?? null];
      }
    }
    
    // 只在有变更时记录统计信息
    if (Object.keys(changes).length > 0) {
      this.log(`🔍 检测到 ${Object.keys(changes).length} 个字段变更: ${Object.keys(changes).join(', ')}`);
    }
    
    // 只更新传入的字段
    // 使用 save 方法而不是 update，确保空字符串能正确保存
    const existingEntity = await this.functionRepository.findOne({ where: { id } });
    if (existingEntity) {
      Object.assign(existingEntity, updateData);
      await this.functionRepository.save(existingEntity);
      this.log(`✅ 已更新 ID ${id} 的记录，更新字段: ${Object.keys(updateData).join(', ')}`);
    } else {
      throw new Error(`未找到 ID 为 ${id} 的记录`);
    }
    
    // 重新查询更新后的数据
    const updated = await this.functionRepository.findOne({
      where: { id },
    });

    if (!updated) {
      throw new Error('更新后无法获取数据');
    }
    
    // 记录 Action（如果有变更）
    if (Object.keys(changes).length > 0) {
      try {
        const frontendUpdated = this.convertToFrontendFormat(updated);
        // 只在启用日志时输出详细变更信息
        // this.log(`📤 准备记录 Action: module=function, targetId=${id}, changes=${JSON.stringify(changes)}`);
        const action = await this.actionService.logAction({
          module: 'function',
          targetId: id,
          actionType: 'edit',
          changes,
          author,
          description: `编辑功能：${frontendUpdated.function || '未知功能'}`,
        });
        this.log(`✅ Action 记录成功: ID=${action.id}`);
      } catch (error) {
        this.logError('❌ 记录 Action 失败:', error);
        // 不抛出错误，避免影响主流程
      }
    } else {
      this.log(`⚠️ 没有检测到变更，跳过 Action 记录`);
    }
    
    // 返回前端格式的数据
    return this.convertToFrontendFormat(updated);
  }
}
