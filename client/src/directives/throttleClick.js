import { ElMessage } from 'element-plus'

/**
 * 全局防连点指令 v-throttle
 * 用法：
 *   v-throttle            默认 800ms 冷却间隔
 *   v-throttle="1200"     自定义冷却毫秒数
 *   v-throttle="{ wait: 1000, message: '请勿频繁操作' }"
 */
export const throttlePlugin = {
  install(app) {
    app.directive('throttle', {
      mounted(el, binding) {
        let wait = 800
        let message = '点击过于频繁，请稍后再试'

        if (typeof binding.value === 'number' && binding.value > 0) {
          wait = binding.value
        } else if (binding.value && typeof binding.value === 'object') {
          if (typeof binding.value.wait === 'number' && binding.value.wait > 0) {
            wait = binding.value.wait
          }
          if (binding.value.message) {
            message = binding.value.message
          }
        }

        let lastClickTime = 0

        const handler = (event) => {
          const now = Date.now()
          if (now - lastClickTime < wait) {
            event.preventDefault()
            event.stopImmediatePropagation()
            ElMessage({
              message,
              type: 'warning',
              grouping: true,
              duration: 2000
            })
            return
          }
          lastClickTime = now
        }

        el.__throttleClickHandler__ = handler
        // 捕获阶段拦截，确保在组件 @click 回调执行前阻断高频连点
        el.addEventListener('click', handler, true)
      },
      unmounted(el) {
        if (el.__throttleClickHandler__) {
          el.removeEventListener('click', el.__throttleClickHandler__, true)
          delete el.__throttleClickHandler__
        }
      }
    })
  }
}
