<script setup>
import { reactive, ref, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Hash,
  User,
  Lock,
  Mail,
  KeyRound,
  ArrowLeft
} from 'lucide-vue-next'
import { postRegister, sendRegisterEmailCode } from '@/api/user'
import logoImg from '@/assets/imgs/Campus_Lost_Found_Logo.png'

const EMAIL_REG = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const router = useRouter()
const formRef = ref()

const codeLoading = ref(false)
const registerLoading = ref(false)
const countDown = ref(0)
let timer = null

const form = reactive({
  student_id: '',
  username: '',
  password: '',
  confirmPassword: '',
  email: '',
  code: ''
})

const validateConfirmPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请再次输入密码'))
  } else if (value !== form.password) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const rules = {
  student_id: [
    { required: true, message: '请输入学号', trigger: 'blur' }
  ],
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度为 6-20 位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' }
  ]
}

// 密码失焦时，如果已填确认密码，联动实时校验一致性
const handlePasswordBlur = () => {
  if (form.confirmPassword) {
    formRef.value?.validateField('confirmPassword').catch(() => {})
  }
}

const clearTimer = () => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

const startCountDown = () => {
  clearTimer()
  countDown.value = 60
  timer = setInterval(() => {
    countDown.value--
    if (countDown.value <= 0) {
      clearTimer()
    }
  }, 1000)
}

// 发送验证码
const handleSendCode = async () => {
  if (codeLoading.value || countDown.value > 0) return

  const email = form.email.trim()
  if (!email) {
    ElMessage.warning('请先输入邮箱地址')
    formRef.value?.validateField('email').catch(() => {})
    return
  }

  if (!EMAIL_REG.test(email)) {
    ElMessage.warning('请输入正确的邮箱格式')
    formRef.value?.validateField('email').catch(() => {})
    return
  }

  codeLoading.value = true
  try {
    const res = await sendRegisterEmailCode({
      email,
      type: 'register'
    })

    if (res.code === 0 || res.status === 0) {
      ElMessage.success(res.msg || res.message || '验证码已发送，请查收邮箱')
      startCountDown()
    } else {
      ElMessage.error(res.message || res.msg || '验证码发送失败')
    }
  } catch (err) {
    if (!err?._toastShown) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.msg ||
        err?.message ||
        '验证码发送失败，请稍后重试'
      ElMessage.error(msg)
    }
  } finally {
    codeLoading.value = false
  }
}

// 注册提交
const handleRegister = async () => {
  if (registerLoading.value) return

  try {
    await formRef.value.validate()
  } catch {
    return
  }

  registerLoading.value = true
  try {
    const registerRes = await postRegister({
      student_id: form.student_id.trim(),
      username: form.username.trim(),
      password: form.password,
      email: form.email.trim(),
      code: form.code.trim()
    })

    if (registerRes.status === 0) {
      ElMessage.success(registerRes.message || '注册成功，正在跳转登录...')
      setTimeout(() => {
        router.push('/login')
      }, 1000)
    } else {
      ElMessage.error(registerRes.message || '注册失败')
    }
  } catch (err) {
    if (!err?._toastShown) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.msg ||
        err?.message ||
        '注册失败，请稍后重试'
      ElMessage.error(msg)
    }
  } finally {
    registerLoading.value = false
  }
}

onUnmounted(() => {
  clearTimer()
})
</script>

