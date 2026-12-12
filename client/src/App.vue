<script setup>
import { watch } from 'vue'
import { connectSocket } from './utils/socket'
import { useUserStore } from '@/stores/modules/userstore'
import TopProgressBar from '@/Views/components/TopProgressBar.vue'

const userStore = useUserStore()

watch(
  () => [userStore.userInfo?.id, userStore.token],
  ([userId, token]) => {
    if (userId && token) {
      connectSocket(userStore.userInfo, token)
    }
  },
  { immediate: true }
)
</script>

<template>
  <TopProgressBar />
  <router-view />
</template>

<style scoped></style>
