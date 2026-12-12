<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { ElMessage } from 'element-plus'
import { Plus, Delete, ZoomIn, Location, Phone, EditPen } from '@element-plus/icons-vue'
import { publishItem, editItem } from '@/api/user'
import { getItemDetail } from '@/api/home'
import { useCategoryStore } from '@/stores/modules/categorydata'
import { useUserStore } from '@/stores/modules/userstore'
import AppImage from '@/Views/components/AppImage.vue'

const categoryStore = useCategoryStore()
const userStore = useUserStore()
const { categories } = storeToRefs(categoryStore)
const { getCategories } = categoryStore

const emit = defineEmits(['success'])

const dialogVisible = ref(false)
const submitting = ref(false)
const editingId = ref(null)
const formRef = ref(null)

// 图片列表（最多 3 张，支持上传回显与删除；首张作为封面提交给后端 picture 字段）
const imageList = ref([])
const previewDialogVisible = ref(false)
const previewImageUrl = ref('')

const uploadUrl = `${import.meta.env.VITE_API_BASE_URL}/upload`

const uploadHeaders = computed(() => {
  const rawToken = userStore.token || ''
  if (!rawToken) return {}
  return {
    Authorization: rawToken.startsWith('Bearer ') ? rawToken : `Bearer ${rawToken}`
  }
})

const createDefaultForm = (defaultType = 'found') => ({
  title: '',
  type: defaultType,
  category_id: null,
  sub_category_id: null,
  location: '',
  contact: '',
  description: '',
  picture: ''
})

const form = ref(createDefaultForm())

// 动态计算标题、地点文案与二级分类选项
const isEditMode = computed(() => Boolean(editingId.value))
const dialogTitle = computed(() => (isEditMode.value ? '编辑物品信息' : '发布校园信息'))

const locationLabel = computed(() => (form.value.type === 'lost' ? '丢失地点' : '拾获地点'))
const locationPlaceholder = computed(() =>
  form.value.type === 'lost'
    ? '例如：图书馆三楼自习区、二食堂门口'
    : '例如：教学楼A302讲台、南操场看台'
)
const titlePlaceholder = computed(() =>
  form.value.type === 'lost'
    ? '简述丢失的物品，如：黑色联想充电器'
    : '简述捡到的物品，如：蓝色校园卡（张同学）'
)

const subCategoryOptions = computed(() => {
  if (!form.value.category_id) return []
  const matched = categories.value.find((c) => c.id === form.value.category_id)
  return matched?.children || []
})

const rules = {
  title: [
    { required: true, message: '请输入物品名称', trigger: 'blur' },
    { min: 2, max: 30, message: '物品名称长度应在 2-30 个字符之间', trigger: 'blur' }
  ],
  type: [{ required: true, message: '请选择信息类型', trigger: 'change' }],
  category_id: [{ required: true, message: '请选择物品分类', trigger: 'change' }],
  sub_category_id: [{ required: true, message: '请选择细分类型', trigger: 'change' }],
  location: [{ required: true, message: '请填写相关地点', trigger: 'blur' }],
  contact: [
    { required: true, message: '请输入联系方式（手机号/微信号/QQ）', trigger: 'blur' },
    { min: 1, max: 40, message: '联系方式长度不能超过 40 个字符', trigger: 'blur' }
  ],
  description: [{ required: true, message: '请补充物品特征描述，便于核对认领', trigger: 'blur' }]
}

// 切换信息类型
const switchType = (typeVal) => {
  form.value.type = typeVal
}

// 一级分类切换时重置二级类型
const handleCategoryChange = () => {
  form.value.sub_category_id = null
}

// 上传前校验
const beforeUpload = (rawFile) => {
  if (imageList.value.length >= 3) {
    ElMessage.warning('最多上传 3 张图片')
    return false
  }
  const isImage = /^image\/(jpeg|png|jpg|webp|gif)$/i.test(rawFile.type)
  if (!isImage) {
    ElMessage.error('仅支持上传 JPG / PNG 等图片格式')
    return false
  }
  if (rawFile.size / 1024 / 1024 > 10) {
    ElMessage.error('单张图片大小不能超过 10MB')
    return false
  }
  return true
}

