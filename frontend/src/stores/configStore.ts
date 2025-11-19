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
      // 如果已经加载过且有完整数据（包括 tagIcons、yearColors 和 phases），直接返回
      if (this.loaded && 
          this.config.clientGroups.length > 0 && 
          this.config.phases && this.config.phases.length > 0 &&
          this.config.tagIcons && this.config.tagIcons.length > 0 &&
          this.config.yearColors && this.config.yearColors.length > 0) {
        return;
      }
      
      // 优先从 localStorage 的前端配置读取
      try {
        const frontendConfig = localStorage.getItem('config-management');
        if (frontendConfig) {
          const parsed = JSON.parse(frontendConfig) as ConfigData;
          const newConfig: ConfigData = {
            ...parsed,
            phases: parsed.phases || [],
            tagIcons: parsed.tagIcons || [],
            yearColors: parsed.yearColors || [],
            clientGroups: parsed.clientGroups || [],
            competitors: parsed.competitors || [],
            tags: parsed.tags || [],
            developGroups: parsed.developGroups || [],
            functionListColumns: parsed.functionListColumns,
          };
          this.config = newConfig;
          this.loaded = true;
          return;
        }
      } catch (e) {
        console.warn('读取前端配置失败:', e);
      }
      
      // 如果前端配置不存在，从后端加载
      try {
        const res = await dataApi.getConfig();
        // console.log('📥 [ConfigStore] 从后端获取配置响应:', res.data);
        if (res.data.code === 200 && res.data.data) {
          // 确保所有配置字段存在
          const data = res.data.data as ConfigData;
          // console.log('📋 [ConfigStore] 后端配置原始数据:', JSON.stringify(data, null, 2));
          const newConfig: ConfigData = {
            ...data,
            phases: data.phases || [],
            tagIcons: data.tagIcons || [],
            yearColors: data.yearColors || [], // 即使为空，getYearColor 会使用默认颜色
            functionListColumns: data.functionListColumns,
            clientGroups: data.clientGroups || [],
            competitors: data.competitors || [],
            tags: data.tags || [],
            developGroups: data.developGroups || [],
          };
          // console.log('✅ [ConfigStore] 处理后配置数据:', JSON.stringify(newConfig, null, 2));
          // console.log('🎨 [ConfigStore] 年份颜色配置:', newConfig.yearColors);
          // console.log('🏷️ [ConfigStore] 标签图标配置:', newConfig.tagIcons);
          this.config = newConfig;
          this.loaded = true;
        } else {
          // console.warn('⚠️ [ConfigStore] 配置接口返回异常:', res.data);
          // 即使接口异常，也标记为已加载，避免重复请求
          this.loaded = true;
        }
      } catch (error) {
        // 静默处理配置加载失败，使用默认配置
        // getYearColor 会使用默认颜色，所以即使配置为空也能正常工作
        if (import.meta.env.DEV) {
          console.warn('⚠️ [ConfigStore] 加载配置失败，使用默认配置', error);
        }
        this.loaded = true;
      }
    },
    
    setConfig(config: ConfigData) {
      this.config = config;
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

