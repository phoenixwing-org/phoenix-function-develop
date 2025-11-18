import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { fileURLToPath } from 'url'
import { existsSync, readFileSync } from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [
      vue(),
      // 自定义插件处理 Codemirror CSS 导入
      {
        name: 'codemirror-css-resolver',
        enforce: 'pre',
        resolveId(id, importer) {
          // 处理 codemirror/lib/codemirror.css
          if (id === 'codemirror/lib/codemirror.css') {
            const resolved = path.resolve(__dirname, 'node_modules/codemirror/lib/codemirror.css')
            return { id: resolved, external: false }
          }
          // 处理 codemirror/theme/*.css
          if (id.startsWith('codemirror/theme/') && id.endsWith('.css')) {
            const themeName = id.replace('codemirror/theme/', '').replace('.css', '')
            const resolved = path.resolve(__dirname, `node_modules/codemirror/theme/${themeName}.css`)
            return { id: resolved, external: false }
          }
          // 处理 codemirror/mode/* 和 codemirror/addon/*
          if (id.startsWith('codemirror/') && !id.endsWith('.css')) {
            const resolved = path.resolve(__dirname, `node_modules/${id}.js`)
            try {
              if (existsSync(resolved)) {
                return { id: resolved, external: false }
              }
            } catch (e) {
              // 忽略错误，让 Vite 继续处理
            }
          }
          return null
        },
        load(id) {
          // 如果是我们解析的 CSS 文件，直接返回文件内容
          if (id.endsWith('codemirror.css') || id.includes('codemirror/theme/')) {
            try {
              return readFileSync(id, 'utf-8')
            } catch (e) {
              return null
            }
          }
          return null
        },
      },
    ],
    server: {
      port: parseInt(env.VITE_PORT) || 9202,
      host: '0.0.0.0', // 允许外部访问（生产环境需要）
      strictPort: false, // 如果端口被占用，尝试下一个端口
    },
    optimizeDeps: {
      include: ['codemirror'],
      esbuildOptions: {
        define: {
          global: 'globalThis',
        },
      },
    },
    build: {
      // 生产环境构建配置
      sourcemap: false,
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: false, // 保留 console，方便调试
          drop_debugger: true,
        },
      },
      rollupOptions: {
        output: {
          // 确保资源路径正确
          assetFileNames: 'assets/[name].[hash].[ext]',
          chunkFileNames: 'assets/[name].[hash].js',
          entryFileNames: 'assets/[name].[hash].js',
        },
      },
    },
  }
})
