<script setup>
import { ref, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, X, Check, Pencil } from 'lucide-vue-next'
import {
  getCategoryTree,
  updateCategory,
  addSubCategory,
  updateSubCategory,
  deleteSubCategory
} from '@/api/category'

const emit = defineEmits(['success'])

const dialogVisible = ref(false)
const loading = ref(false)
const addingSub = ref(false)

const category = reactive({
  id: null,
  name: '',
  children: []
})

// 新增副分类
const newSubName = ref('')

// 当前行内编辑的副分类
const editingId = ref(null)
const editingName = ref('')

const open = (row = null) => {
  dialogVisible.value = true
  editingId.value = null
  editingName.value = ''
  newSubName.value = ''

  if (row) {
    category.id = row.id
    category.name = row.name
    category.children = row.children ? JSON.parse(JSON.stringify(row.children)) : []
  } else {
    category.id = null
    category.name = ''
    category.children = []
  }
}

// 刷新当前主分类的子分类数据，确保新增的子分类具备真实数据库 ID
const syncCurrentChildren = async () => {
  try {
    const treeRes = await getCategoryTree()
    if (treeRes.status === 0 && Array.isArray(treeRes.data)) {
      const found = treeRes.data.find((c) => c.id === category.id)
      if (found) {
        category.children = Array.isArray(found.children) ? found.children : []
      }
    }
  } catch (err) {
    console.error('同步子分类失败:', err)
  }
}

