<script setup>
import { watch } from 'vue'
import { connectSocket } from './utils/socket'
import { useUserStore } from '@/stores/modules/userstore'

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
  <router-view />
</template>

<style scoped></style>