// 上传成功
const handleUploadSuccess = (res) => {
  if (res && res.status === 0 && res.url) {
    if (imageList.value.length < 3) {
      imageList.value.push({
        uid: `${Date.now()}-${Math.random()}`,
        url: res.url
      })
      form.value.picture = imageList.value[0]?.url || ''
    }
    ElMessage.success('图片上传成功')
  } else {
    ElMessage.error(res?.message || '图片上传失败')
  }
}

const handleUploadError = () => {
  ElMessage.error('图片上传失败，请稍后重试')
}

// 预览与删除已上传图片
const handlePreview = (url) => {
  previewImageUrl.value = url
  previewDialogVisible.value = true
}

const handleRemoveImage = (index) => {
  imageList.value.splice(index, 1)
  form.value.picture = imageList.value[0]?.url || ''
}

// 重置状态
const resetState = (defaultType = 'found') => {
  editingId.value = null
  form.value = createDefaultForm(defaultType)
  imageList.value = []
  formRef.value?.clearValidate()
}

// 取消关闭
const cancelForm = () => {
  dialogVisible.value = false
  resetState()
}

// 提交表单
const submitForm = async () => {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  submitting.value = true
  const payload = {
    title: form.value.title.trim(),
    type: form.value.type,
    category_id: Number(form.value.category_id),
    sub_category_id: Number(form.value.sub_category_id),
    location: form.value.location.trim(),
    contact: form.value.contact.trim(),
    description: form.value.description.trim(),
    picture: imageList.value[0]?.url || ''
  }

  try {
    if (editingId.value) {
      const res = await editItem(editingId.value, payload)
      if (res.status !== 0) {
        ElMessage.error(res.message || '更新失败')
        return
      }
      ElMessage.success('物品信息更新成功')
      dialogVisible.value = false
      emit('success', 'edit')
    } else {
      const res = await publishItem(payload)
      if (res.status !== 0) {
        ElMessage.error(res.message || '发布失败')
        return
      }
      ElMessage.success('发布成功，审核通过后将在大厅展示')
      dialogVisible.value = false
      emit('success', 'add')
    }
    resetState()
  } catch (error) {
    ElMessage.error(error?.message || (editingId.value ? '更新失败' : '发布失败'))
  } finally {
    submitting.value = false
  }
}

// 对外暴露 open 方法，兼容 open() / open({}) / open({ defaultType: 'lost' }) / open(row)
const open = async (row = {}) => {
  if (!categories.value.length) {
    try {
      await getCategories()
    } catch (err) {
      console.error('获取分类树失败:', err)
    }
  }

  const target = row || {}
  if (target.id) {
    editingId.value = target.id
    dialogVisible.value = true
    try {
      const detail = await getItemDetail(target.id)
      const data = detail || target
      form.value = {
        title: data.title || '',
        type: data.type || 'found',
        category_id: data.category_id ? Number(data.category_id) : null,
        sub_category_id: data.sub_category_id ? Number(data.sub_category_id) : null,
        location: data.location || '',
        contact: data.contact || '',
        description: data.description || '',
        picture: data.picture || ''
      }
      imageList.value = data.picture ? [{ uid: 'cover', url: data.picture }] : []
      formRef.value?.clearValidate()
    } catch (error) {
      ElMessage.error(error?.message || '获取物品详情失败')
    }
  } else {
    resetState(target.defaultType || 'found')
    dialogVisible.value = true
  }
}

defineExpose({ open })

onMounted(() => {
  if (!categories.value.length) {
    getCategories().catch(() => {})
  }
})
</script>

