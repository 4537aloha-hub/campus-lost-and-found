<script setup>
import { onMounted, onActivated, onDeactivated, ref, watch, inject } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { WarningFilled, RefreshRight } from '@element-plus/icons-vue'
import { getPublishItemsByCategoryId } from '@/api/home'
import { useUserStore } from '@/stores/modules/userstore'
import FilterPanel from '@/Views/components/FilterPanel.vue'
import ItemListCard from '@/Views/components/ItemListCard.vue'
import SkeletonWrapper from '@/Views/components/Skeleton/SkeletonWrapper.vue'
import SkeletonItemListCard from '@/Views/components/SkeletonItemListCard.vue'
import Pagination from '@/Views/components/Pagination.vue'

defineOptions({ name: 'FoundList' })

const router = useRouter()
const userStore = useUserStore()
const openPublishDialog = inject('openPublishDialog', null)
const publishRefreshTick = inject('publishRefreshTick', null)

const activeCategoryId = ref(null)
const activeSubCategoryId = ref(null)
const publishItems = ref([])
const loading = ref(true)
const loadError = ref(false)
const errorMessage = ref('')
const isKeywordSearch = ref(false)
const total = ref(0)

// KeepAlive 状态管理
const isActive = ref(true)
const needsRefresh = ref(false)
let skipCategoryWatch = false

const params = ref({
  pageNum: 1,
  pageSize: 12
})

const skeletonList = [1, 2, 3, 4, 5, 6, 7, 8]

const fetchItems = async () => {
  loading.value = true
  loadError.value = false
  errorMessage.value = ''
  isKeywordSearch.value = false
  try {
    const res = await getPublishItemsByCategoryId({
      categoryId: activeCategoryId.value,
      subCategoryId: activeSubCategoryId.value,
      pageNum: params.value.pageNum,
      pageSize: params.value.pageSize
    })
    const list = (res?.data?.list || []).filter(
      (item) => item.type === 'found' && item.audit_status === 1
    )
    publishItems.value = list
    total.value = res?.data?.total || list.length
  } catch (err) {
    console.error('获取招领列表失败:', err)
    loadError.value = true
    errorMessage.value = err?.message || '网络开小差了，加载失败'
  } finally {
    loading.value = false
  }
}

const handleSearchResult = ({ list }) => {
  loadError.value = false
  errorMessage.value = ''
  isKeywordSearch.value = true
  const filtered = (list || []).filter(
    (item) => item.type === 'found' && item.audit_status === 1
  )
  publishItems.value = filtered
  total.value = filtered.length
  params.value.pageNum = 1
}

const handleSearchError = ({ message }) => {
  loadError.value = true
  errorMessage.value = message || '网络开小差了，加载失败'
}

const handleReset = () => {
  const hadFilter = activeCategoryId.value !== null || activeSubCategoryId.value !== null
  if (hadFilter) {
    skipCategoryWatch = true
    activeCategoryId.value = null
    activeSubCategoryId.value = null
  }
  params.value.pageNum = 1
  fetchItems()
}

const handleRefresh = () => {
  fetchItems()
}

const onPageChange = (page) => {
  params.value.pageNum = page
  fetchItems()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const handlePublishFound = () => {
  if (!userStore.token) {
    ElMessage.warning('请先登录后再发布信息')
    router.push('/login')
    return
  }
  openPublishDialog?.({ defaultType: 'found' })
}

watch([activeCategoryId, activeSubCategoryId], () => {
  if (skipCategoryWatch) {
    skipCategoryWatch = false
    return
  }
  params.value.pageNum = 1
  fetchItems()
})

if (publishRefreshTick) {
  watch(publishRefreshTick, () => {
    if (isActive.value) {
      fetchItems()
    } else {
      needsRefresh.value = true
    }
  })
}

onMounted(() => {
  fetchItems()
})

onActivated(() => {
  isActive.value = true
  if (needsRefresh.value) {
    needsRefresh.value = false
    fetchItems()
  }
})

onDeactivated(() => {
  isActive.value = false
})
</script>

<template>
  <div class="hall-page">
    <FilterPanel
      title="失物招领"
      placeholder="搜索招领物品名称，如：水杯、学生证、充电宝..."
      v-model:activeCategoryId="activeCategoryId"
      v-model:activeSubCategoryId="activeSubCategoryId"
      @search-result="handleSearchResult"
      @search-error="handleSearchError"
      @refresh="handleRefresh"
      @reset="handleReset"
    />

    <div class="hall-content">
      <!-- 状态 1：加载失败 / 超时 -->
      <div v-if="!loading && loadError" class="error-card campus-card">
        <el-icon class="error-icon"><WarningFilled /></el-icon>
        <h3 class="error-title">网络开小差了，加载失败</h3>
        <p class="error-desc">{{ errorMessage || '服务器响应超时或网络异常，请点击下方按钮重试' }}</p>
        <div class="empty-actions">
          <el-button type="primary" round :icon="RefreshRight" @click="fetchItems">
            重新加载
          </el-button>
        </div>
      </div>

      <!-- 状态 2：接口正常返回且真的无数据 -->
      <div v-else-if="!loading && publishItems.length === 0" class="empty-card campus-card">
        <el-empty description="暂未找到符合条件的招领信息" :image-size="110">
          <div class="empty-actions">
            <el-button plain round @click="handleReset">重置筛选</el-button>
            <el-button type="primary" round @click="handlePublishFound">发布一条招领</el-button>
          </div>
        </el-empty>
      </div>

      <!-- 状态 3：加载中（骨架屏） / 正常列表 -->
      <div v-else class="list-grid">
        <SkeletonWrapper :loading="loading">
          <template #skeleton>
            <SkeletonItemListCard v-for="n in skeletonList" :key="n" />
          </template>
          <template #default>
            <ItemListCard v-for="item in publishItems" :key="item.id" :item="item" />
          </template>
        </SkeletonWrapper>
      </div>

      <Pagination
        v-if="!loading && !loadError && !isKeywordSearch && publishItems.length > 0"
        :total="total"
        :params="params"
        @page-change="onPageChange"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.hall-page {
  max-width: 1240px;
  margin: 0 auto;
  padding: 24px 24px 56px;
}

.list-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.empty-card {
  padding: 48px 20px;
}

.error-card {
  padding: 56px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  border: 1px solid #fee2e2;

  .error-icon {
    font-size: 46px;
    color: #f59e0b;
    margin-bottom: 14px;
  }

  .error-title {
    margin: 0 0 8px;
    font-size: 17px;
    font-weight: 600;
    color: #0f172a;
  }

  .error-desc {
    margin: 0 0 22px;
    font-size: 14px;
    color: #64748b;
  }
}

.empty-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

@media (max-width: 1080px) {
  .list-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .hall-page {
    padding: 16px 14px 40px;
  }

  .list-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
}

@media (max-width: 480px) {
  .list-grid {
    grid-template-columns: 1fr;
  }
}
</style>
