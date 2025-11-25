/**
 * Markdown 工具函数
 * 使用 marked + highlight.js 实现轻量级 Markdown 渲染
 */
import { marked } from 'marked';
import hljs from 'highlight.js';
import 'highlight.js/styles/github.min.css';

// 配置 marked 使用 highlight.js 进行代码高亮
marked.setOptions({
  breaks: true, // 支持换行
  gfm: true, // 支持 GitHub Flavored Markdown
  highlight: (code: string, lang: string) => {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(code, { language: lang }).value;
      } catch (err) {
        console.warn('代码高亮失败:', err);
      }
    }
    // 如果没有指定语言或语言不支持，尝试自动检测
    try {
      return hljs.highlightAuto(code).value;
    } catch (err) {
      return code;
    }
  },
});

/**
 * 将 Markdown 文本转换为 HTML
 * @param markdown Markdown 文本
 * @returns HTML 字符串
 */
export const markdownToHtml = (markdown: string): string => {
  if (!markdown || !markdown.trim()) {
    return '';
  }
  
  return marked(markdown) as string;
};

/**
 * 调整需求详情中的标题级别，使最小级别为4
 * @param markdown Markdown 文本
 * @returns 调整后的 Markdown 文本
 */
export const adjustHeadingLevels = (markdown: string): string => {
  if (!markdown || !markdown.trim()) {
    return markdown;
  }
  
  // 按行处理
  const lines = markdown.split('\n');
  const headingRegex = /^(#{1,6})\s+(.+)$/;
  const headingLevels: number[] = [];
  
  // 第一遍：找到所有标题级别
  lines.forEach(line => {
    const match = line.match(headingRegex);
    if (match && match[1] && match[2]) {
      const level = match[1].length;
      headingLevels.push(level);
    }
  });
  
  if (headingLevels.length === 0) {
    return markdown; // 没有标题，直接返回
  }
  
  // 找到最小级别
  const minLevel = Math.min(...headingLevels);
  
  // 如果最小级别小于4，计算差值
  if (minLevel < 4) {
    const diff = 4 - minLevel;
    
    // 第二遍：替换所有标题行
    const adjustedLines = lines.map(line => {
      const match = line.match(headingRegex);
      if (match && match[1] && match[2]) {
        const level = match[1].length;
        const content = match[2];
        const newLevel = level + diff;
        return '#'.repeat(newLevel) + ' ' + content;
      }
      return line;
    });
    
    return adjustedLines.join('\n');
  }
  
  return markdown; // 最小级别已经 >= 4，不需要调整
};

