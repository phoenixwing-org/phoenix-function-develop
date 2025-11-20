import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigEntity } from '../database/entities/config.entity';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ConfigService {
  constructor(
    @InjectRepository(ConfigEntity)
    private readonly configRepository: Repository<ConfigEntity>,
  ) {}

  /**
   * 获取所有配置选项（从数据库读取并合并）
   */
  async getConfig(): Promise<{
    company?: {
      name?: string;
      author?: string;
      owner?: string;
      [key: string]: any;
    };
    panorama?: {
      title?: string;
      subtitle?: string;
      width?: number;
      contrastThreshold?: number;
    };
    clientGroups: string[];
    competitors: string[];
    tags: string[];
    developGroups: string[];
    phases: string[];
    tagIcons: Array<{ tag: string; icon: string }>;
    yearColors: Array<{ year: number | 'before' | 'after'; label: string; color: string }>;
  }> {
    try {
      // 从数据库获取所有配置
      const configs = await this.configRepository.find();
      
      // 将配置数组转换为配置对象
      const configObj: any = {
        clientGroups: [],
        competitors: [],
        tags: [],
        developGroups: [],
        phases: [],
        tagIcons: [],
        yearColors: [],
      };

      for (const config of configs) {
        if (config.configValue) {
          configObj[config.configKey] = config.configValue;
        }
      }

      // 确保所有必需字段存在
      return {
        company: configObj.company || {
          name: 'Phoenix',
          author: '',
          owner: '',
        },
        panorama: configObj.panorama || {
          title: '软件开发评估',
          subtitle: '没有银弹 - 《人月神话》',
          width: 1400,
          contrastThreshold: 0.4,
        },
        clientGroups: configObj.clientGroups || [],
        competitors: configObj.competitors || [],
        tags: configObj.tags || [],
        developGroups: configObj.developGroups || [],
        phases: configObj.phases || [],
        tagIcons: configObj.tagIcons || [],
        yearColors: configObj.yearColors || [],
      };
    } catch (error) {
      console.error('从数据库读取配置失败:', error);
      // 返回默认值
      return {
        company: {
          name: 'Phoenix',
          author: '',
          owner: '',
        },
        panorama: {
          title: '软件开发评估',
          subtitle: '没有银弹 - 《人月神话》',
          width: 1400,
          contrastThreshold: 0.4,
        },
        clientGroups: [],
        competitors: [],
        tags: [],
        developGroups: [],
        phases: [],
        tagIcons: [],
        yearColors: [],
      };
    }
  }

  /**
   * 保存配置到数据库（将配置对象拆分成多个配置项）
   */
  async saveConfig(config: any): Promise<void> {
    if (!config) {
      throw new Error('配置数据不能为空');
    }

    // 将配置对象拆分成多个配置项
    const configKeys = [
      'company',
      'panorama',
      'clientGroups',
      'competitors',
      'tags',
      'developGroups',
      'phases',
      'tagIcons',
      'yearColors',
      'functionListColumns',
    ];

    for (const key of configKeys) {
      if (config[key] !== undefined) {
        await this.saveConfigItem(key, config[key]);
      }
    }
  }

  /**
   * 保存单个配置项到数据库（插入或更新）
   */
  private async saveConfigItem(
    configKey: string,
    configValue: Record<string, any>,
  ): Promise<ConfigEntity> {
    if (!configKey) {
      throw new Error('配置键不能为空');
    }

    // 查找是否已存在
    const existing = await this.configRepository.findOne({
      where: { configKey },
    });

    if (existing) {
      // 更新现有配置
      existing.configValue = configValue;
      return await this.configRepository.save(existing);
    } else {
      // 插入新配置
      const newConfig = this.configRepository.create({
        configKey,
        configValue,
        description: `系统配置项: ${configKey}`,
      });
      return await this.configRepository.save(newConfig);
    }
  }

  /**
   * 读取 config.default.json 文件
   */
  getDefaultConfig(): any {
    try {
      const configPath = path.join(process.cwd(), 'config', 'config.default.json');
      if (!fs.existsSync(configPath)) {
        throw new Error('config.default.json 文件不存在，可能没有管理员权限访问配置文件');
      }
      
      // 检查文件读取权限
      try {
        fs.accessSync(configPath, fs.constants.R_OK);
      } catch (accessError) {
        throw new Error('没有权限读取 config.default.json 文件，请确认管理员权限');
      }
      
      const fileContent = fs.readFileSync(configPath, 'utf-8');
      return JSON.parse(fileContent);
    } catch (error: any) {
      console.error('读取 config.default.json 失败:', error);
      // 如果是文件不存在或权限问题，返回明确的错误信息
      if (error.message.includes('不存在') || error.message.includes('权限')) {
        throw error;
      }
      throw new Error(`读取默认配置失败: ${error.message}`);
    }
  }

  /**
   * 重置配置为默认值（从 config.default.json）
   * 可以选择重置所有配置或只重置某个配置项
   */
  async resetConfig(configKey?: string): Promise<void> {
    try {
      const defaultConfig = this.getDefaultConfig();

      if (configKey) {
        // 只重置指定的配置项
        if (defaultConfig[configKey] !== undefined) {
          await this.saveConfigItem(configKey, defaultConfig[configKey]);
        } else {
          throw new Error(`配置项 ${configKey} 在默认配置中不存在`);
        }
      } else {
        // 重置所有配置
        await this.saveConfig(defaultConfig);
      }
    } catch (error: any) {
      console.error('重置配置失败:', error);
      throw new Error(`重置配置失败: ${error.message}`);
    }
  }
}
