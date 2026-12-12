/**
 * 前台核心路由 chunk 预加载管理（空闲预加载 + 导航悬停预加载）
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
 * 浏览器空闲时静默预加载前台高频路由 chunk
 * 返回取消函数，供组件卸载时清理定时器
 */
export const scheduleCoreFrontendPreload = (currentPath = '') => {
  const coreKeys = ['/lost', '/publish', '/user/profile', 'detail'].filter(
    (key) => key !== currentPath && !preloadedKeys.has(key)
  )

  if (coreKeys.length === 0) return () => {}

  let cancelled = false
  let idleId = null
  let timerId = null

  const loadNext = (index) => {
    if (cancelled || index >= coreKeys.length) return
    const key = coreKeys[index]
    const loaders = routeChunkMap[key] || []
    preloadedKeys.add(key)
    Promise.allSettled(loaders.map((fn) => fn())).finally(() => {
      if (cancelled) return
      timerId = setTimeout(() => loadNext(index + 1), 160)
    })
  }

  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    idleId = window.requestIdleCallback(() => loadNext(0), { timeout: 1500 })
  } else {
    timerId = setTimeout(() => loadNext(0), 1000)
  }

  return () => {
    cancelled = true
    if (idleId && typeof window !== 'undefined' && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleId)
    }
    if (timerId) {
      clearTimeout(timerId)
    }
  }
}
