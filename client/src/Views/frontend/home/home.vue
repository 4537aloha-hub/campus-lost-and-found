<script setup>
import { ref, onMounted, onActivated, onDeactivated, inject, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { WarningFilled, RefreshRight } from '@element-plus/icons-vue'
import HomeBanner from '@/Views/frontend/home/components/HomeBanner.vue'
import HomePanel from '@/Views/frontend/home/components/HomePanel.vue'
import ItemCard from '@/Views/frontend/home/components/ItemCard.vue'
import SkeletonCard from '@/Views/frontend/home/components/SkeletonCard.vue'
import SkeletonWrapper from '@/Views/components/Skeleton/SkeletonWrapper.vue'
import FrontendNotice from '@/Views/frontend/home/components/FrontendNotice.vue'
import { getItems } from '@/api/home'
import { useUserStore } from '@/stores/modules/userstore'

defineOptions({ name: 'Home' })

const router = useRouter()
const userStore = useUserStore()
const openPublishDialog = inject('openPublishDialog', null)
const publishRefreshTick = inject('publishRefreshTick', null)

const foundList = ref([])
const lostList = ref([])
const loading = ref(true)
const loadError = ref(false)
const errorMessage = ref('')

// KeepAlive 状态管理：非激活态收到发布通知时延后至切回再刷新，避免后台并发请求
const isActive = ref(true)
const needsRefresh = ref(false)

const skeletonList = [1, 2, 3, 4]

const getData = async () => {
  loading.value = true
  loadError.value = false
  errorMessage.value = ''
  try {
    const res = await getItems()
    const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []
    foundList.value = list.filter((i) => i.type === 'found').slice(0, 8)
    lostList.value = list.filter((i) => i.type === 'lost').slice(0, 8)
  } catch (err) {
    console.error('首页获取物品列表失败:', err)
    loadError.value = true
    errorMessage.value = err?.message || '网络开小差了，加载失败'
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
    if (isActive.value) {
      getData()
    } else {
      needsRefresh.value = true
    }
  })
}

onMounted(() => {
  getData()
})

onActivated(() => {
  isActive.value = true
  if (needsRefresh.value) {
    needsRefresh.value = false
    getData()
  }
})

onDeactivated(() => {
  isActive.value = false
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
          <div v-if="loadError" class="panel-error">
            <el-icon class="error-icon"><WarningFilled /></el-icon>
            <p class="error-title">网络开小差了，加载失败</p>
            <p class="error-desc">{{ errorMessage || '服务器响应较慢或网络连接异常，请稍后重试' }}</p>
            <el-button type="primary" round :icon="RefreshRight" @click="getData">
              重新加载
            </el-button>
          </div>

          <template v-else-if="foundList.length > 0">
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
          <div v-if="loadError" class="panel-error">
            <el-icon class="error-icon"><WarningFilled /></el-icon>
            <p class="error-title">网络开小差了，加载失败</p>
            <p class="error-desc">{{ errorMessage || '服务器响应较慢或网络连接异常，请稍后重试' }}</p>
            <el-button type="primary" round :icon="RefreshRight" @click="getData">
              重新加载
            </el-button>
          </div>

          <template v-else-if="lostList.length > 0">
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

.panel-error {
  grid-column: 1 / -1;
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #fee2e2;
  padding: 40px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;

  .error-icon {
    font-size: 42px;
    color: #f59e0b;
    margin-bottom: 12px;
  }

  .error-title {
    margin: 0 0 6px;
    font-size: 16px;
    font-weight: 600;
    color: #0f172a;
  }

  .error-desc {
    margin: 0 0 18px;
    font-size: 13.5px;
    color: #64748b;
  }
}
</style>
