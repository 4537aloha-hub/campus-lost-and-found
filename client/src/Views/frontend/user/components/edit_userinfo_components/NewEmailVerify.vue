<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Key, CircleCheck } from '@element-plus/icons-vue'
import { sendEmailCode, verifyEmailCode } from '@/api/user'
import { useUserStore } from '@/stores/modules/userstore'
import Breadcrumbs from '@/Views/components/Breadcrumbs.vue'
import { maskEmail } from '@/utils/mask'

const userStore = useUserStore()
const route = useRoute()
const router = useRouter()

const email = computed(() => window.history.state?.email || route.query.email || '')
const maskedEmail = computed(() => maskEmail(email.value))
const code = ref('')
const sending = ref(false)
const verifying = ref(false)
const countdown = ref(60)
let timer = null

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

const resendCode = async () => {
  if (countdown.value > 0 || sending.value || !email.value) return
  sending.value = true
  try {
    await sendEmailCode({ email: email.value, type: 'bind' })
    ElMessage.success('验证码已重新发送')
    startCountdown()
  } catch (error) {
    ElMessage.error(error?.message || '发送失败')
  } finally {
    sending.value = false
  }
}

onMounted(() => {
  if (userStore.updateEmailStep < 2) {
    ElMessage.warning('请先完成前面的步骤')
    router.replace({ name: 'verifyoldemail' })
    return
  }
  if (!email.value) {
    ElMessage.error('未找到新邮箱，请返回重新获取验证码')
    router.replace({ name: 'updateemail' })
    return
  }
  startCountdown()
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const verifyCode = async () => {
  if (!code.value.trim()) {
    ElMessage.error('请输入验证码')
    return
  }
  verifying.value = true
  try {
    const res = await verifyEmailCode({
      email: email.value,
      code: code.value.trim(),
      type: 'bind'
    })
    if (res.status === 1) {
      ElMessage.error('验证码错误')
      return
    }
    await userStore.FetUserInfo().catch(() => {})
    ElMessage.success('新邮箱绑定成功')
    userStore.resetUpdateEmailStep()
    router.replace({ name: 'usersecurity' })
  } catch (error) {
    ElMessage.error(error?.message || '验证码错误')
  } finally {
    verifying.value = false
  }
}
</script>

<template>
  <div class="verify-card campus-card">
    <Breadcrumbs v-if="route.meta?.breadcrumb" />

    <div class="verify-inner">
      <el-steps :active="2" align-center finish-status="success" class="flow-steps">
        <el-step title="验证原邮箱" />
        <el-step title="设置新邮箱" />
        <el-step title="完成绑定" />
      </el-steps>

      <div class="flow-head">
        <div class="flow-icon">
          <el-icon><CircleCheck /></el-icon>
        </div>
        <h2>验证新邮箱</h2>
        <p>
          验证码已发送至 <strong>{{ maskedEmail }}</strong>，请输入验证码完成绑定
        </p>
      </div>

      <div class="code-input-row">
        <el-input
          v-model="code"
          size="large"
          maxlength="6"
          placeholder="请输入 6 位邮箱验证码"
          :prefix-icon="Key"
          clearable
          @keyup.enter="verifyCode"
        />
        <el-button
          size="large"
          type="primary"
          plain
          class="send-code-btn"
          :loading="sending"
          :disabled="countdown > 0"
          @click="resendCode"
        >
          {{ countdown > 0 ? `${countdown}s 后重发` : '重新获取' }}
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
          @click="verifyCode"
        >
          确认绑定新邮箱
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
  margin-bottom: 26px;

  .flow-icon {
    width: 52px;
    height: 52px;
    margin: 0 auto 14px;
    border-radius: 14px;
    background: #ecfdf5;
    color: #10b981;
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
  }
}

.flow-actions {
  margin-top: 26px;
}
</style>
