import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import './PfdTheme.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import router from './router'

// 应用启动诊断信息
console.log('%c=== 应用启动诊断 ===', 'color: #409EFF; font-size: 14px; font-weight: bold;')
console.log('环境信息:', {
  mode: import.meta.env.MODE,
  dev: import.meta.env.DEV,
  prod: import.meta.env.PROD,
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:9201',
  timestamp: new Date().toISOString(),
  userAgent: navigator.userAgent,
  location: window.location.href
})

// 首先保存原始的 console 方法（在任何拦截之前）
// 这样错误处理器可以安全地使用原始方法，避免循环调用
const originalConsoleError = console.error.bind(console)
const originalConsoleWarn = console.warn.bind(console)
;(window as any).__originalConsoleError = originalConsoleError

// 检查关键资源
console.log('检查关键资源...')
const appElement = document.getElementById('app')
if (!appElement) {
  originalConsoleError('❌ 找不到 #app 元素')
} else {
  console.log('✅ 找到 #app 元素')
}

// 抑制 Element Plus 的 el-radio label 废弃警告（已在代码中使用 value 属性）
// 这个警告可能来自 Element Plus 内部组件或某个第三方库
// 同时抑制 ECharts 雷达图的 alignTicks 警告（不影响功能）
if (import.meta.env.DEV) {
  // 拦截所有 console.warn 调用
  console.warn = function(...args: any[]) {
    const firstArg = args[0]
    let shouldIgnore = false
    
    // 检查是否是 el-radio 相关的警告
    if (typeof firstArg === 'string') {
      shouldIgnore = firstArg.includes('el-radio') && firstArg.includes('label act as value')
      // 检查是否是 ECharts 雷达图的 alignTicks 警告
      if (!shouldIgnore) {
        shouldIgnore = firstArg.includes('[ECharts]') && 
                       firstArg.includes('The ticks may be not readable') && 
                       firstArg.includes('alignTicks')
      }
    } else if (firstArg && typeof firstArg === 'object') {
      // 检查错误对象
      const errorMessage = firstArg.message || firstArg.toString() || String(firstArg)
      shouldIgnore = errorMessage.includes('el-radio') && errorMessage.includes('label act as value')
      // 检查是否是 ECharts 雷达图的 alignTicks 警告
      if (!shouldIgnore) {
        shouldIgnore = errorMessage.includes('[ECharts]') && 
                       errorMessage.includes('The ticks may be not readable') && 
                       errorMessage.includes('alignTicks')
      }
    }
    
    if (shouldIgnore) {
      // 静默忽略这些警告（不影响功能）
      return
    }
    
    // 其他警告正常输出
    originalConsoleWarn.apply(console, args)
  }
  
  // 也拦截 console.error（ElementPlusError 可能通过 error 输出）
  console.error = function(...args: any[]) {
    const firstArg = args[0]
    let shouldIgnore = false
    
    if (typeof firstArg === 'string') {
      shouldIgnore = firstArg.includes('el-radio') && firstArg.includes('label act as value')
    } else if (firstArg && typeof firstArg === 'object') {
      const errorMessage = firstArg.message || firstArg.toString() || String(firstArg)
      shouldIgnore = errorMessage.includes('el-radio') && errorMessage.includes('label act as value')
    }
    
    if (shouldIgnore) {
      // 静默忽略这个警告
      return
    }
    
    // 使用原始函数
    originalConsoleError(...args)
  }
}

// 提取错误信息的辅助函数
function extractErrorInfo(error: any): { message: string; stack?: string; details: any } {
  if (error instanceof Error) {
    return {
      message: error.message || '未知错误',
      stack: error.stack,
      details: {
        name: error.name,
        message: error.message,
        stack: error.stack
      }
    }
  } else if (typeof error === 'string') {
    return {
      message: error,
      details: { type: 'string', value: error }
    }
  } else if (error && typeof error === 'object') {
    // 尝试从对象中提取信息
    const message = error.message || error.msg || error.error?.message || String(error)
    const stack = error.stack || error.error?.stack
    return {
      message: message || '未知错误对象',
      stack: stack,
      details: {
        type: 'object',
        keys: Object.keys(error),
        message: error.message,
        stack: error.stack,
        ...error
      }
    }
  } else {
    return {
      message: String(error) || '未知错误',
      details: { type: typeof error, value: error }
    }
  }
}

// 获取原始 console.error 的辅助函数（避免循环调用）
function getOriginalConsoleError() {
  return (window as any).__originalConsoleError || console.error
}

