<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Lock } from '@element-plus/icons-vue'
import { updatePassword } from '@/api/user'
import { useUserStore } from '@/stores/modules/userstore'
import Breadcrumbs from '@/Views/components/Breadcrumbs.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref(null)
const submitting = ref(false)

const pwdForm = ref({
  oldPwd: '',
  newPwd: '',
  confirmPwd: ''
})

const rules = {
  oldPwd: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPwd: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '新密码长度不能小于 6 位', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value && value === pwdForm.value.oldPwd) {
          callback(new Error('新密码不能与原密码相同'))
          return
        }
        callback()
      },
      trigger: 'blur'
    }
  ],
  confirmPwd: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== pwdForm.value.newPwd) {
          callback(new Error('两次输入的新密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

const onChangePassword = async () => {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }

  submitting.value = true
  try {
    await updatePassword(pwdForm.value)
    ElMessage.success('密码修改成功，请使用新密码重新登录')
    formRef.value?.resetFields()
    userStore.setToken('')
    userStore.UserInfo(null)
    await router.push('/login')
  } catch (error) {
    ElMessage.error(error?.message || '密码修改失败，请检查原密码是否正确')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="verify-card campus-card">
    <Breadcrumbs v-if="route.meta?.breadcrumb" />

    <div class="verify-inner">
      <el-steps :active="1" align-center finish-status="success" class="flow-steps">
        <el-step title="验证绑定邮箱" />
        <el-step title="设置新密码" />
      </el-steps>

      <div class="flow-head">
        <div class="flow-icon">
          <el-icon><Lock /></el-icon>
        </div>
        <h2>修改登录密码</h2>
        <p>修改完成后需要重新登录账号，请牢记您的新密码</p>
      </div>

      <el-form
        ref="formRef"
        :model="pwdForm"
        :rules="rules"
        label-position="top"
      >
        <el-form-item label="当前密码" prop="oldPwd">
          <el-input
            v-model="pwdForm.oldPwd"
            type="password"
            size="large"
            show-password
            placeholder="请输入当前登录密码"
          />
        </el-form-item>

        <el-form-item label="新密码" prop="newPwd">
          <el-input
            v-model="pwdForm.newPwd"
            type="password"
            size="large"
            show-password
            placeholder="请输入至少 6 位新密码"
          />
        </el-form-item>

        <el-form-item label="确认新密码" prop="confirmPwd">
          <el-input
            v-model="pwdForm.confirmPwd"
            type="password"
            size="large"
            show-password
            placeholder="请再次输入新密码"
            @keyup.enter="onChangePassword"
          />
        </el-form-item>

        <el-form-item class="submit-item">
          <el-button
            type="primary"
            size="large"
            round
            style="width: 100%"
            :loading="submitting"
            @click="onChangePassword"
          >
            确认修改密码
          </el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<style scoped lang="scss">
.verify-card {
  width: 100%;
  padding: 24px 28px 40px;
}

.verify-inner {
  max-width: 420px;
  margin: 18px auto 0;
}

.flow-steps {
  margin-bottom: 28px;
}

.flow-head {
  text-align: center;
  margin-bottom: 24px;

  .flow-icon {
    width: 52px;
    height: 52px;
    margin: 0 auto 12px;
    border-radius: 14px;
    background: #eff6ff;
    color: #2563eb;
    font-size: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  h2 {
    margin: 0 0 6px;
    font-size: 20px;
    font-weight: 700;
    color: #0f172a;
  }

  p {
    margin: 0;
    font-size: 13px;
    color: #64748b;
  }
}

.submit-item {
  margin-top: 24px;
  margin-bottom: 0;
}
</style>
