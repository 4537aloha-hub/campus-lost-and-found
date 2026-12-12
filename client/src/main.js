import { createApp } from 'vue'
import pinia from './stores'

import App from './App.vue'
import router from './router/fronted'
import { lazyPlugin } from './directives/lazyImg'
import { throttlePlugin } from './directives/throttleClick'

import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/es/components/message/style/css'
import './styles/theme.scss'
import './styles/admin.scss'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

const app = createApp(App)

app.use(pinia)
app.use(router)
// 引入懒加载与全局防连点指令插件
app.use(lazyPlugin)
app.use(throttlePlugin)
app.use(ElementPlus, {
  locale: zhCn
})

Object.keys(ElementPlusIconsVue).forEach(key => {
  app.component(key, ElementPlusIconsVue[key])
})

app.mount('#app')
