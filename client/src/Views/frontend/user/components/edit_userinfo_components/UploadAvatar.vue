<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import AppImage from '@/Views/components/AppImage.vue'

const dialogVisible = ref(false)
const avatarUrl = ref('')
const selectedFile = ref(null)

const emit = defineEmits(['avatar-selected'])

const open = () => {
  dialogVisible.value = true
}

const handleFileChange = (file) => {
  if (file.raw) {
    if (avatarUrl.value) {
      URL.revokeObjectURL(avatarUrl.value)
    }
    avatarUrl.value = URL.createObjectURL(file.raw)
    selectedFile.value = file.raw
  }
}

const confirmAvatar = () => {
  if (selectedFile.value) {
    emit('avatar-selected', selectedFile.value, avatarUrl.value)
    ElMessage.success('头像已选择，点击保存修改后生效')
    dialogVisible.value = false
  } else {
    ElMessage.warning('请先选择一张头像图片')
  }
}

const cancelAvatar = () => {
  avatarUrl.value = ''
  selectedFile.value = null
  dialogVisible.value = false
}

defineExpose({ open })
</script>

<template>
  <el-dialog
    v-model="dialogVisible"
    title="更换个人头像"
    width="420px"
    @close="cancelAvatar"
  >
    <div class="upload-body">
      <el-upload
        class="avatar-uploader"
        :auto-upload="false"
        :on-change="handleFileChange"
        :show-file-list="false"
        accept="image/*"
      >
        <div v-if="avatarUrl" class="preview-box">
          <AppImage :src="avatarUrl" fit="cover" radius="12px" />
        </div>
        <div v-else class="upload-placeholder">
          <el-icon class="plus-icon"><Plus /></el-icon>
          <span>点击选择头像图片</span>
          <span class="sub">建议上传正方形清晰头像</span>
        </div>
      </el-upload>
    </div>

    <template #footer>
      <el-button @click="cancelAvatar">取消</el-button>
      <el-button type="primary" @click="confirmAvatar">确认使用</el-button>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss">
.upload-body {
  display: flex;
  justify-content: center;
  padding: 8px 0;
}

.avatar-uploader {
  :deep(.el-upload) {
    width: 220px;
    height: 220px;
    border: 1.5px dashed #cbd5e1;
    border-radius: 14px;
    overflow: hidden;
    background: #f8fafc;
    transition: all 0.2s ease;

    &:hover {
      border-color: #2563eb;
      background: #eff6ff;
    }
  }
}

.preview-box {
  width: 220px;
  height: 220px;
}

.upload-placeholder {
  width: 220px;
  height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #475569;
  font-size: 14px;

  .plus-icon {
    font-size: 28px;
    color: #94a3b8;
  }

  .sub {
    font-size: 12px;
    color: #94a3b8;
  }
}
</style>
