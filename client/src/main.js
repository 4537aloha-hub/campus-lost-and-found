import { createApp } from 'vue'
import pinia from './stores'

import App from './App.vue'
import router from './router/fronted'
import { lazyPlugin } from './directives/lazyImg'
import { throttlePlugin } from './directives/throttleClick'

// 仅引入 Element Plus 基础变量及函数式/指令组件样式，业务组件全部由 unplugin-vue-components 按需自动引入
import 'element-plus/es/components/base/style/css'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import 'element-plus/es/components/loading/style/css'
import { ElLoading } from 'element-plus'

import './styles/theme.scss'

const app = createApp(App)

app.use(pinia)
app.use(router)
// 注册图片懒加载、防连点及 Element Plus v-loading 指令
app.use(lazyPlugin)
app.use(throttlePlugin)
app.directive('loading', ElLoading.directive)

app.mount('#app')
