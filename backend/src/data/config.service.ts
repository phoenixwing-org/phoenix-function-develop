import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ConfigService {
  private getConfigPath(): string {
    if (process.env.NODE_ENV === 'production') {
      return path.join(__dirname, '../../config/config.json');
    }
    // 开发模式：检查当前工作目录
    const cwd = process.cwd();
    // 如果当前目录已经是 backend 目录，直接使用 config/config.json
    if (path.basename(cwd) === 'backend') {
      return path.join(cwd, 'config/config.json');
    }
    // 否则从项目根目录计算
    return path.join(cwd, 'backend/config/config.json');
  }

  /**
   * 获取所有配置选项（从config.json文件读取）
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
      contrastThreshold?: number; // 黑白文字对比度阈值（0-1），默认0.4
    };
    clientGroups: string[];
    competitors: string[];
    tags: string[];
    developGroups: string[];
    phases: string[];
    tagIcons: Array<{ tag: string; icon: string }>;
    yearColors: Array<{ year: number | 'before' | 'after'; label: string; color: string }>;
  }> {
    const configPath = this.getConfigPath();
    
    // 如果配置文件存在，读取配置文件
    if (fs.existsSync(configPath)) {
      try {
        const configData = fs.readFileSync(configPath, 'utf-8');
        const config = JSON.parse(configData);
        return config;
      } catch (error) {
        console.error('读取配置文件失败:', error);
      }
    } else {
      console.error('配置文件不存在:', configPath);
      // 尝试备用路径
      const altPath = path.join(__dirname, '../../config/config.json');
      if (fs.existsSync(altPath)) {
        try {
          const configData = fs.readFileSync(altPath, 'utf-8');
          return JSON.parse(configData);
        } catch (error) {
          console.error('读取备用配置文件失败:', error);
        }
      }
    }
    
    // 如果配置文件不存在或读取失败，返回默认值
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

  /**
   * 保存配置到文件
   */
  async saveConfig(config: any): Promise<void> {
    const configPath = this.getConfigPath();
    
    try {
      // 确保目录存在
      const configDir = path.dirname(configPath);
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
      }
      
      // 格式化JSON（2空格缩进）
      const configJson = JSON.stringify(config, null, 2);
      
      // 写入文件
      fs.writeFileSync(configPath, configJson, 'utf-8');
    } catch (error) {
      console.error('保存配置文件失败:', error);
      throw new Error('保存配置文件失败');
    }
  }
}

