import { defineStore } from 'pinia';
import { dataApi } from '../api/data';

export interface TagIcon {
  tag: string;
  icon: string;
}

export interface YearColor {
  year: number | 'before' | 'after';
  label: string;
  color: string;
}

export interface ColumnConfig {
  prop: string;
  label: string;
  width?: number;
  fixed?: 'left' | 'right' | boolean;
  visible?: boolean;
  sortable?: boolean; // 是否可排序
}

export interface ConfigData {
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
  tagIcons: TagIcon[];
  yearColors: YearColor[];
  functionListColumns?: ColumnConfig[]; // 功能列表列顺序配置
}

export const useConfigStore = defineStore('config', {
  state: () => ({
    config: {
      company: undefined as ConfigData['company'],
      panorama: undefined as ConfigData['panorama'],
      clientGroups: [] as string[],
      competitors: [] as string[],
      tags: [] as string[],
      developGroups: [] as string[],
      phases: [] as string[],
      tagIcons: [] as TagIcon[],
      yearColors: [] as YearColor[],
      functionListColumns: undefined as ColumnConfig[] | undefined,
    } as ConfigData,
    loaded: false,
  }),
  
  actions: {
    async loadConfig() {
      // 如果已经加载过，直接返回（不再检查数据完整性，避免误判）
      if (this.loaded) {
        return;
      }
      
      // 从后端加载配置（不再从 localStorage 读取，避免缓存问题）
      try {
        const res = await dataApi.getConfig();
        if (res.data.code === 200 && res.data.data) {
          // 确保所有配置字段存在
          const data = res.data.data as ConfigData;
          const newConfig: ConfigData = {
            ...data,
            phases: data.phases || [],
            tagIcons: data.tagIcons || [],
            yearColors: data.yearColors || [],
            functionListColumns: data.functionListColumns,
            clientGroups: data.clientGroups || [],
            competitors: data.competitors || [],
            tags: data.tags || [],
            developGroups: data.developGroups || [],
            company: data.company || undefined,
            panorama: data.panorama || undefined,
          };
          this.config = newConfig;
          this.loaded = true;
        } else {
          // 即使接口异常，也标记为已加载，避免重复请求
          this.loaded = true;
        }
      } catch (error) {
        // 静默处理配置加载失败，使用默认配置
        if (import.meta.env.DEV) {
          console.warn('⚠️ [ConfigStore] 加载配置失败，使用默认配置', error);
        }
        this.loaded = true;
      }
    },
    
    setConfig(config: ConfigData) {
      // 合并配置，而不是完全替换，避免丢失已有数据
      this.config = {
        company: config.company !== undefined ? config.company : this.config.company,
        panorama: config.panorama !== undefined ? config.panorama : this.config.panorama,
        clientGroups: config.clientGroups || this.config.clientGroups || [],
        competitors: config.competitors || this.config.competitors || [],
        tags: config.tags || this.config.tags || [],
        developGroups: config.developGroups || this.config.developGroups || [],
        phases: config.phases || this.config.phases || [],
        tagIcons: config.tagIcons || this.config.tagIcons || [],
        yearColors: config.yearColors || this.config.yearColors || [],
        functionListColumns: config.functionListColumns !== undefined ? config.functionListColumns : this.config.functionListColumns,
      };
      this.loaded = true;
    },
    
    // 强制重新加载配置（清除缓存）
    async forceReloadConfig() {
      this.loaded = false;
      // 清除 localStorage 中的配置缓存
      try {
        localStorage.removeItem('config-store');
        // 重置配置为空值，等待从后端加载
        this.config = {
          company: undefined,
          panorama: undefined,
          clientGroups: [],
          competitors: [],
          tags: [],
          developGroups: [],
          phases: [],
          tagIcons: [],
          yearColors: [],
          functionListColumns: undefined,
        } as ConfigData;
      } catch (e) {
        console.warn('清除配置缓存失败:', e);
      }
      await (this as any).loadConfig();
    },
  },
  
  persist: {
    enabled: true,
    strategies: [
      {
        key: 'config-store',
        storage: localStorage,
      },
    ],
  } as any,
});

