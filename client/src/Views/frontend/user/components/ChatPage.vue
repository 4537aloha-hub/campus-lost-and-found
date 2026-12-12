<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import ChatList from '@/Views/frontend/user/components/chat_components/ChatList.vue'
import ChatWindow from '@/Views/frontend/user/components/chat_components/ChatWindow.vue'
import { useUserStore } from '@/stores/modules/userstore'

const router = useRouter()
const userStore = useUserStore()

const currentSession = ref(null)

const handleSelectSession = (session) => {
  currentSession.value = session
}

const handleDeleteSession = (sessionId) => {
  if (currentSession.value?.session_id === sessionId) {
    currentSession.value = null
  }
}
</script>

<template>
  <div v-if="!userStore.token" class="empty-box campus-card">
    <el-empty description="请先登录后再使用在线沟通功能">
      <el-button type="primary" round @click="router.push('/login')">前往登录</el-button>
    </el-empty>
  </div>

  <section v-else class="chat-shell campus-card">
    <ChatList
      @select-session="handleSelectSession"
      @delete-session="handleDeleteSession"
    />
    <ChatWindow :current-session="currentSession" />
  </section>
</template>

<style scoped lang="scss">
.chat-shell {
  width: 100%;
  height: calc(100vh - 136px);
  min-height: 540px;
  max-height: 760px;
  display: flex;
  overflow: hidden;
  background: #ffffff;
}

.empty-box {
  width: 100%;
  padding: 64px 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 768px) {
  .chat-shell {
    height: calc(100vh - 180px);
    min-height: 460px;
  }
}
</style>
