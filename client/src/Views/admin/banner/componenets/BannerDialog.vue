<script setup>
import { ref, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { UploadCloud, RefreshCw, Link2 } from 'lucide-vue-next'
import { useUserStore } from '@/stores/modules/userstore'
import { addBanner, updateBanner } from '@/api/admin'
import { uploadRequest } from '@/utils/request'
import BannerPreviewStage from './BannerPreviewStage.vue'

const emit = defineEmits(['success'])

const userStore = useUserStore()

const dialogVisible = ref(false)
const submitting = ref(false)

// 用于存储本地上传的图片文件
const imageFile = ref(null)

const uploadBannerImageUrl = import.meta.env.VITE_API_BASE_URL + '/upload/banner'

const defaultForm = {
  id: null,
  title: '',
  image_url: '',
  link_url: '',
  sort: 0,
  status: 1
}

const formData = ref({ ...defaultForm })
const previewImg = ref('')
const showFrontendOverlay = ref(true)

const revokeBlobPreview = () => {
  if (previewImg.value && previewImg.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewImg.value)
  }
}

const resetForm = () => {
  revokeBlobPreview()
  formData.value = { ...defaultForm }
  previewImg.value = ''
  imageFile.value = null
  showFrontendOverlay.value = true
}

const open = (row = {}) => {
  resetForm()

  if (row && row.id) {
    formData.value = {
      ...defaultForm,
      ...row,
      link_url: row.link_url || ''
    }
    previewImg.value = row.image_url || ''
  }

  dialogVisible.value = true
}

defineExpose({
  open
})

const onSelectBannerImageFile = (file) => {
  if (!file?.raw) return
  imageFile.value = file.raw
  revokeBlobPreview()
  previewImg.value = URL.createObjectURL(file.raw)
}

// 上传轮播图图片（保留原有接口与鉴权逻辑）
const uploadBannerImage = async () => {
  if (!imageFile.value) {
    return formData.value.image_url
  }

  const formDataUpload = new FormData()
  formDataUpload.append('file', imageFile.value)

  const res = await uploadRequest.post(uploadBannerImageUrl, formDataUpload, {
    headers: {
      Authorization: userStore.token,
      'Content-Type': 'multipart/form-data'
    }
  })

  if (res.status !== 0) {
    throw new Error(res.message)
  }

  return res.url
}

const submitForm = async () => {
  if (!formData.value.title.trim()) {
    return ElMessage.warning('请输入标题')
  }

  submitting.value = true
  try {
    // 如果重新选择了图片，这里才上传
    if (imageFile.value) {
      formData.value.image_url = await uploadBannerImage()
    }

    if (!formData.value.image_url) {
      return ElMessage.warning('请上传图片')
    }

    const payload = {
      ...formData.value,
      title: formData.value.title.trim(),
      link_url: formData.value.link_url ? formData.value.link_url.trim() : ''
    }

    if (payload.id) {
      await updateBanner(payload.id, payload)
      ElMessage.success('修改成功')
    } else {
      await addBanner(payload)
      ElMessage.success('新增成功')
    }

    dialogVisible.value = false
    emit('success')
  } catch (e) {
    if (!e?._toastShown) {
      ElMessage.error(e.message || '上传失败')
    }
  } finally {
    submitting.value = false
  }
}

onUnmounted(() => {
  revokeBlobPreview()
})
</script>

