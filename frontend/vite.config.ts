import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { fileURLToPath } from 'url'
import { existsSync, readFileSync } from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const pfdWingMode = process.env.PFD_WING_MODE?.trim().toLowerCase() || 'registry'
  if (pfdWingMode !== 'registry' && pfdWingMode !== 'local') {
    throw new Error(`PFD_WING_MODE 仅支持 registry 或 local，当前为 ${pfdWingMode}`)
  }

  const pfdWingRoot = pfdWingMode === 'local'
    ? path.resolve(process.env.PFD_WING_ROOT || path.resolve(__dirname, '../../phoenix-wing'))
    : null
  const pfdWingDist = pfdWingRoot ? path.join(pfdWingRoot, 'dist') : null

  if (pfdWingRoot && JSON.parse(readFileSync(path.join(pfdWingRoot, 'package.json'), 'utf-8')).name !== 'phoenix-wing') {
    throw new Error(`PFD_WING_ROOT 不是 phoenix-wing 仓库：${pfdWingRoot}`)
  }
  if (pfdWingDist && !existsSync(path.join(pfdWingDist, 'index.js'))) {
    throw new Error(`本地 Wing 构建制品不存在：${path.join(pfdWingDist, 'index.js')}`)
  }

  const pfdWingAliases = pfdWingDist
    ? [
        {
          find: /^phoenix-wing\/style\.css$/,
          replacement: path.join(pfdWingDist, 'style.css'),
        },
        {
          find: /^phoenix-wing\/(components|layout)\/(.+)\.vue$/,
          replacement: `${pfdWingDist}/$1/$2.js`,
        },
        {
          find: /^phoenix-wing\/(components|layout|composables|types|utils|db)\/(.+)$/,
          replacement: `${pfdWingDist}/$1/$2.js`,
        },
        {
          find: /^phoenix-wing$/,
          replacement: path.join(pfdWingDist, 'index.js'),
        },
      ]
    : []
  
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
      ...(pfdWingRoot ? { fs: { allow: [path.resolve(__dirname, '..'), pfdWingRoot] } } : {}),
    },
    resolve: {
      alias: pfdWingAliases,
      dedupe: ['vue', 'pinia', 'element-plus'],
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
