export default [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/Views/auth/login/index.vue')
  },

  {
    path: '/register',
    name: 'register',
    component: () => import('@/Views/auth/register/index.vue')
  },

  {
    path: '/forgetpassword',
    name: 'forgetpassword',
    component: () => import('@/Views/auth/forgetpassword/index.vue')
  }
]
