<script setup>
import { ref, provide, nextTick, defineAsyncComponent, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import LayoutHeader from './components/LayoutHeader.vue'
import { scheduleCoreFrontendPreload } from '@/utils/routePreload'

// 发布弹窗包含表单/级联/上传组件，按需异步加载，不计入首页首屏体积
const PublishItems = defineAsyncComponent(() =>
  import('@/Views/frontend/user/components/PublishItems.vue')
)

const route = useRoute()
const publishDialogRef = ref(null)
const publishMounted = ref(false)
const pendingPublishOptions = ref(null)
const publishRefreshTick = ref(0)
let cancelPreload = null

const openPublishDialog = async (options = {}) => {
  if (!publishMounted.value) {
    pendingPublishOptions.value = options
    publishMounted.value = true
    await nextTick()
  }
  if (publishDialogRef.value?.open) {
    pendingPublishOptions.value = null
    publishDialogRef.value.open(options)
  }
}

const handlePublishDialogMounted = () => {
  if (pendingPublishOptions.value && publishDialogRef.value?.open) {
    const opts = pendingPublishOptions.value
    pendingPublishOptions.value = null
    publishDialogRef.value.open(opts)
  }
}

const handlePublishSuccess = () => {
  publishRefreshTick.value += 1
}

provide('openPublishDialog', openPublishDialog)
provide('publishRefreshTick', publishRefreshTick)

onMounted(() => {
  // 在 window load 完成并延迟 3000ms 后再静默预加载前台核心路由，不抢占首屏带宽
  cancelPreload = scheduleCoreFrontendPreload(route.path)
})

onUnmounted(() => {
  cancelPreload?.()
})
</script>

<template>
  <div class="frontend-layout">
    <!-- 单一吸顶全局导航栏 -->
    <LayoutHeader @open-publish="openPublishDialog()" />

    <!-- 主内容区域：缓存首页、失物中心、招领大厅，避免切页重复请求 -->
    <main class="layout-main">
      <router-view v-slot="{ Component }">
        <KeepAlive :include="['Home', 'LostList', 'FoundList']">
          <component :is="Component" />
        </KeepAlive>
      </router-view>
    </main>

    <!-- 全局发布信息弹窗（首次点击发布时按需加载） -->
    <PublishItems
      v-if="publishMounted"
      ref="publishDialogRef"
      @vue:mounted="handlePublishDialogMounted"
      @success="handlePublishSuccess"
    />
  </div>
</template>

<style scoped lang="scss">
.frontend-layout {
  min-height: 100vh;
  background-color: #f5f7fa;
  display: flex;
  flex-direction: column;
}

.layout-main {
  flex: 1;
  width: 100%;
}
</style>
