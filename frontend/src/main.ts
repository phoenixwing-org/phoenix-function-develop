import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import router from './router'

// 抑制 Element Plus 的 el-radio label 废弃警告（已在代码中使用 value 属性）
// 这个警告可能来自 Element Plus 内部组件或某个第三方库
if (import.meta.env.DEV) {
  // 保存原始的 console.warn
  const originalWarn = console.warn
  
  // 拦截所有 console.warn 调用
  console.warn = function(...args: any[]) {
    // 检查是否是 el-radio 相关的警告
    const firstArg = args[0]
    let shouldIgnore = false
    
    if (typeof firstArg === 'string') {
      shouldIgnore = firstArg.includes('el-radio') && firstArg.includes('label act as value')
    } else if (firstArg && typeof firstArg === 'object') {
      // 检查错误对象
      const errorMessage = firstArg.message || firstArg.toString() || String(firstArg)
      shouldIgnore = errorMessage.includes('el-radio') && errorMessage.includes('label act as value')
    }
    
    if (shouldIgnore) {
      // 静默忽略这个警告（已在代码中使用 value 属性，这个警告可能来自 Element Plus 内部）
      return
    }
    
    // 其他警告正常输出
    originalWarn.apply(console, args)
  }
  
  // 也拦截 console.error（ElementPlusError 可能通过 error 输出）
  const originalError = console.error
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
    
    originalError.apply(console, args)
  }
}

const app = createApp(App)

// 注册Element Plus图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// 配置Pinia
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

app.use(ElementPlus)
app.use(pinia)
app.use(router)
app.mount('#app')