<template>
  <el-dialog
    v-model="dialogVisible"
    :title="formData.id ? '编辑轮播图' : '新增轮播图'"
    width="720px"
    class="admin-saas-dialog banner-edit-dialog"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <el-form :model="formData" label-position="top" class="banner-form">
      <!-- 前台 1192×340（约 3.5:1）等比拖拽/点击封面上传区 -->
      <el-form-item>
        <div v-if="previewImg" class="preview-toolbar">
          <div class="overlay-toggle">
            <span class="toggle-text">前台浮层效果</span>
            <el-switch v-model="showFrontendOverlay" size="small" />
          </div>
        </div>

        <el-upload
          drag
          action="#"
          accept="image/*"
          :auto-upload="false"
          :show-file-list="false"
          :on-change="onSelectBannerImageFile"
          class="banner-uploader"
        >
          <div v-if="previewImg" class="upload-preview-stage">
            <BannerPreviewStage
              :image-url="previewImg"
              :title="formData.title"
              :show-overlay="showFrontendOverlay"
            />
            <div class="replace-overlay">
              <span class="replace-pill">
                <RefreshCw :size="15" :stroke-width="1.75" />
                <span>点击或拖拽替换图片</span>
              </span>
            </div>
          </div>

          <div v-else class="upload-empty-stage">
            <div class="upload-icon-badge">
              <UploadCloud :size="22" :stroke-width="1.75" />
            </div>
            <div class="upload-title">点击或将图片拖拽至此处上传</div>
            <div class="upload-sub">推荐 3.5:1 宽幅比例（如 1440×410 或 1192×340），支持 JPG / PNG / WebP</div>
          </div>
        </el-upload>
      </el-form-item>

      <!-- 标题 -->
      <el-form-item label="轮播标题" required>
        <el-input
          v-model="formData.title"
          placeholder="请输入轮播图展示标题"
          maxlength="60"
        />
      </el-form-item>

      <!-- 跳转链接 -->
      <el-form-item label="跳转链接（选填）">
        <el-input
          v-model="formData.link_url"
          placeholder="例如 /lost 或 https://example.com，留空表示无跳转"
          clearable
        >
          <template #prefix>
            <Link2 :size="15" :stroke-width="1.75" class="prefix-icon" />
          </template>
        </el-input>
      </el-form-item>

      <!-- 排序权重与显示状态双列对齐 -->
      <div class="form-row-2col">
        <el-form-item label="排序权重（数值越小越靠前）">
          <el-input-number
            v-model="formData.sort"
            :min="0"
            :max="999"
            controls-position="right"
            class="sort-input"
          />
        </el-form-item>

        <el-form-item label="前台显示状态">
          <div class="status-switch-box">
            <el-switch
              v-model="formData.status"
              :active-value="1"
              :inactive-value="0"
            />
            <span :class="['switch-label', formData.status === 1 ? 'active' : 'muted']">
              {{ formData.status === 1 ? '显示中' : '已隐藏' }}
            </span>
          </div>
        </el-form-item>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submitForm">
        {{ formData.id ? '保存修改' : '确认新增' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss">
.banner-form {
  :deep(.el-form-item) {
    margin-bottom: 16px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  :deep(.el-form-item__label) {
    font-size: 13px;
    font-weight: 600;
    color: #334155;
    padding-bottom: 6px;
  }
}

.preview-toolbar {
  width: 100%;
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}

.overlay-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;

  .toggle-text {
    font-size: 12px;
    color: #64748b;
  }
}

.banner-uploader {
  width: 100%;

  :deep(.el-upload) {
    width: 100%;
    display: block;
  }

  :deep(.el-upload-dragger) {
    width: 100%;
    aspect-ratio: 1192 / 340;
    padding: 0;
    border-radius: 14px;
    border: 1.5px dashed #cbd5e1;
    background: #f8fafc;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;

    &:hover,
    &.is-dragover {
      border-color: #2563eb;
      background: #eff6ff;
    }
  }
}

.upload-empty-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px;
  text-align: center;

  .upload-icon-badge {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: #eff6ff;
    color: #2563eb;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 2px;
  }

  .upload-title {
    font-size: 14px;
    font-weight: 600;
    color: #1e293b;
  }

  .upload-sub {
    font-size: 12px;
    color: #94a3b8;
    line-height: 1.4;
  }
}

.upload-preview-stage {
  position: relative;
  width: 100%;
  height: 100%;

  .replace-overlay {
    position: absolute;
    inset: 0;
    z-index: 5;
    background: rgba(15, 23, 42, 0.48);
    backdrop-filter: blur(2px);
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: all 0.2s ease;
  }

  &:hover .replace-overlay {
    opacity: 1;
  }

  .replace-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 8px 16px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.94);
    color: #0f172a;
    font-size: 13px;
    font-weight: 500;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16);
  }
}

.prefix-icon {
  color: #94a3b8;
}

.form-row-2col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: start;
}

.sort-input {
  width: 100%;

  :deep(.el-input__wrapper) {
    border-radius: 8px;
  }
}

.status-switch-box {
  height: 32px;
  display: flex;
  align-items: center;
  gap: 10px;

  .switch-label {
    font-size: 13px;
    font-weight: 500;

    &.active {
      color: #059669;
    }

    &.muted {
      color: #94a3b8;
    }
  }
}

@media (max-width: 560px) {
  .form-row-2col {
    grid-template-columns: 1fr;
  }
}
</style>
