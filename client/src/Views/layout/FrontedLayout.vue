<script setup>
import { ref, provide } from 'vue'
import LayoutHeader from './components/LayoutHeader.vue'
import PublishItems from '@/Views/frontend/user/components/PublishItems.vue'

const publishDialogRef = ref(null)
const publishRefreshTick = ref(0)

const openPublishDialog = (options = {}) => {
  publishDialogRef.value?.open(options)
}

const handlePublishSuccess = () => {
  publishRefreshTick.value += 1
}

provide('openPublishDialog', openPublishDialog)
provide('publishRefreshTick', publishRefreshTick)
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

    <!-- 全局发布信息弹窗 -->
    <PublishItems ref="publishDialogRef" @success="handlePublishSuccess" />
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
