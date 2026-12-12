<script setup>
import { ref, onMounted, inject, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import HomeBanner from '@/Views/frontend/home/components/HomeBanner.vue'
import HomePanel from '@/Views/frontend/home/components/HomePanel.vue'
import ItemCard from '@/Views/frontend/home/components/ItemCard.vue'
import SkeletonCard from '@/Views/frontend/home/components/SkeletonCard.vue'
import SkeletonWrapper from '@/Views/components/Skeleton/SkeletonWrapper.vue'
import FrontendNotice from '@/Views/frontend/home/components/FrontendNotice.vue'
import { getItems } from '@/api/home'
import { useUserStore } from '@/stores/modules/userstore'

const router = useRouter()
const userStore = useUserStore()
const openPublishDialog = inject('openPublishDialog', null)
const publishRefreshTick = inject('publishRefreshTick', null)

const foundList = ref([])
const lostList = ref([])
const loading = ref(true)

const skeletonList = [1, 2, 3, 4]

const getData = async () => {
  loading.value = true
  try {
    const res = await getItems()
    const list = Array.isArray(res) ? res : []
    foundList.value = list.filter((i) => i.type === 'found').slice(0, 8)
    lostList.value = list.filter((i) => i.type === 'lost').slice(0, 8)
  } catch (err) {
    console.error('首页获取物品列表失败:', err)
  } finally {
    loading.value = false
  }
}

const handleQuickPublish = (defaultType) => {
  if (!userStore.token) {
    ElMessage.warning('请先登录后再发布信息')
    router.push('/login')
    return
  }
  openPublishDialog?.({ defaultType })
}

if (publishRefreshTick) {
  watch(publishRefreshTick, () => {
    getData()
  })
}

onMounted(() => {
  getData()
})
</script>

<template>
  <div class="home-page">
    <!-- 轮播图与校园互助引导 -->
    <HomeBanner />

    <!-- 校园公告独立展示面板 -->
    <FrontendNotice />

    <!-- 最新招领 -->
    <HomePanel
      title="最新招领"
      subtitle="热心同学捡到的物品，快来看看有没有你的"
      more-link="/publish"
      more-text="进入招领大厅"
      accent="#2563eb"
    >
      <SkeletonWrapper :loading="loading">
        <template #skeleton>
          <SkeletonCard v-for="n in skeletonList" :key="n" />
        </template>

        <template #default>
          <template v-if="foundList.length > 0">
            <ItemCard v-for="item in foundList" :key="item.id" :item="item" />
          </template>
          <div v-else class="panel-empty">
            <el-empty description="暂无最新招领信息" :image-size="90">
              <el-button type="primary" round @click="handleQuickPublish('found')">
                发布一条招领
              </el-button>
            </el-empty>
          </div>
        </template>
      </SkeletonWrapper>
    </HomePanel>

    <!-- 最新失物 -->
    <HomePanel
      title="最新失物"
      subtitle="同学们正在焦急寻找的物品，有线索请及时联系"
      more-link="/lost"
      more-text="进入失物中心"
      accent="#f59e0b"
    >
      <SkeletonWrapper :loading="loading">
        <template #skeleton>
          <SkeletonCard v-for="n in skeletonList" :key="n" />
        </template>

        <template #default>
          <template v-if="lostList.length > 0">
            <ItemCard v-for="item in lostList" :key="item.id" :item="item" />
          </template>
          <div v-else class="panel-empty">
            <el-empty description="暂无最新寻物启事" :image-size="90">
              <el-button type="primary" round @click="handleQuickPublish('lost')">
                发布寻物启事
              </el-button>
            </el-empty>
          </div>
        </template>
      </SkeletonWrapper>
    </HomePanel>
  </div>
</template>

<style scoped lang="scss">
.home-page {
  padding-bottom: 48px;
}

.panel-empty {
  grid-column: 1 / -1;
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #ebeef5;
  padding: 24px 0;
}
</style>