<template>
  <el-dialog
    v-model="dialogVisible"
    width="580px"
    class="publish-dialog"
    :close-on-click-modal="false"
    destroy-on-close
    @close="resetState()"
  >
    <template #header>
      <div class="dialog-head">
        <div class="dialog-title-row">
          <span class="title-icon">
            <el-icon><EditPen /></el-icon>
          </span>
          <h3 class="dialog-title">{{ dialogTitle }}</h3>
        </div>

        <!-- 信息类型分段切换 -->
        <div class="type-segment">
          <button
            type="button"
            class="segment-btn"
            :class="{ active: form.type === 'found' }"
            @click="switchType('found')"
          >
            <span class="dot found-dot"></span>
            失物招领（捡到）
          </button>
          <button
            type="button"
            class="segment-btn"
            :class="{ active: form.type === 'lost' }"
            @click="switchType('lost')"
          >
            <span class="dot lost-dot"></span>
            寻物启事（丢失）
          </button>
        </div>
      </div>
    </template>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      class="publish-form"
    >
      <el-form-item label="物品名称" prop="title">
        <el-input
          v-model="form.title"
          :placeholder="titlePlaceholder"
          maxlength="30"
          show-word-limit
          clearable
        />
      </el-form-item>

      <!-- 物品分类与物品类型并排两列联动 -->
      <el-row :gutter="16">
        <el-col :xs="24" :sm="12">
          <el-form-item label="物品分类" prop="category_id">
            <el-select
              v-model="form.category_id"
              placeholder="请选择一级分类"
              style="width: 100%"
              @change="handleCategoryChange"
            >
              <el-option
                v-for="cat in categories"
                :key="cat.id"
                :label="cat.name"
                :value="cat.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item label="物品类型" prop="sub_category_id">
            <el-select
              v-model="form.sub_category_id"
              :disabled="!form.category_id"
              :placeholder="form.category_id ? '请选择细分类型' : '请先选择物品分类'"
              style="width: 100%"
            >
              <el-option
                v-for="sub in subCategoryOptions"
                :key="sub.id"
                :label="sub.name"
                :value="sub.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :xs="24" :sm="12">
          <el-form-item :label="locationLabel" prop="location">
            <el-input
              v-model="form.location"
              :placeholder="locationPlaceholder"
              :prefix-icon="Location"
              clearable
            />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item label="联系方式" prop="contact">
            <el-input
              v-model="form.contact"
              placeholder="手机号 / 微信号 / QQ"
              :prefix-icon="Phone"
              maxlength="40"
              clearable
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="物品描述" prop="description">
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="3"
          maxlength="300"
          show-word-limit
          resize="none"
          placeholder="请描述物品颜色、品牌、外观特征或交接备注（为保护隐私，敏感证件号请勿公开）"
        />
      </el-form-item>

      <!-- 图片上传区（最多 3 张） -->
      <el-form-item label="物品图片（选填，最多 3 张）" class="upload-form-item">
        <div class="upload-grid">
          <div
            v-for="(img, index) in imageList"
            :key="img.uid"
            class="thumb-card"
          >
            <AppImage :src="img.url" compact radius="10px" />
            <span v-if="index === 0" class="cover-badge">封面</span>
            <div class="thumb-mask">
              <span class="mask-action" @click="handlePreview(img.url)">
                <el-icon><ZoomIn /></el-icon>
              </span>
              <span class="mask-action danger" @click="handleRemoveImage(index)">
                <el-icon><Delete /></el-icon>
              </span>
            </div>
          </div>

          <el-upload
            v-if="imageList.length < 3"
            class="upload-trigger-wrap"
            :action="uploadUrl"
            :headers="uploadHeaders"
            :show-file-list="false"
            :before-upload="beforeUpload"
            :on-success="handleUploadSuccess"
            :on-error="handleUploadError"
            accept=".jpg,.jpeg,.png"
          >
            <div class="upload-trigger">
              <el-icon class="upload-plus"><Plus /></el-icon>
              <span class="upload-text">上传图片</span>
              <span class="upload-count">{{ imageList.length }}/3</span>
            </div>
          </el-upload>
        </div>
        <div class="upload-hint">支持 JPG、PNG 格式，单张不超过 10MB，首张图片将作为列表封面展示</div>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="cancelForm">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">
          {{ isEditMode ? '保存修改' : '立即发布' }}
        </el-button>
      </div>
    </template>
  </el-dialog>

  <el-dialog v-model="previewDialogVisible" width="520px" append-to-body title="图片预览">
    <div class="preview-box">
      <AppImage :src="previewImageUrl" fit="contain" radius="8px" />
    </div>
  </el-dialog>
