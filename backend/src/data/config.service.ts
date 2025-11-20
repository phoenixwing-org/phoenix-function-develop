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

}
