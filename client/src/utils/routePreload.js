/**
 * 前台核心路由 chunk 预加载管理（window load + 3000ms 延迟空闲预加载 + 导航悬停预加载）
 * 注意：导入路径与 router/fronted.js / router/auth.js 保持一致，以便 Vite 命中同一分包
 */

const routeChunkMap = {
  '/lost': [() => import('@/Views/frontend/lost/index.vue')],
  '/publish': [() => import('@/Views/frontend/publish/index.vue')],
  '/user/profile': [
    () => import('@/Views/frontend/user/UserLayoutContainer.vue'),
    () => import('@/Views/frontend/user/components/UserInfo.vue')
  ],
  '/user/found': [
    () => import('@/Views/frontend/user/UserLayoutContainer.vue'),
    () => import('@/Views/frontend/user/components/FoundItem.vue')
  ],
  '/user/lost': [
    () => import('@/Views/frontend/user/UserLayoutContainer.vue'),
    () => import('@/Views/frontend/user/components/LostItem.vue')
  ],
  '/user/chats': [
    () => import('@/Views/frontend/user/UserLayoutContainer.vue'),
    () => import('@/Views/frontend/user/components/ChatPage.vue')
  ],
  '/user/security': [
    () => import('@/Views/frontend/user/UserLayoutContainer.vue'),
    () => import('@/Views/frontend/user/UserSecurity.vue')
  ],
  '/login': [() => import('@/Views/auth/login/index.vue')],
  '/register': [() => import('@/Views/auth/register/index.vue')],
  publishDialog: [() => import('@/Views/frontend/user/components/PublishItems.vue')],
  detail: [() => import('@/Views/frontend/detail/detailpage.vue')]
}

const preloadedKeys = new Set()

const runLoaders = (key) => {
  if (preloadedKeys.has(key)) return
  const loaders = routeChunkMap[key]
  if (!loaders || loaders.length === 0) return
  preloadedKeys.add(key)
  loaders.forEach((loader) => {
    loader().catch(() => {
      // 网络波动导致预加载失败时允许后续再次尝试
      preloadedKeys.delete(key)
    })
  })
}

/**
 * 悬停或聚焦导航项时立即触发对应路由 chunk 预加载
 */
export const preloadFrontendRoute = (path) => {
  if (!path) return
  if (routeChunkMap[path]) {
    runLoaders(path)
    return
  }
  if (path.startsWith('/user')) {
    runLoaders('/user/profile')
  }
}

/**
 * 在 window load 事件完成后再延迟 3000ms，于浏览器空闲时静默预加载高频路由 chunk
 * 彻底避免在首屏核心内容加载完成前抢占网络带宽
 */
export const scheduleCoreFrontendPreload = (currentPath = '', delayAfterLoadMs = 3000) => {
  const coreKeys = ['/lost', '/publish', '/user/profile', 'publishDialog', 'detail'].filter(
    (key) => key !== currentPath && !preloadedKeys.has(key)
  )

  if (coreKeys.length === 0 || typeof window === 'undefined') return () => {}

  let cancelled = false
  let delayTimer = null
  let stepTimer = null
  let idleId = null
  let loadListener = null

  const loadNext = (index) => {
    if (cancelled || index >= coreKeys.length) return
    const key = coreKeys[index]
    const loaders = routeChunkMap[key] || []
    preloadedKeys.add(key)
    Promise.allSettled(loaders.map((fn) => fn())).finally(() => {
      if (cancelled) return
      stepTimer = setTimeout(() => loadNext(index + 1), 220)
    })
  }

  const startAfterDelay = () => {
    if (cancelled) return
    delayTimer = setTimeout(() => {
      if (cancelled) return
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(() => loadNext(0), { timeout: 2000 })
      } else {
        loadNext(0)
      }
    }, delayAfterLoadMs)
  }

  if (document.readyState === 'complete') {
    startAfterDelay()
  } else {
    loadListener = () => startAfterDelay()
    window.addEventListener('load', loadListener, { once: true })
  }

  return () => {
    cancelled = true
    if (loadListener) {
      window.removeEventListener('load', loadListener)
    }
    if (delayTimer) clearTimeout(delayTimer)
    if (stepTimer) clearTimeout(stepTimer)
    if (idleId && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleId)
    }
  }
}
