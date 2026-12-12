<script setup>
import { watch } from 'vue'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { connectSocket, disconnectSocket } from './utils/socket'
import { useUserStore } from '@/stores/modules/userstore'
import TopProgressBar from '@/Views/components/TopProgressBar.vue'

const userStore = useUserStore()

watch(
  () => [userStore.userInfo?.id, userStore.token],
  ([userId, token]) => {
    if (userId && token) {
      connectSocket(userStore.userInfo, token)
    } else if (!token) {
      disconnectSocket()
    }
  },
  { immediate: true }
)
</script>

<template>
  <el-config-provider :locale="zhCn">
    <TopProgressBar />
    <router-view />
  </el-config-provider>
</template>

<style scoped></style>
