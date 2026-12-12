<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, FolderOpen } from 'lucide-vue-next'
import { getCategoryTree, addCategory, deleteCategory } from '@/api/category'
import CategoryCard from './components/CategoryCard.vue'
import CategoryDialog from './components/CategoryDialog.vue'

defineOptions({ name: 'AdminCategories' })

const categories = ref([])
const loading = ref(true)
const dialogRef = ref()

const totalSubCategories = computed(() => {
  return categories.value.reduce((sum, item) => {
    return sum + (Array.isArray(item.children) ? item.children.length : 0)
  }, 0)
})

// 新增分类弹窗
const addDialogVisible = ref(false)
const newCategoryName = ref('')
const submitting = ref(false)

// 加载分类
const loadCategories = async () => {
  loading.value = true
  try {
    const res = await getCategoryTree()
    if (res.status === 0) {
      categories.value = res.data || []
    }
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

// 新增主分类
const addMainCategory = async () => {
  if (!newCategoryName.value.trim()) {
    return ElMessage.warning('请输入分类名称')
  }

  submitting.value = true
  try {
    const res = await addCategory({
      name: newCategoryName.value.trim()
    })

    if (res.status === 0) {
      ElMessage.success('新增成功')
      newCategoryName.value = ''
      addDialogVisible.value = false
      loadCategories()
    } else {
      ElMessage.error(res.message || '新增失败')
    }
  } catch (err) {
    console.error(err)
  } finally {
    submitting.value = false
  }
}

// 编辑
const editMainCategory = (category) => {
  dialogRef.value.open(category)
}

// 删除
const deleteCategoryItem = async (id) => {
  try {
    await ElMessageBox.confirm('确定删除该分类及其下所有子分类吗？', '删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await deleteCategory(id)
    if (res.status === 0) {
      ElMessage.success('删除成功')
      loadCategories()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') {
      console.error(err)
    }
  }
}

const onDialogSuccess = () => {
  loadCategories()
}

onMounted(loadCategories)
</script>

<template>
  <div class="categories-page">
    <!-- 顶部极简统计与主操作栏 -->
    <div class="compact-action-bar">
      <span class="summary-text tabular-nums">
        共 {{ categories.length }} 个主分类 · {{ totalSubCategories }} 个子分类
      </span>
      <el-button type="primary" class="add-btn" @click="addDialogVisible = true">
        <Plus :size="16" :stroke-width="2" />
        <span>新增分类</span>
      </el-button>
    </div>

    <!-- 等高三段式卡片网格 -->
    <div v-loading="loading" class="category-grid-wrap">
      <div v-if="categories.length > 0" class="category-grid">
        <CategoryCard
          v-for="item in categories"
          :key="item.id"
          :category="item"
          @edit="editMainCategory"
          @delete="deleteCategoryItem"
        />
      </div>

      <div v-else-if="!loading" class="empty-card saas-card">
        <FolderOpen :size="36" :stroke-width="1.5" />
        <p>暂无分类数据，点击右上角「新增分类」开始创建</p>
      </div>
    </div>

    <!-- 新增主分类弹窗 -->
    <el-dialog
      v-model="addDialogVisible"
      title="新增主分类"
      width="420px"
      class="admin-saas-dialog"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="分类名称">
          <el-input
            v-model="newCategoryName"
            placeholder="请输入主分类名称，如：电子数码"
            @keyup.enter="addMainCategory"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="addDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="addMainCategory">
          确定新增
        </el-button>
      </template>
    </el-dialog>

    <!-- 编辑分类及副分类弹窗 -->
    <CategoryDialog ref="dialogRef" @success="onDialogSuccess" />
  </div>
</template>

<style scoped lang="scss">
.categories-page {
  display: flex;
  flex-direction: column;
}

.compact-action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;

  .summary-text {
    font-size: 13px;
    color: #64748b;
  }
}

.add-btn {
  :deep(> span) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
}

.category-grid-wrap {
  min-height: 200px;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
  align-items: stretch;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 56px 20px;
  color: #94a3b8;

  p {
    margin: 0;
    font-size: 14px;
  }
}

@media (max-width: 680px) {
  .category-grid {
    grid-template-columns: 1fr;
  }
}
</style>
