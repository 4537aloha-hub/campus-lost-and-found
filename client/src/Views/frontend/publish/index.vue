<script setup>
import { onMounted, ref, watch, inject } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getPublishItemsByCategoryId } from '@/api/home'
import { useUserStore } from '@/stores/modules/userstore'
import FilterPanel from '@/Views/components/FilterPanel.vue'
import ItemListCard from '@/Views/components/ItemListCard.vue'
import SkeletonWrapper from '@/Views/components/Skeleton/SkeletonWrapper.vue'
import SkeletonItemListCard from '@/Views/components/SkeletonItemListCard.vue'
import Pagination from '@/Views/components/Pagination.vue'

const router = useRouter()
const userStore = useUserStore()
const openPublishDialog = inject('openPublishDialog', null)
const publishRefreshTick = inject('publishRefreshTick', null)

const activeCategoryId = ref(null)
const activeSubCategoryId = ref(null)
const publishItems = ref([])
const loading = ref(true)
const isKeywordSearch = ref(false)
const total = ref(0)

const params = ref({
  pageNum: 1,
  pageSize: 12
})

const skeletonList = [1, 2, 3, 4, 5, 6, 7, 8]

const fetchItems = async () => {
  loading.value = true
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
  } finally {
    loading.value = false
  }
}

const handleSearchResult = ({ list }) => {
  isKeywordSearch.value = true
  const filtered = (list || []).filter(
    (item) => item.type === 'found' && item.audit_status === 1
  )
  publishItems.value = filtered
  total.value = filtered.length
  params.value.pageNum = 1
}

const handleReset = () => {
  activeCategoryId.value = null
  activeSubCategoryId.value = null
  params.value.pageNum = 1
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
  params.value.pageNum = 1
  fetchItems()
})

if (publishRefreshTick) {
  watch(publishRefreshTick, () => {
    fetchItems()
  })
}

onMounted(() => {
  fetchItems()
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
      @reset="handleReset"
    />

    <div class="hall-content">
      <div v-if="!loading && publishItems.length === 0" class="empty-card campus-card">
        <el-empty description="暂未找到符合条件的招领信息" :image-size="110">
          <div class="empty-actions">
            <el-button plain round @click="handleReset">重置筛选</el-button>
            <el-button type="primary" round @click="handlePublishFound">发布一条招领</el-button>
          </div>
        </el-empty>
      </div>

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
        v-if="!isKeywordSearch && publishItems.length > 0"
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