// 保存主分类
const saveCategory = async () => {
  if (!category.name.trim()) {
    return ElMessage.warning('请输入主分类名称')
  }

  loading.value = true
  try {
    const res = await updateCategory(category.id, {
      name: category.name.trim()
    })

    if (res.status === 0) {
      ElMessage.success('保存成功')
      dialogVisible.value = false
      emit('success')
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } finally {
    loading.value = false
  }
}

// 新增副分类
const addSub = async () => {
  const trimmed = newSubName.value.trim()
  if (!trimmed) {
    return ElMessage.warning('请输入副分类名称')
  }

  addingSub.value = true
  try {
    const res = await addSubCategory({
      categoryId: category.id,
      name: trimmed
    })

    if (res.status === 0) {
      ElMessage.success('新增成功')
      if (res.data?.id) {
        category.children.push({
          id: res.data.id,
          name: trimmed
        })
      } else {
        await syncCurrentChildren()
      }
      newSubName.value = ''
      emit('success')
    } else {
      ElMessage.error(res.message || '新增失败')
    }
  } finally {
    addingSub.value = false
  }
}

// 开始编辑副分类
const editSub = (item) => {
  editingId.value = item.id
  editingName.value = item.name
}

// 保存副分类编辑
const saveSub = async () => {
  const trimmed = editingName.value.trim()
  if (!trimmed) {
    return ElMessage.warning('请输入副分类名称')
  }

  const res = await updateSubCategory(editingId.value, {
    name: trimmed
  })

  if (res.status === 0) {
    ElMessage.success('修改成功')
    const index = category.children.findIndex((item) => item.id === editingId.value)
    if (index !== -1) {
      category.children[index].name = trimmed
    }
    editingId.value = null
    editingName.value = ''
    emit('success')
  } else {
    ElMessage.error(res.message || '修改失败')
  }
}

// 删除副分类
const removeSub = async (item) => {
  try {
    await ElMessageBox.confirm(`确定删除副分类「${item.name}」吗？`, '删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await deleteSubCategory(item.id)
    if (res.status === 0) {
      ElMessage.success('删除成功')
      category.children = category.children.filter((c) => c.id !== item.id)
      if (editingId.value === item.id) {
        editingId.value = null
        editingName.value = ''
      }
      emit('success')
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') {
      console.error(err)
    }
  }
}

const cancelEdit = () => {
  editingId.value = null
  editingName.value = ''
}

defineExpose({
  open
})
</script>

<template>
  <el-dialog
    v-model="dialogVisible"
    title="编辑分类"
    width="540px"
    class="admin-saas-dialog"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <el-form label-position="top" class="category-form">
      <!-- 主分类 -->
      <el-form-item label="主分类名称">
        <el-input
          v-model="category.name"
          placeholder="请输入主分类名称"
          @keyup.enter="saveCategory"
        />
      </el-form-item>

      <!-- 副分类紧凑标签组 -->
      <el-form-item>
        <template #label>
          <div class="sub-label-row">
            <span>副分类列表</span>
            <span class="sub-hint">点击标签可修改名称，点击 × 直接移除</span>
          </div>
        </template>

        <div class="tag-panel">
          <div v-if="category.children.length > 0" class="tag-list">
            <template v-for="item in category.children" :key="item.id">
              <!-- 行内编辑态 -->
              <div v-if="editingId === item.id" class="inline-edit-chip">
                <input
                  v-model="editingName"
                  type="text"
                  class="inline-input"
                  autofocus
                  @keyup.enter="saveSub"
                  @keyup.esc="cancelEdit"
                />
                <button
                  type="button"
                  class="chip-icon-btn save"
                  title="保存"
                  @click="saveSub"
                >
                  <Check :size="13" :stroke-width="2" />
                </button>
                <button
                  type="button"
                  class="chip-icon-btn cancel"
                  title="取消"
                  @click="cancelEdit"
                >
                  <X :size="13" :stroke-width="2" />
                </button>
              </div>

              <!-- 紧凑标签态 -->
              <div v-else class="sub-chip">
                <span class="chip-text" title="点击修改名称" @click="editSub(item)">
                  {{ item.name }}
                </span>
                <button
                  type="button"
                  class="chip-icon-btn edit"
                  title="编辑"
                  @click="editSub(item)"
                >
                  <Pencil :size="11" :stroke-width="1.75" />
                </button>
                <button
                  type="button"
                  class="chip-icon-btn remove"
                  title="删除"
                  @click="removeSub(item)"
                >
                  <X :size="12" :stroke-width="2" />
                </button>
              </div>
            </template>
          </div>
          <div v-else class="empty-tags">暂无副分类，请在下方输入框添加</div>
        </div>

        <!-- 底部快速新增行 -->
        <div class="quick-add-row">
          <el-input
            v-model="newSubName"
            placeholder="输入新的副分类名称后回车或点击新增..."
            clearable
            @keyup.enter="addSub"
          />
          <el-button
            type="primary"
            plain
            :loading="addingSub"
            class="add-sub-btn"
            @click="addSub"
          >
            <Plus :size="15" :stroke-width="2" />
            <span>新增</span>
          </el-button>
        </div>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="loading" @click="saveCategory">
        保存主分类
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss">
.category-form {
  :deep(.el-form-item__label) {
    font-size: 13px;
    font-weight: 600;
    color: #334155;
    padding-bottom: 6px;
    width: 100%;
  }
}

.sub-label-row {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  .sub-hint {
    font-size: 12px;
    font-weight: 400;
    color: #94a3b8;
  }
}

.tag-panel {
  width: 100%;
  min-height: 84px;
  max-height: 220px;
  overflow-y: auto;
  padding: 12px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  margin-bottom: 12px;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sub-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px 4px 11px;
  border-radius: 8px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  color: #334155;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.2s ease;

  &:hover {
    border-color: #bfdbfe;
    background: #eff6ff;

    .chip-text {
      color: #2563eb;
    }
  }

  .chip-text {
    cursor: pointer;
    max-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.inline-edit-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px 2px 8px;
  border-radius: 8px;
  background: #ffffff;
  border: 1px solid #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);

  .inline-input {
    width: 110px;
    border: none;
    outline: none;
    font-size: 13px;
    color: #0f172a;
    background: transparent;
    padding: 2px 0;
  }
}

.chip-icon-btn {
  width: 20px;
  height: 20px;
  border-radius: 5px;
  border: none;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #94a3b8;
  transition: all 0.15s ease;

  &.edit:hover {
    background: #dbeafe;
    color: #2563eb;
  }

  &.remove:hover {
    background: #fee2e2;
    color: #ef4444;
  }

  &.save {
    color: #10b981;
    &:hover {
      background: #ecfdf5;
    }
  }

  &.cancel:hover {
    background: #f1f5f9;
    color: #475569;
  }
}

.empty-tags {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 58px;
  font-size: 13px;
  color: #94a3b8;
}

.quick-add-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;

  .add-sub-btn {
    flex-shrink: 0;

    :deep(> span) {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
  }
}
</style>
