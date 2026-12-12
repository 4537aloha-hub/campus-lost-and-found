<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { ElMessage } from 'element-plus'
import { Search, RefreshRight, Refresh, Filter } from '@element-plus/icons-vue'
import { useCategoryStore } from '@/stores/modules/categorydata'
import { getItemsByName } from '@/api/home'

const props = defineProps({
  title: {
    type: String,
    default: '信息大厅'
  },
  placeholder: {
    type: String,
    default: '输入物品名称关键词，如：校园卡、耳机、雨伞...'
  },
  activeCategoryId: {
    type: [Number, null],
    default: null
  },
  activeSubCategoryId: {
    type: [Number, null],
    default: null
  }
})

const emit = defineEmits([
  'update:activeCategoryId',
  'update:activeSubCategoryId',
  'search-result',
  'search-error',
  'refresh',
  'reset'
])

const categoryStore = useCategoryStore()
const { categories } = storeToRefs(categoryStore)
const { getCategories } = categoryStore

const keyword = ref('')
const searching = ref(false)

const subCategories = computed(() => {
  if (props.activeCategoryId == null) return []
  const node = categories.value.find((c) => c.id === props.activeCategoryId)
  return node?.children || []
})

const hasActiveFilter = computed(() => {
  return Boolean(
    keyword.value.trim() ||
      props.activeCategoryId !== null ||
      props.activeSubCategoryId !== null
  )
})

const selectCategory = (category) => {
  keyword.value = ''
  emit('update:activeCategoryId', category ? category.id : null)
  emit('update:activeSubCategoryId', null)
}

const selectSubCategory = (sub) => {
  keyword.value = ''
  emit('update:activeSubCategoryId', sub ? sub.id : null)
}

const handleSearch = async () => {
  const val = keyword.value.trim()
  if (!val) {
    emit('reset')
    return
  }
  if (/\s/.test(val)) {
    ElMessage.warning('搜索关键词不能包含空白字符')
    return
  }
  searching.value = true
  try {
    const res = await getItemsByName({ title: val })
    emit('search-result', {
      keyword: val,
      list: Array.isArray(res?.data) ? res.data : []
    })
  } catch (err) {
    if (!err?._toastShown) {
      ElMessage.error(err?.message || '搜索失败，请稍后重试')
    }
    emit('search-error', {
      keyword: val,
      message: err?.message || '网络开小差了，加载失败'
    })
  } finally {
    searching.value = false
  }
}

const handleRefresh = () => {
  if (keyword.value.trim()) {
    handleSearch()
    return
  }
  emit('refresh')
}

const handleReset = () => {
  keyword.value = ''
  emit('update:activeCategoryId', null)
  emit('update:activeSubCategoryId', null)
  emit('reset')
}

onMounted(() => {
  // 由 categoryStore 内部按 5 分钟 TTL 决定是否复用缓存
  getCategories().catch(() => {})
})
</script>

