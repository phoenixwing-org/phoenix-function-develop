import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectConnection } from '@nestjs/typeorm';
import { Connection } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { PHOENIX_TABLE } from './constants';

@Injectable()
export class DatabaseService implements OnModuleInit {
  constructor(
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  async onModuleInit() {
    await this.checkConnection();
  }

  /**
   * 获取 PostgreSQL 连接选项
   */
  private getPostgresOptions() {
    const options = this.connection.options as any;
    return {
      database: options.database || 'unknown',
      host: options.host || 'unknown',
      port: options.port || 'unknown',
    };
  }

  /**
   * 检查数据库连接
   */
  async checkConnection(): Promise<boolean> {
    try {
      if (this.connection.isConnected) {
        const pgOptions = this.getPostgresOptions();
        // console.log('✅ 数据库连接成功');
        // console.log(`📊 数据库: ${pgOptions.database}`);
        // console.log(`🏠 主机: ${pgOptions.host}:${pgOptions.port}`);
        
        // 检查表是否存在
        const tableExists = await this.tableExists(PHOENIX_TABLE.FUNCTIONS);
        
        if (tableExists) {
          // console.log('✅ phoenix_functions 表已存在');
          
          // 检查表记录数
          try {
            const countResult = await this.connection.query(`SELECT COUNT(*) as count FROM ${PHOENIX_TABLE.FUNCTIONS}`);
            const count = parseInt(countResult[0].count);
            // console.log(`📈 当前数据记录数: ${count}`);
          } catch (countError: any) {
            // console.warn('⚠️ 无法获取表记录数:', countError.message);
          }
        } else {
          console.warn(`⚠️ ${PHOENIX_TABLE.FUNCTIONS} 表不存在，请执行初始化脚本`);
        }
        
        return true;
      } else {
        console.error('❌ 数据库未连接');
        return false;
      }
    } catch (error) {
      console.error('❌ 数据库连接检查失败:', error.message);
      return false;
    }
  }

  /**
   * 检查数据库是否存在
   */
  async databaseExists(databaseName?: string): Promise<boolean> {
    try {
      if (!this.connection.isConnected) {
        return false;
      }
      
      // 查询当前连接的数据库
      const result = await this.connection.query(`
        SELECT datname 
        FROM pg_database 
        WHERE datname = current_database()
      `);
      
      return result && result.length > 0;
    } catch (error: any) {
      console.error('检查数据库是否存在失败:', error.message);
      return false;
    }
  }

  /**
   * 获取数据库统计信息
   */
  async getStats(): Promise<any> {
    try {
      // 首先检查连接状态
      if (!this.connection.isConnected) {
        return {
          connected: false,
          tableExists: false,
          error: '数据库连接未建立',
        };
      }

      const pgOptions = this.getPostgresOptions();
      
      // 尝试执行一个简单的查询来验证数据库连接是否真的可用
      let connectionValid = false;
      try {
        await this.connection.query('SELECT 1');
        connectionValid = true;
      } catch (connError: any) {
        // 如果连 SELECT 1 都失败，说明连接有问题
        return {
          connected: false,
          tableExists: false,
          database: pgOptions.database,
          host: `${pgOptions.host}:${pgOptions.port}`,
          error: `数据库连接失败: ${connError.message}`,
        };
      }

      // 检查数据库是否存在
      const dbExists = await this.databaseExists();
      
      // 检查表是否存在（使用更安全的方法）
      let tableExists = false;
      let tableCheckError: string | null = null;
      
      try {
        // 先尝试查询 information_schema（不会因为表不存在而报错）
        const tableCheckResult = await this.connection.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = $1
          ) as exists
        `, [PHOENIX_TABLE.FUNCTIONS]);
        
        tableExists = tableCheckResult && tableCheckResult[0] && 
                     (tableCheckResult[0].exists === true || tableCheckResult[0].exists === 't');
        
        // console.log(`表存在检查结果: ${tableExists}`);
        
      } catch (tableError: any) {
        // 如果查询 information_schema 失败，尝试直接查询表
        console.warn('查询 information_schema 失败，尝试直接查询表:', tableError.message);
        
        try {
          // 直接查询表，如果表不存在会抛出错误
          await this.connection.query(`SELECT 1 FROM ${PHOENIX_TABLE.FUNCTIONS} LIMIT 1`);
          tableExists = true;
          console.log('通过直接查询确认表存在');
        } catch (directError: any) {
          const errorMsg = directError.message || '';
          // 如果错误信息包含 "does not exist"，说明表不存在，但连接是正常的
          if (errorMsg.includes('does not exist') || 
              (errorMsg.includes('relation') && errorMsg.includes('does not exist'))) {
            tableExists = false;
            tableCheckError = `${PHOENIX_TABLE.FUNCTIONS} 表不存在`;
            console.log('确认表不存在');
          } else {
            // 其他错误，可能是权限问题等
            tableCheckError = `检查表时出错: ${errorMsg}`;
            console.error('检查表时出错:', errorMsg);
          }
        }
      }
      
      // 如果表不存在，返回相应状态
      if (!tableExists) {
        return {
          connected: true,
          tableExists: false,
          database: pgOptions.database,
          host: `${pgOptions.host}:${pgOptions.port}`,
          totalRecords: 0,
          message: `数据库已连接，但 ${PHOENIX_TABLE.FUNCTIONS} 表不存在`,
          error: tableCheckError || '表不存在',
        };
      }

      // 表存在，获取记录数
      try {
        const totalCount = await this.connection.query(`SELECT COUNT(*) as count FROM ${PHOENIX_TABLE.FUNCTIONS} WHERE "deletedAt" IS NULL`);
        const total = parseInt(totalCount[0].count);
        
        return {
          connected: true,
          tableExists: true,
          database: pgOptions.database,
          host: `${pgOptions.host}:${pgOptions.port}`,
          totalRecords: total,
          message: `数据库已连接，${PHOENIX_TABLE.FUNCTIONS} 表已存在`,
        };
      } catch (countError: any) {
        // 如果查询记录数失败，可能是权限问题，但表是存在的
        return {
          connected: true,
          tableExists: true,
          database: pgOptions.database,
          host: `${pgOptions.host}:${pgOptions.port}`,
          totalRecords: 0,
          error: `无法获取记录数: ${countError.message}`,
        };
      }
    } catch (error: any) {
      // 其他未知错误
      return {
        connected: false,
        tableExists: false,
        error: error.message || '数据库连接检查失败',
      };
    }
  }

  /**
   * 检查表是否存在
   */
  async tableExists(tableName: string = PHOENIX_TABLE.FUNCTIONS): Promise<boolean> {
    try {
      if (!this.connection.isConnected) {
        console.log('数据库未连接，无法检查表是否存在');
        throw new Error('数据库未连接');
      }
      
      // 方法1: 查询 information_schema（最可靠的方法，不会因为表不存在而报错）
      try {
        const result = await this.connection.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = $1
          ) as exists
        `, [tableName]);
        
        const exists = result && result[0] && (result[0].exists === true || result[0].exists === 't' || result[0].exists === true);
        // console.log(`检查表 ${tableName} 是否存在（通过 information_schema）: ${exists}`);
        
        if (exists) {
          return true;
        }
        
        // 如果 information_schema 返回 false，再尝试直接查询确认
        // 因为某些情况下 information_schema 可能不准确
      } catch (schemaError: any) {
        console.warn('查询 information_schema 时出错:', schemaError.message);
        // 继续尝试方法2
      }
      
      // 方法2: 直接查询表（如果表不存在会抛出错误）
      try {
        await this.connection.query(`SELECT 1 FROM "${tableName}" LIMIT 1`);
        // console.log(`✅ 表 ${tableName} 存在（通过直接查询验证）`);
        return true;
      } catch (directError: any) {
        // 如果表不存在，会抛出 "relation does not exist" 错误
        const errorMsg = directError.message || '';
        if (errorMsg.includes('does not exist') || 
            (errorMsg.includes('relation') && errorMsg.includes('does not exist'))) {
          // console.log(`❌ 表 ${tableName} 不存在（直接查询失败）`);
          return false;
        }
        // 其他错误（如权限问题），抛出异常让调用者处理
        throw directError;
      }
    } catch (error: any) {
      console.error('检查表是否存在失败:', error.message);
      throw error; // 抛出异常，让调用者知道具体错误
    }
  }

  /**
   * 初始化数据库（执行 init.sql）
   */
  async initializeDatabase(): Promise<{ success: boolean; message: string; details?: any }> {
    try {
      if (!this.connection.isConnected) {
        return {
          success: false,
          message: '数据库未连接，无法初始化',
        };
      }

      // 检查表是否已存在
      const tableExists = await this.tableExists(PHOENIX_TABLE.FUNCTIONS);
      if (tableExists) {
        return {
          success: false,
          message: '数据库表已存在，无需初始化',
          details: {
            tableExists: true,
          },
        };
      }

      // 读取 init.sql 文件
      const initSqlPath = path.join(__dirname, '../../database/init.sql');
      
      if (!fs.existsSync(initSqlPath)) {
        return {
          success: false,
          message: `初始化脚本不存在: ${initSqlPath}`,
        };
      }

      const sqlContent = fs.readFileSync(initSqlPath, 'utf-8');
      
      // 移除注释行（以 -- 开头的行）
      const lines = sqlContent.split('\n');
      const cleanedLines = lines
        .map(line => {
          // 移除行内注释（但保留字符串中的 --）
          const commentIndex = line.indexOf('--');
          if (commentIndex >= 0) {
            // 检查是否是字符串中的注释
            const beforeComment = line.substring(0, commentIndex);
            const singleQuotes = (beforeComment.match(/'/g) || []).length;
            const doubleQuotes = (beforeComment.match(/"/g) || []).length;
            // 如果引号数量是偶数，说明注释在字符串外
            if (singleQuotes % 2 === 0 && doubleQuotes % 2 === 0) {
              return line.substring(0, commentIndex).trim();
            }
          }
          return line.trim();
        })
        .filter(line => line.length > 0 && !line.startsWith('--'));
      
      // 重新组合并分割SQL语句（正确处理 $$ 美元引号字符串）
      const cleanedSql = cleanedLines.join('\n');
      const statements: string[] = [];
      let currentStatement = '';
      let inDollarQuote = false;
      let dollarTag = '';
      
      for (let i = 0; i < cleanedSql.length; i++) {
        const char = cleanedSql[i];
        const nextChar = cleanedSql[i + 1];
        
        // 检查是否进入或退出美元引号字符串
        if (char === '$' && nextChar === '$') {
          // 查找美元引号标签（如 $$, $tag$, $function$ 等）
          let tagEnd = i + 2;
          while (tagEnd < cleanedSql.length && cleanedSql[tagEnd] !== '$') {
            tagEnd++;
          }
          
          if (tagEnd < cleanedSql.length && cleanedSql[tagEnd] === '$') {
            const tag = cleanedSql.substring(i, tagEnd + 1);
            
            if (!inDollarQuote) {
              // 进入美元引号字符串
              inDollarQuote = true;
              dollarTag = tag;
              currentStatement += tag;
              i = tagEnd; // 跳过标签
            } else if (tag === dollarTag) {
              // 退出美元引号字符串
              inDollarQuote = false;
              dollarTag = '';
              currentStatement += tag;
              i = tagEnd; // 跳过标签
            } else {
              currentStatement += char;
            }
          } else {
            currentStatement += char;
          }
        } else if (char === ';' && !inDollarQuote) {
          // 在美元引号字符串外遇到分号，结束当前语句
          const trimmed = currentStatement.trim();
          if (trimmed.length > 0) {
            statements.push(trimmed);
          }
          currentStatement = '';
        } else {
          currentStatement += char;
        }
      }
      
      // 添加最后一条语句（如果有）
      const trimmed = currentStatement.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }

      // console.log(`📝 开始执行数据库初始化，共 ${statements.length} 条SQL语句...`);

      const results = {
        executed: 0,
        skipped: 0,
        errors: [] as string[],
      };

      // 执行每条SQL语句
      for (const statement of statements) {
        try {
          if (statement.trim().length === 0) {
            continue;
          }
          
          await this.connection.query(statement);
          results.executed++;
        } catch (error: any) {
          // 忽略某些错误（如表已存在、索引已存在等，因为使用了 IF NOT EXISTS）
          if (error.message.includes('already exists') || 
              error.message.includes('duplicate') ||
              (error.message.includes('relation') && error.message.includes('already exists'))) {
            // console.log(`⚠️ 跳过已存在的对象: ${error.message.substring(0, 100)}`);
            results.skipped++;
            continue;
          }
          
          const errorMsg = `执行SQL失败: ${error.message}`;
          results.errors.push(errorMsg);
          // console.error(errorMsg);
          // console.error('SQL语句:', statement.substring(0, 200));
        }
      }

      // 验证表是否创建成功
      const tableCreated = await this.tableExists('functions');
      
      if (tableCreated) {
        const message = `数据库初始化成功，执行了 ${results.executed} 条SQL语句${results.skipped > 0 ? `，跳过 ${results.skipped} 条已存在的对象` : ''}`;
        // console.log(`✅ ${message}`);
        return {
          success: true,
          message,
          details: {
            executed: results.executed,
            skipped: results.skipped,
            errors: results.errors,
            tableCreated: true,
          },
        };
      } else {
        return {
          success: false,
          message: '数据库初始化失败，表未创建成功',
          details: {
            executed: results.executed,
            skipped: results.skipped,
            errors: results.errors,
            tableCreated: false,
          },
        };
      }
    } catch (error: any) {
      console.error('数据库初始化失败:', error);
      return {
        success: false,
        message: `数据库初始化失败: ${error.message}`,
        details: {
          error: error.message,
        },
      };
    }
  }
}

