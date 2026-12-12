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
      vueDevTools(),
      // 按需引入Element Plus
      // 自动引入 API（ref、computed、ElMessage 等）
      AutoImport({
        resolvers: [ElementPlusResolver()],
      }),

      // 自动注册组件（ElButton、ElInput 等）
      Components({
        resolvers: [ElementPlusResolver()],
      }),
      // 模拟后端接口
      viteMockServe({
        mockPath: 'src/mock',
        enable: true,
      }),
    ],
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

            if (/\/node_modules\/(echarts|zrender)\//.test(normalized)) {
              return 'echarts'
            }
            if (/\/node_modules\/(element-plus|@element-plus)\//.test(normalized)) {
              return 'element-plus'
            }
            if (/\/node_modules\/lucide-vue-next\//.test(normalized)) {
              return 'lucide-vue-next'
            }
            if (
              /\/node_modules\/(vue|@vue|vue-router|pinia|pinia-plugin-persistedstate)\//.test(
                normalized
              )
            ) {
              return 'vue-vendor'
            }
          },
        },
      },
    },
  }
})
