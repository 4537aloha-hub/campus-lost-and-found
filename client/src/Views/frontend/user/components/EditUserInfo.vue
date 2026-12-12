<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ElMessage } from 'element-plus'
import { Camera, Lock, Check } from '@element-plus/icons-vue'
import Breadcrumbs from '@/Views/components/Breadcrumbs.vue'
import UploadAvatar from '@/Views/frontend/user/components/edit_userinfo_components/UploadAvatar.vue'
import { updateUserInfo, uploadAvatar } from '@/api/user'
import { useUserStore } from '@/stores/modules/userstore'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)

const uploadDialogRef = ref(null)
const formRef = ref(null)
const saving = ref(false)
const avatarPreview = ref('')
const avatarFile = ref(null)

const userInfoForm = ref({
  avatar: '',
  username: '',
  grade: '',
  major: ''
})

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 1, max: 20, message: '用户名长度不能超过 20 个字符', trigger: 'blur' }
  ]
}

const displayAvatar = computed(() => {
  if (avatarPreview.value) return avatarPreview.value
  const raw = userInfo.value?.avatar
  if (!raw || raw === '/default-avatar.png') return ''
  return raw
})

const userInitial = computed(() => {
  const name = userInfoForm.value.username || userInfo.value?.username || '同'
  return name.slice(0, 1).toUpperCase()
})

const handleEditAvatar = () => {
  uploadDialogRef.value?.open()
}

const handleAvatarSelected = (file, previewUrl) => {
  avatarFile.value = file
  avatarPreview.value = previewUrl
  userInfoForm.value.avatar = previewUrl
}

const submitUserInfoForm = async () => {
  if (!userInfo.value?.student_id) {
    ElMessage.error('用户信息不存在，请重新登录')
    return
  }

  try {
    await formRef.value?.validate()
  } catch {
    return
  }

  saving.value = true
  try {
    let finalAvatar = userInfoForm.value.avatar
    if (avatarFile.value) {
      const formData = new FormData()
      formData.append('file', avatarFile.value)
      const uploadRes = await uploadAvatar(formData)
      if (uploadRes.status !== 0) {
        ElMessage.error(uploadRes.message || '头像上传失败')
        return
      }
      finalAvatar = uploadRes.url
      userInfoForm.value.avatar = uploadRes.url
    }

    const res = await updateUserInfo({
      avatar: finalAvatar,
      username: userInfoForm.value.username.trim(),
      grade: userInfoForm.value.grade.trim(),
      major: userInfoForm.value.major.trim()
    })

    if (res.status !== 0) {
      ElMessage.error(res.message || '更新用户信息失败')
      return
    }

    await userStore.FetUserInfo()
    avatarFile.value = null
    avatarPreview.value = ''
    ElMessage.success('个人资料保存成功')
    router.push({ name: 'userinfo' })
  } catch (error) {
    ElMessage.error(error?.message || '更新用户信息失败')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  if (userInfo.value) {
    userInfoForm.value = {
      avatar: userInfo.value.avatar || '',
      username: userInfo.value.username || '',
      grade: userInfo.value.grade || '',
      major: userInfo.value.major || ''
    }
  }
})
</script>

<template>
  <div class="edit-profile-card campus-card">
    <div class="card-header">
      <Breadcrumbs v-if="route.meta?.breadcrumb" />
      <h2 class="page-title">编辑个人资料</h2>
    </div>

    <div class="edit-body">
      <!-- 头像与表单对齐展示 -->
      <div class="avatar-row">
        <span class="row-label">个人头像</span>
        <div class="avatar-control">
          <div class="avatar-trigger" @click="handleEditAvatar">
            <el-avatar :size="76" :src="displayAvatar" class="edit-avatar">
              {{ userInitial }}
            </el-avatar>
            <div class="avatar-overlay">
              <el-icon><Camera /></el-icon>
            </div>
          </div>
          <div class="avatar-meta">
            <el-button size="small" plain round :icon="Camera" @click="handleEditAvatar">
              更换头像
            </el-button>
            <span class="avatar-hint">支持 JPG / PNG 格式，点击头像可上传预览</span>
          </div>
        </div>
      </div>

      <el-form
        ref="formRef"
        :model="userInfoForm"
        :rules="rules"
        label-width="96px"
        class="edit-form"
      >
        <el-form-item label="学号">
          <el-input
            :model-value="userInfo?.student_id || ''"
            disabled
            :suffix-icon="Lock"
          />
          <span class="field-hint">学号为校园实名唯一标识，暂不支持自行修改</span>
        </el-form-item>

        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="userInfoForm.username"
            placeholder="请输入展示昵称或姓名"
            maxlength="20"
            show-word-limit
            clearable
          />
        </el-form-item>

        <el-form-item label="年级" prop="grade">
          <el-input
            v-model="userInfoForm.grade"
            placeholder="例如：2023级 / 大三"
            clearable
          />
        </el-form-item>

        <el-form-item label="专业" prop="major">
          <el-input
            v-model="userInfoForm.major"
            placeholder="例如：计算机科学与技术"
            clearable
          />
        </el-form-item>

        <el-form-item class="submit-row">
          <el-button
            type="primary"
            round
            :icon="Check"
            :loading="saving"
            @click="submitUserInfoForm"
          >
            保存修改
          </el-button>
          <el-button round @click="router.push({ name: 'userinfo' })">返回</el-button>
        </el-form-item>
      </el-form>
    </div>

    <UploadAvatar ref="uploadDialogRef" @avatar-selected="handleAvatarSelected" />
  </div>
</template>

<style scoped lang="scss">
.edit-profile-card {
  width: 100%;
  padding: 24px 28px 32px;
}

.card-header {
  padding-bottom: 20px;
  border-bottom: 1px solid #f1f5f9;
  margin-bottom: 24px;

  .page-title {
    margin: 4px 0 0;
    font-size: 20px;
    font-weight: 700;
    color: #0f172a;
  }
}

.edit-body {
  max-width: 520px;
}

.avatar-row {
  display: flex;
  align-items: center;
  margin-bottom: 24px;

  .row-label {
    width: 96px;
    padding-right: 12px;
    text-align: right;
    font-size: 14px;
    color: #475569;
    font-weight: 500;
    flex-shrink: 0;
  }

  .avatar-control {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .avatar-trigger {
    position: relative;
    cursor: pointer;
    border-radius: 50%;
    overflow: hidden;

    .edit-avatar {
      background: linear-gradient(135deg, #2563eb 0%, #60a5fa 100%);
      color: #ffffff;
      font-size: 26px;
      font-weight: 700;
      display: block;
    }

    .avatar-overlay {
      position: absolute;
      inset: 0;
      background: rgba(15, 23, 42, 0.45);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      opacity: 0;
      transition: opacity 0.2s ease;
    }

    &:hover .avatar-overlay {
      opacity: 1;
    }
  }

  .avatar-meta {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;

    .avatar-hint {
      font-size: 12px;
      color: #94a3b8;
    }
  }
}

.edit-form {
  :deep(.el-form-item__label) {
    color: #475569;
    font-weight: 500;
  }

  .field-hint {
    display: block;
    margin-top: 4px;
    font-size: 12px;
    color: #94a3b8;
    line-height: 1.4;
  }

  .submit-row {
    margin-top: 28px;
    margin-bottom: 0;
  }
}

@media (max-width: 600px) {
  .edit-profile-card {
    padding: 18px 16px 24px;
  }

  .avatar-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;

    .row-label {
      width: auto;
      text-align: left;
    }
  }
}
</style>
