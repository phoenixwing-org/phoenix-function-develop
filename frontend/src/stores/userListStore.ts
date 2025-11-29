import { defineStore } from 'pinia';

export const useUserListStore = defineStore('userList', {
  state: () => ({
    // 属性栏各个区块的展开/折叠状态
    attributeSections: {
      stats: true,        // 统计信息
      filters: true,      // 筛选信息
      quickActions: true, // 快捷操作
    } as Record<string, boolean>,
  }),
  
  actions: {
    // 切换属性栏区块的展开/折叠状态
    toggleAttributeSection(section: string) {
      if (this.attributeSections[section] !== undefined) {
        this.attributeSections[section] = !this.attributeSections[section];
      }
    },
    
    // 设置属性栏区块的展开/折叠状态
    setAttributeSection(section: string, expanded: boolean) {
      if (this.attributeSections[section] !== undefined) {
        this.attributeSections[section] = expanded;
      }
    },
    
    // 检查属性栏区块是否展开
    isAttributeSectionExpanded(section: string): boolean {
      return this.attributeSections[section] ?? true;
    },
  },
  
  persist: true,
});

