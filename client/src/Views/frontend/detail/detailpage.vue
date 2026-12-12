<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getItemDetail } from '@/api/home'
import ItemDetail from './components/ItemDetail.vue'
import SkeletonDetail from './components/SkeletonDetail.vue'

const route = useRoute()
const router = useRouter()

const item = ref(null)
const loading = ref(true)
const loadError = ref(false)

const getItemData = async () => {
  loading.value = true
  loadError.value = false
  try {
    const res = await getItemDetail(route.params.id)
    item.value = res || null
    if (!item.value) {
      loadError.value = true
    }
  } catch (err) {
    console.error('获取物品详情失败:', err)
    loadError.value = true
  } finally {
    loading.value = false
  }
}

watch(
  () => route.params.id,
  (newId) => {
    if (newId) getItemData()
  }
)

onMounted(() => {
  getItemData()
})
</script>

<template>
  <SkeletonDetail v-if="loading" />
  <div v-else-if="loadError || !item" class="error-wrap">
    <div class="campus-card error-card">
      <el-empty description="该物品信息不存在或已被删除" :image-size="110">
        <el-button type="primary" round @click="router.push('/home')">返回首页</el-button>
      </el-empty>
    </div>
  </div>
  <ItemDetail v-else :item="item" />
</template>

<style scoped lang="scss">
.error-wrap {
  max-width: 1140px;
  margin: 32px auto;
  padding: 0 24px;
}

.error-card {
  padding: 48px 20px;
}
</style>