</template>

<style scoped lang="scss">
.dialog-head {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.dialog-title-row {
  display: flex;
  align-items: center;
  gap: 12px;

  .title-icon {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: #eff6ff;
    color: #2563eb;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    flex-shrink: 0;
  }

  .dialog-title {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: #0f172a;
    line-height: 1.3;
  }

  .dialog-subtitle {
    margin: 3px 0 0;
    font-size: 12px;
    color: #64748b;
  }
}

.type-segment {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  padding: 4px;
  background: #f1f5f9;
  border-radius: 10px;

  .segment-btn {
    border: none;
    background: transparent;
    padding: 9px 12px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    color: #475569;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: all 0.2s ease;

    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .found-dot {
      background: #10b981;
    }

    .lost-dot {
      background: #f59e0b;
    }

    &:hover {
      color: #1e293b;
    }

    &.active {
      background: #ffffff;
      color: #2563eb;
      font-weight: 600;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
    }
  }
}

.publish-form {
  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  :deep(.el-form-item__label) {
    font-weight: 500;
    color: #334155;
    padding-bottom: 6px;
    line-height: 1.4;
  }
}

.upload-form-item {
  margin-bottom: 4px !important;

  :deep(.el-form-item__content) {
    line-height: 1.2;
  }
}

.upload-grid {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  line-height: 1.2;
}

.thumb-card {
  width: 104px;
  height: 104px;
  border-radius: 10px;
  position: relative;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  line-height: 1.2;

  .cover-badge {
    position: absolute;
    left: 6px;
    top: 6px;
    font-size: 11px;
    line-height: 1.2;
    padding: 2px 6px;
    border-radius: 4px;
    background: rgba(37, 99, 235, 0.9);
    color: #fff;
    z-index: 2;
  }

  .thumb-mask {
    position: absolute;
    inset: 0;
    background: rgba(15, 23, 42, 0.52);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    opacity: 0;
    transition: opacity 0.2s ease;
    z-index: 3;

    .mask-action {
      color: #fff;
      font-size: 17px;
      cursor: pointer;
      display: flex;
      padding: 4px;
      border-radius: 6px;
      transition: background 0.15s;

      &:hover {
        background: rgba(255, 255, 255, 0.2);
      }

      &.danger:hover {
        background: rgba(239, 68, 68, 0.75);
      }
    }
  }

  &:hover .thumb-mask {
    opacity: 1;
  }
}

.upload-trigger-wrap {
  width: 104px;
  height: 104px;
  line-height: 1.2;

  :deep(.el-upload),
  :deep(.el-upload--picture-card) {
    width: 104px;
    height: 104px;
    line-height: 1.2;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: none;
    background: transparent;
  }
}

.upload-trigger {
  width: 100%;
  height: 100%;
  border: 1.5px dashed #cbd5e1;
  border-radius: 10px;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  line-height: 1.2;
  cursor: pointer;
  color: #64748b;
  transition: all 0.2s ease;

  .upload-plus {
    font-size: 22px;
    line-height: 1;
    color: #94a3b8;
  }

  .upload-text {
    font-size: 12px;
    line-height: 1.2;
  }

  .upload-count {
    font-size: 11px;
    line-height: 1.2;
    color: #94a3b8;
  }

  &:hover {
    border-color: #2563eb;
    background: #eff6ff;
    color: #2563eb;

    .upload-plus {
      color: #2563eb;
    }
  }
}

.upload-hint {
  width: 100%;
  margin-top: 6px;
  font-size: 12px;
  color: #94a3b8;
  line-height: 1.4;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.preview-box {
  width: 100%;
  height: 360px;
}

@media (max-width: 640px) {
  :deep(.publish-dialog) {
    width: 92vw !important;
  }
}
</style>