<template>
  <div class="auth-page">
    <!-- 左上角轻量返回首页入口 -->
    <RouterLink to="/home" class="back-home-link">
      <ArrowLeft :size="15" :stroke-width="1.75" />
      <span>返回首页</span>
    </RouterLink>

    <div class="auth-card">
      <!-- 顶部品牌区 -->
      <div class="brand-header">
        <div class="brand-badge">
          <img :src="logoImg" alt="校园失物招领" class="brand-logo-img" />
        </div>
        <h1 class="auth-title">创建新账号</h1>
        <p class="auth-subtitle">注册账号后即可登录账号，使用完整功能</p>
      </div>

      <!-- 紧凑双列注册表单 -->
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        class="auth-form"
        @submit.prevent="handleRegister"
        @keyup.enter="handleRegister"
      >
        <!-- 第 1 行：学号 + 用户名 -->
        <div class="form-grid-2">
          <el-form-item label="学号" prop="student_id">
            <el-input
              v-model="form.student_id"
              placeholder="请输入学号"
              clearable
            >
              <template #prefix>
                <Hash :size="15" :stroke-width="1.75" class="input-prefix-icon" />
              </template>
            </el-input>
          </el-form-item>

          <el-form-item label="用户名" prop="username">
            <el-input
              v-model="form.username"
              placeholder="请输入用户名"
              clearable
            >
              <template #prefix>
                <User :size="15" :stroke-width="1.75" class="input-prefix-icon" />
              </template>
            </el-input>
          </el-form-item>
        </div>

        <!-- 第 2 行：密码 + 确认密码 -->
        <div class="form-grid-2">
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              placeholder="6-20 位密码"
              type="password"
              show-password
              autocomplete="new-password"
              @blur="handlePasswordBlur"
            >
              <template #prefix>
                <Lock :size="15" :stroke-width="1.75" class="input-prefix-icon" />
              </template>
            </el-input>
          </el-form-item>

          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input
              v-model="form.confirmPassword"
              placeholder="请再次输入密码"
              type="password"
              show-password
              autocomplete="new-password"
            >
              <template #prefix>
                <Lock :size="15" :stroke-width="1.75" class="input-prefix-icon" />
              </template>
            </el-input>
          </el-form-item>
        </div>

        <!-- 第 3 行：邮箱 -->
        <el-form-item label="邮箱" prop="email">
          <el-input
            v-model="form.email"
            placeholder="请输入常用邮箱用于接收验证码"
            clearable
            autocomplete="email"
          >
            <template #prefix>
              <Mail :size="15" :stroke-width="1.75" class="input-prefix-icon" />
            </template>
          </el-input>
        </el-form-item>

        <!-- 第 4 行：验证码 + 发送按钮对齐 -->
        <el-form-item label="邮箱验证码" prop="code" class="code-form-item">
          <div class="code-row">
            <el-input
              v-model="form.code"
              placeholder="请输入邮箱验证码"
              clearable
              class="code-input"
            >
              <template #prefix>
                <KeyRound :size="15" :stroke-width="1.75" class="input-prefix-icon" />
              </template>
            </el-input>

            <el-button
              :loading="codeLoading"
              :disabled="countDown > 0 || codeLoading"
              class="send-code-btn tabular-nums"
              @click="handleSendCode"
            >
              {{ countDown > 0 ? `${countDown}s 后重发` : '发送验证码' }}
            </el-button>
          </div>
        </el-form-item>

        <!-- 注册按钮 -->
        <el-button
          type="primary"
          native-type="submit"
          :loading="registerLoading"
          :disabled="registerLoading"
          class="submit-btn"
          @click="handleRegister"
        >
          {{ registerLoading ? '注册中...' : '立即注册' }}
        </el-button>

        <!-- 底部登录引导 -->
        <div class="switch-auth">
          <span>已有账号？</span>
          <RouterLink to="/login" class="switch-link">返回登录</RouterLink>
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
  padding: 20px 16px;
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
  width: min(500px, 100%);
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
  padding: 28px 32px 26px;
}

.brand-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 20px;
}

.brand-badge {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  overflow: hidden;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
  filter: drop-shadow(0 4px 10px rgba(37, 99, 235, 0.22));

  .brand-logo-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
}

.auth-title {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.01em;
}

.auth-subtitle {
  margin: 0;
  font-size: 13px;
  color: #64748b;
  line-height: 1.45;
}

.auth-form {
  width: 100%;

  .form-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }

  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  .code-form-item {
    margin-bottom: 20px;
  }

  :deep(.el-form-item__label) {
    font-size: 13px;
    font-weight: 500;
    color: #334155;
    line-height: 1.3;
    padding-bottom: 6px;
    margin-bottom: 0;
  }

  :deep(.el-form-item__error) {
    padding-top: 2px;
    font-size: 11px;
  }

  :deep(.el-input__wrapper) {
    height: 40px;
    padding: 0 11px;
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
    font-size: 13.5px;
    color: #0f172a;

    &::placeholder {
      color: #94a3b8;
    }
  }
}

.input-prefix-icon {
  color: #94a3b8;
  margin-right: 3px;
}

.code-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;

  .code-input {
    flex: 1;
    min-width: 0;
  }

  .send-code-btn {
    width: 118px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 10px;
    border: 1px solid #e2e8f0;
    background: #ffffff;
    color: #2563eb;
    font-size: 13px;
    font-weight: 500;
    transition: all 0.2s ease;

    &:hover:not(:disabled) {
      border-color: #bfdbfe;
      background: #eff6ff;
      color: #1d4ed8;
    }

    &:disabled {
      background: #f8fafc;
      border-color: #e2e8f0;
      color: #94a3b8;
    }
  }
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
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
  margin-top: 16px;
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

@media (max-width: 540px) {
  .back-home-link {
    top: 12px;
    left: 12px;
  }

  .auth-card {
    padding: 24px 20px 22px;
  }

  .auth-form .form-grid-2 {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