<template>
  <section class="filter-panel campus-card">
    <!-- 顶部标题与搜索框行 -->
    <div class="filter-top">
      <div class="hall-heading">
        <span class="title-bar"></span>
        <h1 class="hall-title">{{ title }}</h1>
      </div>

      <div class="search-bar">
        <el-input
          v-model="keyword"
          :placeholder="placeholder"
          clearable
          size="large"
          class="search-input"
          @keyup.enter="handleSearch"
          @clear="handleReset"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
          <template #append>
            <el-button
              type="primary"
              :loading="searching"
              class="search-submit-btn"
              @click="handleSearch"
            >
              搜索
            </el-button>
          </template>
        </el-input>

        <el-button
          size="large"
          plain
          :icon="Refresh"
          class="refresh-btn"
          title="刷新最新列表"
          @click="handleRefresh"
        >
          刷新
        </el-button>

        <el-button
          v-if="hasActiveFilter"
          size="large"
          plain
          :icon="RefreshRight"
          class="reset-btn"
          @click="handleReset"
        >
          重置筛选
        </el-button>
      </div>
    </div>

    <!-- 分类筛选区域 -->
    <div class="filter-rows">
      <!-- 一级分类胶囊 -->
      <div class="filter-row">
        <span class="row-label">
          <el-icon><Filter /></el-icon>
          物品分类
        </span>
        <div class="pill-list">
          <button
            type="button"
            class="filter-pill"
            :class="{ active: activeCategoryId === null }"
            @click="selectCategory(null)"
          >
            全部
          </button>
          <button
            v-for="cat in categories"
            :key="cat.id"
            type="button"
            class="filter-pill"
            :class="{ active: activeCategoryId === cat.id }"
            @click="selectCategory(cat)"
          >
            {{ cat.name }}
          </button>
        </div>
      </div>

      <!-- 二级细分类型胶囊（联动展示） -->
      <transition name="sub-fade">
        <div v-if="subCategories.length > 0" class="filter-row sub-row">
          <span class="row-label sub-label">细分类型</span>
          <div class="pill-list">
            <button
              type="button"
              class="filter-pill sub-pill"
              :class="{ active: activeSubCategoryId === null }"
              @click="selectSubCategory(null)"
            >
              全部
            </button>
            <button
              v-for="sub in subCategories"
              :key="sub.id"
              type="button"
              class="filter-pill sub-pill"
              :class="{ active: activeSubCategoryId === sub.id }"
              @click="selectSubCategory(sub)"
            >
              {{ sub.name }}
            </button>
          </div>
        </div>
      </transition>
    </div>
  </section>
</template>

<style scoped lang="scss">
.filter-panel {
  padding: 22px 24px;
  margin-bottom: 24px;
}

.filter-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  padding-bottom: 18px;
  border-bottom: 1px solid #f1f5f9;
}

.hall-heading {
  display: flex;
  align-items: center;
  gap: 10px;

  .title-bar {
    width: 4px;
    height: 22px;
    border-radius: 999px;
    background: #2563eb;
    flex-shrink: 0;
  }

  .hall-title {
    margin: 0;
    font-size: 21px;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.2;
  }
}

.search-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  max-width: 520px;
  min-width: 260px;

  .search-input {
    flex: 1;

    :deep(.el-input-group__append) {
      background-color: #2563eb;
      border-color: #2563eb;
      color: #ffffff;
      padding: 0 20px;

      .el-button {
        color: #ffffff;
        font-weight: 500;
      }
    }
  }

  .reset-btn,
  .refresh-btn {
    flex-shrink: 0;
    margin-left: 0;
  }
}

.filter-rows {
  padding-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.filter-row {
  display: flex;
  align-items: flex-start;
  gap: 14px;

  &.sub-row {
    padding: 12px 14px;
    background: #f8fafc;
    border-radius: 10px;
    border: 1px solid #f1f5f9;
  }
}

.row-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 78px;
  padding-top: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  flex-shrink: 0;

  &.sub-label {
    color: #64748b;
    font-weight: 500;
    padding-top: 4px;
  }
}

.pill-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  flex: 1;
}

.filter-pill {
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #475569;
  padding: 6px 15px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: #93c5fd;
    color: #2563eb;
    background: #f8fafc;
  }

  &.active {
    background: #2563eb;
    border-color: #2563eb;
    color: #ffffff;
    box-shadow: 0 3px 8px rgba(37, 99, 235, 0.22);
  }

  &.sub-pill {
    padding: 4px 13px;
    font-size: 12.5px;
    border-color: transparent;
    background: #ffffff;

    &:hover {
      color: #2563eb;
      border-color: #bfdbfe;
    }

    &.active {
      background: #eff6ff;
      color: #2563eb;
      border-color: #93c5fd;
      box-shadow: none;
      font-weight: 600;
    }
  }
}

.sub-fade-enter-active,
.sub-fade-leave-active {
  transition: all 0.2s ease;
}

.sub-fade-enter-from,
.sub-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 768px) {
  .filter-panel {
    padding: 16px;
  }

  .search-bar {
    width: 100%;
    max-width: none;
  }

  .filter-row {
    flex-direction: column;
    gap: 8px;
  }

  .row-label {
    padding-top: 0;
  }
}
</style>
