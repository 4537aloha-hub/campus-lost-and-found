import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { viteMockServe } from 'vite-plugin-mock'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isProd = mode === 'production'

  return {
    plugins: [
      vue(),
      !isProd && vueDevTools(),
      // 按需自动引入 Element Plus API 与组件样式
      AutoImport({
        resolvers: [ElementPlusResolver({ importStyle: 'css' })],
      }),
      Components({
        resolvers: [ElementPlusResolver({ importStyle: 'css', directives: true })],
      }),
      // 仅在开发环境启用 Mock 服务
      viteMockServe({
        mockPath: 'src/mock',
        enable: !isProd,
      }),
    ].filter(Boolean),
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    esbuild: {
      drop: isProd ? ['debugger'] : [],
      pure: isProd ? ['console.log', 'console.info', 'console.debug'] : [],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalized = id.replace(/\\/g, '/')
            if (!normalized.includes('/node_modules/')) return

            // 图表库独立分包（仅进入 /admin/dashboard 时动态加载，不进入首屏）
            if (/\/node_modules\/(echarts|zrender)\//.test(normalized)) {
              return 'echarts'
            }
            // Lucide 图标独立分包
            if (/\/node_modules\/lucide-vue-next\//.test(normalized)) {
              return 'lucide-vue-next'
            }
            // Vue 核心运行时独立分包，利于浏览器强缓存
            if (
              /\/node_modules\/(vue|@vue|vue-router|pinia|pinia-plugin-persistedstate)\//.test(
                normalized
              )
            ) {
              return 'vue-vendor'
            }
            // Element Plus 不做全局单包合并，让 Rollup 按首屏与各异步路由自动拆分，避免首屏加载后台表格/表单组件
          },
        },
      },
    },
  }
})
