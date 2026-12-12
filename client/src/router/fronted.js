import { createRouter, createWebHistory } from 'vue-router'
import FrontLayout from '@/Views/layout/FrontedLayout.vue'
import Home from '@/Views/frontend/home/home.vue'
import authRoutes from './auth.js'
import adminRoutes from './admin.js'
import { useUserStore } from '@/stores/modules/userstore'
import { topProgress } from '@/utils/topProgress'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // 认证路由
    ...authRoutes,
    // 管理员路由
    ...adminRoutes,

    {
      path: '/',
      component: FrontLayout,
      redirect: '/home',

      children: [
        {
          path: 'home',
          name: 'home',
          component: Home
        },

        {
          path: 'lost',
          name: 'lost',
          component: () => import('@/Views/frontend/lost/index.vue')
        },

        {
          path: 'publish',
          name: 'publish',
          component: () => import('@/Views/frontend/publish/index.vue')
        },

        {
          path: 'detail/:type/:id',
          name: 'detail',
          component: () => import('@/Views/frontend/detail/detailpage.vue')
        },

        // 用户中心（全部路由懒加载）
        {
          path: 'user',
          component: () => import('@/Views/frontend/user/UserLayoutContainer.vue'),
          redirect: '/user/profile',

          meta: {
            requiresAuth: true
          },

          children: [
            {
              path: 'profile',
              name: 'userinfo',
              component: () => import('@/Views/frontend/user/components/UserInfo.vue'),
              meta: {
                title: '基本资料'
              }
            },

            {
              path: 'profile/edit',
              name: 'edituserinfo',
              component: () => import('@/Views/frontend/user/components/EditUserInfo.vue'),
              meta: {
                title: '编辑资料',
                breadcrumb: ['基本资料', '编辑资料']
              }
            },

            {
              path: 'security',
              name: 'usersecurity',
              component: () => import('@/Views/frontend/user/UserSecurity.vue'),
              meta: {
                title: '账号安全'
              }
            },

            {
              path: 'security/password/verify',
              name: 'verifypwdemail',
              component: () =>
                import('@/Views/frontend/user/components/edit_userinfo_components/VerifyPwdEmail.vue'),
              meta: {
                title: '验证邮箱',
                breadcrumb: ['账号安全', '验证邮箱']
              }
            },

            {
              path: 'security/password',
              name: 'updatepassword',
              component: () =>
                import('@/Views/frontend/user/components/edit_userinfo_components/UpdatePassword.vue'),
              meta: {
                title: '修改密码',
                breadcrumb: ['账号安全', '验证邮箱', '修改密码']
              }
            },

            {
              path: 'security/email/verify',
              name: 'verifyoldemail',
              component: () =>
                import('@/Views/frontend/user/components/edit_userinfo_components/VerifyOldEmail.vue'),
              meta: {
                title: '验证原邮箱',
                breadcrumb: ['账号安全', '验证原邮箱']
              }
            },

            {
              path: 'security/email/new',
              name: 'updateemail',
              component: () =>
                import('@/Views/frontend/user/components/edit_userinfo_components/UpdateEmail.vue'),
              meta: {
                title: '设置新邮箱',
                breadcrumb: [
                  '账号安全',
                  '验证原邮箱',
                  '设置新邮箱'
                ]
              }
            },

            {
              path: 'security/email/confirm',
              name: 'newemailverify',
              component: () =>
                import('@/Views/frontend/user/components/edit_userinfo_components/NewEmailVerify.vue'),
              meta: {
                title: '验证新邮箱',
                breadcrumb: [
                  '账号安全',
                  '验证原邮箱',
                  '设置新邮箱',
                  '验证新邮箱'
                ]
              }
            },

            {
              path: 'lost',
              name: 'lostitem',
              component: () => import('@/Views/frontend/user/components/LostItem.vue'),
              meta: {
                title: '我丢失的'
              }
            },

            {
              path: 'found',
              name: 'founditem',
              component: () => import('@/Views/frontend/user/components/FoundItem.vue'),
              meta: {
                title: '我发布的'
              }
            },

            {
              path: 'chats',
              name: 'chatpage',
              component: () => import('@/Views/frontend/user/components/ChatPage.vue'),
              meta: {
                title: '我的会话'
              }
            },

            {
              path: 'claims',
              name: 'claims',
              component: () => import('@/Views/frontend/user/UserClaim.vue'),
              meta: {
                title: '我的认领'
              },
              children: [
                {
                  path: 'pending',
                  name: 'pendingclaims',
                  component: () => import('@/Views/frontend/user/components/PendingClaims.vue'),
                  meta: {
                    title: '待处理认领'
                  }
                },
                {
                  path: 'history',
                  name: 'claimhistory',
                  component: () => import('@/Views/frontend/user/components/ClaimHistory.vue'),
                  meta: {
                    title: '认领历史'
                  }
                },
                {
                  path: 'myclaims',
                  name: 'apply',
                  component: () => import('@/Views/frontend/user/components/MyApply.vue'),
                  meta: {
                    title: '我的申请'
                  }
                }
              ]
            }
          ]
        }
      ]
    }
  ]
})

