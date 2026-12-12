import { createRouter, createWebHistory } from 'vue-router'
import FrontLayout from '@/Views/layout/FrontedLayout.vue'
import Home from '@/Views/frontend/home/home.vue'
import authRoutes from './auth.js'
import adminRoutes from './admin.js'
import { useUserStore } from '@/stores/modules/userstore'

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

// 路由守卫
let isFetchingUser = false

router.beforeEach(async (to, from, next) => {
  const userStore = useUserStore()

  const token = userStore.token
  const userInfo = userStore.userInfo

  // 未登录
  if (!token) {
    if (to.meta.requiresAuth) {
      next('/login')
      return
    }
    next()
    return
  }

  // 已登录 + 已有 userInfo
  if (token && userInfo) {
    const role = userInfo.role

    // 管理员权限：默认登录后进入后台；若主动点击“返回前台”则允许浏览前台
    if (role === 'admin' && to.path.startsWith('/admin')) {
      sessionStorage.removeItem('adminViewFrontend')
    }
    if (role === 'admin' && !to.path.startsWith('/admin') && sessionStorage.getItem('adminViewFrontend') !== '1') {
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

  // 已登录但没有 userInfo（只允许请求一次）
  if (token && !userInfo) {
    if (isFetchingUser) {
      next() // 防止重复卡死
      return
    }

    isFetchingUser = true

    try {
      await userStore.FetUserInfo()

      const role = userStore.userInfo?.role

      if (role === 'admin') {
        next(to.path.startsWith('/admin') ? to.path : '/admin/dashboard')
      } else {
        next(to.path.startsWith('/admin') ? '/home' : to.path)
      }
    } catch (err) {
      // token失效直接清理
      userStore.token = ''
      userStore.userInfo = null
      localStorage.removeItem('token')

      next('/login')
    } finally {
      isFetchingUser = false
    }

    return
  }

  next()
})

export default router
