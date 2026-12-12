import { reactive } from 'vue'

/**
 * 轻量全局顶部加载进度条状态控制器（高度 2px，品牌蓝 #2563eb）
 */
const state = reactive({
  visible: false,
  percent: 0
})

let trickleTimer = null
let hideTimer = null

const clearTimers = () => {
  if (trickleTimer) {
    clearInterval(trickleTimer)
    trickleTimer = null
  }
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
}

export const topProgress = {
  state,

  start() {
    clearTimers()
    state.visible = true
    state.percent = Math.max(state.percent, 16)

    trickleTimer = setInterval(() => {
      if (state.percent < 60) {
        state.percent += 9
      } else if (state.percent < 85) {
        state.percent += 3.5
      } else if (state.percent < 93) {
        state.percent += 0.8
      }
    }, 180)
  },

  done() {
    clearTimers()
    if (!state.visible) return
    state.percent = 100
    hideTimer = setTimeout(() => {
      state.visible = false
      state.percent = 0
    }, 220)
  }
}
