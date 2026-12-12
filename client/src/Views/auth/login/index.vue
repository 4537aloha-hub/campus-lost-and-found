<script setup>
import { reactive, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, ArrowLeft } from 'lucide-vue-next'
import { useUserStore } from '@/stores/modules/userstore'
import { postLogin } from '@/api/user'
import { connectSocket } from '@/utils/socket'
import logoImg from '@/assets/imgs/Campus_Lost_Found_Logo.png'

const REMEMBER_KEY = 'campus_remembered_account'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loading = ref(false)
const rememberMe = ref(false)

const form = reactive({
  student_id: '',
  password: ''
})

onMounted(() => {
  const savedAccount = localStorage.getItem(REMEMBER_KEY)
  if (savedAccount) {
    form.student_id = savedAccount
    rememberMe.value = true
  }
})

const handleLogin = async () => {
  if (loading.value) return

  const account = form.student_id.trim()
  if (!account || !form.password) {
    ElMessage.warning('请输入学号/用户名和密码')
    return
  }

  loading.value = true
  try {
    const res = await postLogin({
      student_id: account,
      password: form.password
    })

    if (res.status === 0) {
      if (rememberMe.value) {
        localStorage.setItem(REMEMBER_KEY, account)
      } else {
        localStorage.removeItem(REMEMBER_KEY)
      }

      ElMessage.success(res.message || '登录成功')

      // 保存 token 与用户信息
      userStore.setToken(res.token)
      userStore.UserInfo(res.userInfo)

      // 连接 WebSocket 服务器
      connectSocket(userStore.userInfo, userStore.token)

      // 保留原有路由跳转逻辑
      const redirect = route.query.redirect || '/'
      router.push(redirect)
    } else {
      ElMessage.error(res.message || '登录失败，请检查账号或密码')
    }
  } catch (err) {
    // 全局拦截器已弹过错误提示则不再重复弹出
    if (!err?._toastShown) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.msg ||
        err?.message ||
        '登录失败，请稍后重试'
      ElMessage.error(msg)
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <!-- 左上角轻量返回首页入口 -->
    <RouterLink to="/home" class="back-home-link">
      <ArrowLeft :size="15" :stroke-width="1.75" />
      <span>返回首页</span>
    </RouterLink>

    <div class="auth-card">
      <!-- 顶部品牌 Logo 徽章与标题 -->
      <div class="brand-header">
        <div class="brand-badge">
          <img :src="logoImg" alt="校园失物招领" class="brand-logo-img" />
        </div>
        <h1 class="auth-title">校园失物招领系统</h1>
        <p class="auth-subtitle">登录账号后即可发布信息与管理认领进度</p>
      </div>

      <!-- 登录表单 -->
      <el-form
        :model="form"
        class="auth-form"
        @submit.prevent="handleLogin"
        @keyup.enter="handleLogin"
      >
        <el-form-item>
          <el-input
            v-model="form.student_id"
            placeholder="请输入学号或用户名"
            clearable
            autocomplete="username"
            class="auth-input"
          >
            <template #prefix>
              <User :size="16" :stroke-width="1.75" class="input-prefix-icon" />
            </template>
          </el-input>
        </el-form-item>

        <el-form-item class="password-item">
          <el-input
            v-model="form.password"
            placeholder="请输入密码"
            type="password"
            show-password
            autocomplete="current-password"
            class="auth-input"
          >
            <template #prefix>
              <Lock :size="16" :stroke-width="1.75" class="input-prefix-icon" />
            </template>
          </el-input>
        </el-form-item>

        <!-- 记住我 & 忘记密码 -->
        <div class="form-extra-row">
          <el-checkbox v-model="rememberMe" class="remember-checkbox">
            记住我
          </el-checkbox>
          <RouterLink to="/forgetpassword" class="forgot-link">
            忘记密码？
          </RouterLink>
        </div>

        <!-- 登录按钮 -->
        <el-button
          type="primary"
          native-type="submit"
          :loading="loading"
          :disabled="loading"
          class="submit-btn"
          @click="handleLogin"
        >
          {{ loading ? '登录中...' : '登录' }}
        </el-button>

        <!-- 底部注册引导 -->
        <div class="switch-auth">
          <span>还没有账号？</span>
          <RouterLink to="/register" class="switch-link">立即注册</RouterLink>
        </div>
      </el-form>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.auth-page {
  position: relative;
  min-height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background-color: #f8fafc;
  background-image: radial-gradient(circle at 50% 0%, rgba(37, 99, 235, 0.05) 0%, transparent 55%);
  padding: 24px 16px;
}

.back-home-link {
  position: fixed;
  top: 20px;
  left: 24px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 8px;
  border: 1px solid transparent;
  color: #64748b;
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    background: #ffffff;
    border-color: #e2e8f0;
    color: #2563eb;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
  }
}

.auth-card {
  width: min(420px, 100%);
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
  padding: 36px 34px 32px;
}

.brand-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 28px;
}

.brand-badge {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  overflow: hidden;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 14px;
  filter: drop-shadow(0 4px 10px rgba(37, 99, 235, 0.24));

  .brand-logo-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
}

.auth-title {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.01em;
}

.auth-subtitle {
  margin: 0;
  font-size: 13px;
  color: #64748b;
  line-height: 1.5;
}

.auth-form {
  width: 100%;

  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  .password-item {
    margin-bottom: 12px;
  }

  :deep(.el-input__wrapper) {
    height: 42px;
    padding: 0 12px;
    border-radius: 10px;
    background-color: #ffffff;
    box-shadow: 0 0 0 1px #e2e8f0 inset;
    transition: all 0.2s ease;

    &:hover {
      box-shadow: 0 0 0 1px #cbd5e1 inset;
    }

    &.is-focus {
      box-shadow: 0 0 0 1px #2563eb inset, 0 0 0 3px rgba(37, 99, 235, 0.1);
    }
  }

  :deep(.el-input__inner) {
    font-size: 14px;
    color: #0f172a;

    &::placeholder {
      color: #94a3b8;
    }
  }
}

.input-prefix-icon {
  color: #94a3b8;
  margin-right: 4px;
}

.form-extra-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;

  .remember-checkbox {
    height: auto;

    :deep(.el-checkbox__label) {
      font-size: 13px;
      color: #475569;
      font-weight: 400;
    }
  }

  .forgot-link {
    font-size: 13px;
    font-weight: 500;
    color: #2563eb;
    text-decoration: none;
    transition: color 0.2s ease;

    &:hover {
      color: #1d4ed8;
      text-decoration: underline;
    }
  }
}

.submit-btn {
  width: 100%;
  height: 42px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  background-color: #2563eb;
  border-color: #2563eb;
  transition: all 0.2s ease;

  &:hover,
  &:focus {
    background-color: #1d4ed8;
    border-color: #1d4ed8;
  }
}

.switch-auth {
  margin-top: 20px;
  text-align: center;
  font-size: 13px;
  color: #64748b;

  .switch-link {
    color: #2563eb;
    font-weight: 500;
    margin-left: 4px;
    text-decoration: none;

    &:hover {
      color: #1d4ed8;
      text-decoration: underline;
    }
  }
}

@media (max-width: 480px) {
  .back-home-link {
    top: 12px;
    left: 12px;
  }

  .auth-card {
    padding: 28px 22px 24px;
  }
}
</style>