// 轻量同步解析 JWT payload（仅用于首屏未拉取 userInfo 时即时判断角色与过期，不阻塞路由切换）
const parseJwtPayload = (rawToken) => {
  try {
    if (!rawToken || typeof rawToken !== 'string') return null
    const pure = rawToken.replace(/^Bearer\s+/i, '').trim()
    const parts = pure.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(json)
  } catch {
    return null
  }
}

// 路由守卫：全程同步放行，禁止在每次路由切换时 await 后端接口造成页面卡顿
let isFetchingUser = false

router.beforeEach((to, from, next) => {
  topProgress.start()

  const userStore = useUserStore()

  // 兼容同步读取 Pinia 与 localStorage 中的 Token，不等待任何后端接口
  let token = userStore.token
  if (!token) {
    const localToken = localStorage.getItem('token')
    if (localToken) {
      userStore.setToken(localToken)
      token = localToken
    }
  }
  const userInfo = userStore.userInfo

  // 1. 未登录
  if (!token) {
    if (to.meta.requiresAuth) {
      next({ path: '/login', query: { redirect: to.fullPath } })
      return
    }
    next()
    return
  }

  // 2. 已登录且 Store 中已有 userInfo：直接同步放行，零网络阻塞
  if (userInfo) {
    const role = userInfo.role

    // 管理员权限：默认登录后进入后台；若主动点击“返回前台”则允许浏览前台
    if (role === 'admin' && to.path.startsWith('/admin')) {
      sessionStorage.removeItem('adminViewFrontend')
    }
    if (
      role === 'admin' &&
      !to.path.startsWith('/admin') &&
      sessionStorage.getItem('adminViewFrontend') !== '1'
    ) {
      next('/admin/dashboard')
      return
    }

    // 普通用户访问 admin
    if (role !== 'admin' && to.path.startsWith('/admin')) {
      next('/home')
      return
    }

    next()
    return
  }

  // 3. 本地存在 Token 但 userInfo 尚未水合：同步解析 JWT payload 放行，后台异步静默刷新资料
  //    若 Token 实际已失效，由 Axios 401/鉴权拦截器统一清理并跳转登录页
  const payload = parseJwtPayload(token)
  if (payload?.exp && payload.exp * 1000 <= Date.now()) {
    userStore.token = ''
    userStore.userInfo = null
    localStorage.removeItem('token')
    next(to.meta.requiresAuth ? { path: '/login', query: { redirect: to.fullPath } } : undefined)
    return
  }

  if (!isFetchingUser) {
    isFetchingUser = true
    userStore
      .FetUserInfo({ silentError: true })
      .catch(() => {
        // 鉴权失败交由 Axios 拦截器统一处理，此处仅释放并发锁
      })
      .finally(() => {
        isFetchingUser = false
      })
  }

  const role = payload?.role
  if (role === 'admin') {
    if (!to.path.startsWith('/admin') && sessionStorage.getItem('adminViewFrontend') !== '1') {
      next('/admin/dashboard')
      return
    }
    next()
    return
  }

  if (role && role !== 'admin' && to.path.startsWith('/admin')) {
    next('/home')
    return
  }

  next()
})

router.afterEach(() => {
  topProgress.done()
})

router.onError(() => {
  topProgress.done()
})

export default router
