<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Message } from '@element-plus/icons-vue'
import { sendEmailCode } from '@/api/user'
import { useUserStore } from '@/stores/modules/userstore'
import Breadcrumbs from '@/Views/components/Breadcrumbs.vue'

const userStore = useUserStore()
const route = useRoute()
const router = useRouter()

const email = ref('')
const sending = ref(false)
const disabled = computed(() => !email.value.trim())
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

onMounted(() => {
  if (userStore.updateEmailStep < 1) {
    ElMessage.warning('请先验证原邮箱')
    router.replace({ name: 'verifyoldemail' })
  }
})

const sendCode = async () => {
  const targetEmail = email.value.trim()
  if (!emailPattern.test(targetEmail)) {
    ElMessage.error('请输入正确的邮箱格式')
    return
  }

  sending.value = true
  try {
    await sendEmailCode({
      email: targetEmail,
      type: 'bind'
    })
    userStore.setUpdateEmailStep(2)
    ElMessage.success('验证码已发送至新邮箱')
    router.replace({ name: 'newemailverify', state: { email: targetEmail } })
  } catch (error) {
    ElMessage.error(error?.message || '发送验证码失败')
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="verify-card campus-card">
    <Breadcrumbs v-if="route.meta?.breadcrumb" />

    <div class="verify-inner">
      <el-steps :active="1" align-center finish-status="success" class="flow-steps">
        <el-step title="验证原邮箱" />
        <el-step title="设置新邮箱" />
        <el-step title="完成绑定" />
      </el-steps>

      <div class="flow-head">
        <div class="flow-icon">
          <el-icon><Message /></el-icon>
        </div>
        <h2>设置新邮箱</h2>
        <p>请输入您要绑定的新邮箱地址，我们将向该邮箱发送验证邮件</p>
      </div>

      <el-input
        v-model="email"
        size="large"
        placeholder="请输入新邮箱，例如 name@campus.edu.cn"
        :prefix-icon="Message"
        clearable
        @keyup.enter="sendCode"
      />

      <div class="flow-actions">
        <el-button
          type="primary"
          size="large"
          round
          style="width: 100%"
          :loading="sending"
          :disabled="disabled"
          @click="sendCode"
        >
          发送验证码并继续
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
  }
}

.flow-actions {
  margin-top: 24px;
}
</style>