// 全局错误处理 - 确保所有错误都能被捕获和显示
window.addEventListener('error', (event) => {
  // 忽略浏览器扩展脚本的错误（content.js, injected.js 等）
  const filename = event.filename || '';
  const isExtensionError = filename.includes('content.js') || 
                           filename.includes('injected.js') || 
                           filename.includes('extension://') ||
                           filename.includes('chrome-extension://') ||
                           filename.includes('moz-extension://');
  
  if (isExtensionError) {
    // 静默忽略浏览器扩展的错误，避免干扰用户体验
    if (import.meta.env.DEV) {
      console.warn('[忽略扩展错误]', filename, event.message);
    }
    // 阻止错误传播，避免影响应用
    event.preventDefault();
    return;
  }
  
  // 忽略 ResizeObserver 的循环警告（这是浏览器的一个已知问题，不影响功能）
  const errorMessage = event.message || event.error?.message || '';
  const isResizeObserverError = errorMessage.includes('ResizeObserver loop completed with undelivered notifications') ||
                                errorMessage.includes('ResizeObserver loop limit exceeded');
  
  if (isResizeObserverError) {
    // ResizeObserver 循环警告是浏览器的一个已知问题，通常发生在元素尺寸变化时
    // 这不影响应用功能，可以安全地忽略
    event.preventDefault();
    return;
  }
  
  const errorInfo = extractErrorInfo(event.error || event.message)
  
  // 使用原始 console.error 避免循环调用
  const originalError = getOriginalConsoleError()
  originalError('%c❌ 全局JavaScript错误', 'color: #f56c6c; font-weight: bold;')
  originalError('错误信息:', errorInfo.message)
  originalError('文件:', event.filename)
  originalError('行号:', event.lineno, '列号:', event.colno)
  if (errorInfo.stack) {
    originalError('堆栈:', errorInfo.stack)
  }
  originalError('完整错误对象:', event.error)
  originalError('错误详情:', errorInfo.details)
  
  // 在页面上显示错误信息
  showErrorOnPage(
    `JavaScript错误: ${errorInfo.message} (${event.filename}:${event.lineno}:${event.colno})`,
    errorInfo.stack
  )
})

window.addEventListener('unhandledrejection', (event) => {
  const errorInfo = extractErrorInfo(event.reason)
  
  // 使用原始 console.error 避免循环调用
  const originalError = getOriginalConsoleError()
  originalError('%c❌ 未处理的Promise拒绝', 'color: #f56c6c; font-weight: bold;')
  originalError('错误信息:', errorInfo.message)
  if (errorInfo.stack) {
    originalError('堆栈:', errorInfo.stack)
  }
  originalError('完整错误对象:', event.reason)
  originalError('错误详情:', errorInfo.details)
  
  showErrorOnPage(
    `Promise错误: ${errorInfo.message}`,
    errorInfo.stack
  )
})

// 在页面上显示错误的辅助函数
function showErrorOnPage(message: string, stack?: string) {
  // 移除已存在的错误提示
  const existing = document.getElementById('app-error-overlay')
  if (existing) existing.remove()
  
  const errorDiv = document.createElement('div')
  errorDiv.id = 'app-error-overlay'
  errorDiv.style.cssText = 'position:fixed;top:0;left:0;right:0;background:#f56c6c;color:#fff;padding:15px;z-index:99999;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,0.3);'
  errorDiv.innerHTML = `
    <div style="max-width:1200px;margin:0 auto;">
      <strong>⚠️ 应用错误</strong>
      <div style="margin-top:8px;font-size:12px;opacity:0.9;">${message}</div>
      ${stack ? `<details style="margin-top:8px;font-size:11px;opacity:0.8;"><summary style="cursor:pointer;">查看堆栈</summary><pre style="margin-top:5px;white-space:pre-wrap;word-break:break-all;">${stack}</pre></details>` : ''}
      <div style="margin-top:8px;font-size:11px;opacity:0.7;">请打开浏览器控制台（F12）查看详细信息</div>
    </div>
  `
  document.body.appendChild(errorDiv)
}

// 应用启动流程
console.log('%c开始初始化应用...', 'color: #67C23A; font-weight: bold;')

try {
  console.log('1. 创建Vue应用实例...')
  const app = createApp(App)
  console.log('✅ Vue应用实例创建成功')

  console.log('2. 注册Element Plus图标...')
  let iconCount = 0
  for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
    app.component(key, component)
    iconCount++
  }
  console.log(`✅ 已注册 ${iconCount} 个Element Plus图标`)

  console.log('3. 配置Pinia Store...')
  const pinia = createPinia()
  try {
    pinia.use(piniaPluginPersistedstate)
    console.log('✅ Pinia持久化插件已配置')
  } catch (e) {
    console.warn('⚠️ Pinia持久化插件配置失败:', e)
  }

  console.log('4. 注册Element Plus...')
  app.use(ElementPlus)
  console.log('✅ Element Plus已注册')

  console.log('5. 注册Pinia...')
  app.use(pinia)
  console.log('✅ Pinia已注册')

  console.log('6. 注册Vue Router...')
  app.use(router)
  console.log('✅ Vue Router已注册')

  console.log('7. 检查挂载点...')
  const appElement = document.getElementById('app')
  if (!appElement) {
    throw new Error('找不到 #app 元素，无法挂载应用')
  }
  console.log('✅ 挂载点检查通过')

  console.log('8. 挂载应用到DOM...')
  app.mount('#app')
  console.log('%c✅ 应用挂载成功！', 'color: #67C23A; font-size: 16px; font-weight: bold;')
  console.log('%c=== 应用启动完成 ===', 'color: #409EFF; font-size: 14px; font-weight: bold;')
} catch (error) {
  console.error('%c❌ 应用启动失败', 'color: #f56c6c; font-size: 16px; font-weight: bold;', error)
  console.error('错误详情:', {
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    name: error instanceof Error ? error.name : undefined
  })
  
  // 在页面上显示启动错误
  showErrorOnPage(
    `应用启动失败: ${error instanceof Error ? error.message : String(error)}`,
    error instanceof Error ? error.stack : undefined
  )
}
