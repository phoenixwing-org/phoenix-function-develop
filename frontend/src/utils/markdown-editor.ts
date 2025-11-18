// Markdown 编辑器全局配置（延迟加载）
// @ts-ignore
import VMdPreview from '@kangc/v-md-editor/lib/preview';
import '@kangc/v-md-editor/lib/style/preview.css';
// @ts-ignore
import Prism from 'prismjs';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-json';
// @ts-ignore
import githubTheme from '@kangc/v-md-editor/lib/theme/github.js';
import '@kangc/v-md-editor/lib/theme/style/github.css';

// 初始化预览器（不需要 CodeMirror）
VMdPreview.use(githubTheme, {
  Prism,
});

// 延迟加载编辑器（只在需要时加载）
let VMdEditor: any = null;
let editorInitialized = false;

export async function initMarkdownEditor() {
  if (editorInitialized && VMdEditor) {
    return VMdEditor;
  }

  try {
    // 首先导入 CodeMirror 核心库
    // Codemirror 5.x 导入方式
    // @ts-ignore
    const CodemirrorModule = await import('codemirror');
    // @ts-ignore
    const Codemirror = CodemirrorModule.default || CodemirrorModule;
    
    // 同步设置全局变量（必须在导入 mode 之前）
    // 使用直接赋值确保立即生效
    // @ts-ignore
    if (typeof window !== 'undefined') {
      // @ts-ignore
      window.CodeMirror = Codemirror;
    }
    
    // @ts-ignore
    if (typeof globalThis !== 'undefined') {
      // @ts-ignore
      globalThis.CodeMirror = Codemirror;
    }
    
    // 验证全局变量已设置
    // @ts-ignore
    if (typeof window !== 'undefined' && typeof window.CodeMirror === 'undefined') {
      throw new Error('Failed to set global CodeMirror');
    }
    
    // codemirror 样式
    // @ts-ignore
    await import('codemirror/lib/codemirror.css');
    // codemirror 主题
    // @ts-ignore  
    await import('codemirror/theme/dracula.css');
    
    // 代码折叠 CSS
    await import('codemirror/addon/fold/foldgutter.css');
    
    // 按顺序导入 mode，确保每个都在 CodeMirror 全局设置后导入
    // 先导入 markdown mode（它依赖 xml mode）
    // @ts-ignore
    await import('codemirror/mode/xml/xml');
    // @ts-ignore
    await import('codemirror/mode/markdown/markdown');
    
    // 然后导入其他 mode
    // @ts-ignore
    await import('codemirror/mode/javascript/javascript');
    // @ts-ignore
    await import('codemirror/mode/css/css');
    // @ts-ignore
    await import('codemirror/mode/htmlmixed/htmlmixed');
    
    // 代码折叠
    const foldPromises = [
      // @ts-ignore
      import('codemirror/addon/fold/foldcode'),
      // @ts-ignore
      import('codemirror/addon/fold/foldgutter'),
      // @ts-ignore
      import('codemirror/addon/fold/brace-fold'),
      // @ts-ignore
      import('codemirror/addon/fold/indent-fold'),
      // @ts-ignore
      import('codemirror/addon/fold/markdown-fold'),
    ];
    
    await Promise.all(foldPromises);
    
    // 编辑功能
    const editPromises = [
      // @ts-ignore
      import('codemirror/addon/edit/closebrackets'),
      // @ts-ignore
      import('codemirror/addon/edit/closetag'),
      // @ts-ignore
      import('codemirror/addon/edit/matchbrackets'),
      // @ts-ignore
      import('codemirror/addon/edit/matchtags'),
    ];
    
    await Promise.all(editPromises);
    
    // 其他功能
    // @ts-ignore
    await import('codemirror/addon/selection/active-line');
    // @ts-ignore
    await import('codemirror/addon/display/placeholder');

    // 动态导入编辑器相关模块（在 CodeMirror 配置完成后）
    // @ts-ignore
    VMdEditor = (await import('@kangc/v-md-editor/lib/codemirror-editor')).default;
    await import('@kangc/v-md-editor/lib/style/codemirror-editor.css');

    // 配置 Markdown 编辑器
    // @ts-ignore
    VMdEditor.Codemirror = Codemirror;
    VMdEditor.use(githubTheme, {
      Prism,
      // @ts-ignore
      Codemirror,
    });

    editorInitialized = true;
    return VMdEditor;
  } catch (error) {
    console.error('初始化 Markdown 编辑器失败:', error);
    console.error('错误详情:', error);
    throw error;
  }
}

export { VMdPreview };
