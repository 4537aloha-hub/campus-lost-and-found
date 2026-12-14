<script setup>
import { computed, ref, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Message, Key } from '@element-plus/icons-vue'
import { sendEmailCode, verifyEmailCode } from '@/api/user'
import Breadcrumbs from '@/Views/components/Breadcrumbs.vue'
import { useUserStore } from '@/stores/modules/userstore'
import { maskEmail } from '@/utils/mask'

const userStore = useUserStore()
const route = useRoute()
const router = useRouter()

const code = ref('')
const sending = ref(false)
const verifying = ref(false)
const countdown = ref(0)
let timer = null

const currentEmail = computed(() => userStore.userInfo?.email || '')
const maskedEmail = computed(() => maskEmail(currentEmail.value))
const disabled = computed(() => !code.value.trim())

const startCountdown = () => {
  countdown.value = 60
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) {
      clearInterval(timer)
      timer = null
    }
  }, 1000)
}

const sendCode = async () => {
  if (countdown.value > 0 || sending.value) return
  if (!currentEmail.value) {
    ElMessage.warning('当前账号未绑定原邮箱')
    return
  }
  sending.value = true
  try {
    await sendEmailCode({
      email: currentEmail.value,
      type: 'verify'
    })
    ElMessage.success('验证码已发送至原邮箱，请注意查收')
    startCountdown()
  } catch (error) {
    ElMessage.error(error?.message || '验证码发送失败')
  } finally {
    sending.value = false
  }
}

const nextStep = async () => {
  if (!code.value.trim()) {
    ElMessage.error('请输入验证码')
    return
  }
  verifying.value = true
  try {
    const res = await verifyEmailCode({
      email: currentEmail.value,
      code: code.value.trim(),
      type: 'verify'
    })
    if (res.status === 1) {
      ElMessage.error('验证码错误')
      return
    }
    ElMessage.success('原邮箱验证通过')
    userStore.setUpdateEmailStep(1)
    router.replace({ name: 'updateemail' })
  } catch (error) {
    ElMessage.error(error?.message || '验证码校验失败')
  } finally {
    verifying.value = false
  }
}

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <div class="verify-card campus-card">
    <Breadcrumbs v-if="route.meta?.breadcrumb" />

    <div class="verify-inner">
      <el-steps :active="0" align-center finish-status="success" class="flow-steps">
        <el-step title="验证原邮箱" />
        <el-step title="设置新邮箱" />
        <el-step title="完成绑定" />
      </el-steps>

      <div class="flow-head">
        <div class="flow-icon">
          <el-icon><Message /></el-icon>
        </div>
        <h2>验证原邮箱</h2>
        <p>
          当前正在更换登录邮箱，请先验证原绑定邮箱
          <strong v-if="maskedEmail">{{ maskedEmail }}</strong>
        </p>
      </div>

      <!-- 输入框与获取验证码按钮水平对齐 -->
      <div class="code-input-row">
        <el-input
          v-model="code"
          size="large"
          maxlength="6"
          placeholder="请输入 6 位邮箱验证码"
          :prefix-icon="Key"
          clearable
          @keyup.enter="nextStep"
        />
        <el-button
          size="large"
          type="primary"
          plain
          class="send-code-btn"
          :loading="sending"
          :disabled="countdown > 0"
          @click="sendCode"
        >
          {{ countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
        </el-button>
      </div>

      <div class="flow-actions">
        <el-button
          type="primary"
          size="large"
          round
          style="width: 100%"
          :loading="verifying"
          :disabled="disabled"
          @click="nextStep"
        >
          下一步
        </el-button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.verify-card {
  width: 100%;
  padding: 24px 28px 44px;
}

.verify-inner {
  max-width: 440px;
  margin: 18px auto 0;
}

.flow-steps {
  margin-bottom: 32px;
}

.flow-head {
  text-align: center;
  margin-bottom: 28px;

  .flow-icon {
    width: 52px;
    height: 52px;
    margin: 0 auto 14px;
    border-radius: 14px;
    background: #eff6ff;
    color: #2563eb;
    font-size: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  h2 {
    margin: 0 0 8px;
    font-size: 20px;
    font-weight: 700;
    color: #0f172a;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    color: #64748b;
    line-height: 1.6;

    strong {
      color: #1e293b;
    }
  }
}

.code-input-row {
  display: flex;
  align-items: center;
  gap: 10px;

  .el-input {
    flex: 1;
  }

  .send-code-btn {
    min-width: 126px;
    flex-shrink: 0;
    font-weight: 500;
  }
}

.flow-actions {
  margin-top: 26px;
}

@media (max-width: 600px) {
  .verify-card {
    padding: 18px 16px 32px;
  }
}
</style>
