<script setup>
import { watch, ref, nextTick, onMounted } from 'vue'

const props = defineProps({
  messages: {
    type: Array,
    default: () => []
  }
})

const chatBodyRef = ref(null)

const scrollToBottom = async () => {
  await nextTick()
  const el = chatBodyRef.value
  if (el) {
    el.scrollTop = el.scrollHeight
  }
}

const getAvatarSrc = (avatar) => {
  if (!avatar || avatar === '/default-avatar.png') return ''
  return avatar
}

const getInitial = (name) => {
  return (name || '友').slice(0, 1).toUpperCase()
}

watch(
  () => props.messages.length,
  () => {
    scrollToBottom()
  }
)

onMounted(() => {
  scrollToBottom()
})
</script>

<template>
  <div v-if="messages.length > 0" ref="chatBodyRef" class="message-list">
    <div
      v-for="(msg, index) in messages"
      :key="msg.message_id || msg.id || index"
      class="message-row"
      :class="msg.isMine ? 'is-mine' : 'is-other'"
    >
      <template v-if="!msg.isMine">
        <el-avatar :size="36" :src="getAvatarSrc(msg.avatar)" class="msg-avatar other-avatar">
          {{ getInitial(msg.username) }}
        </el-avatar>
        <div class="msg-body">
          <div class="msg-sender">{{ msg.username || '对方' }}</div>
          <div class="bubble">{{ msg.content }}</div>
        </div>
      </template>

      <template v-else>
        <div class="msg-body mine-body">
          <div class="msg-sender">{{ msg.username || '我' }}</div>
          <div class="bubble">{{ msg.content }}</div>
        </div>
        <el-avatar :size="36" :src="getAvatarSrc(msg.avatar)" class="msg-avatar mine-avatar">
          {{ getInitial(msg.username) }}
        </el-avatar>
      </template>
    </div>
  </div>

  <div v-else class="empty-messages">
    <span class="empty-pill">暂无聊天记录，发送第一条消息核对物品细节吧</span>
  </div>
</template>

<style scoped lang="scss">
.message-list {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  scroll-behavior: smooth;
}

.message-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;

  &.is-other {
    justify-content: flex-start;
  }

  &.is-mine {
    justify-content: flex-end;
  }
}

.msg-avatar {
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 600;
  color: #ffffff;

  &.other-avatar {
    background: linear-gradient(135deg, #64748b 0%, #94a3b8 100%);
  }

  &.mine-avatar {
    background: linear-gradient(135deg, #2563eb 0%, #60a5fa 100%);
  }
}

.msg-body {
  display: flex;
  flex-direction: column;
  max-width: 68%;

  &.mine-body {
    align-items: flex-end;
  }
}

.msg-sender {
  font-size: 12px;
  color: #94a3b8;
  margin-bottom: 4px;
  padding: 0 2px;
}

.bubble {
  padding: 10px 14px;
  font-size: 14px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}

.is-other .bubble {
  background: #ffffff;
  color: #1e293b;
  border: 1px solid #e2e8f0;
  border-radius: 4px 14px 14px 14px;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.04);
}

.is-mine .bubble {
  background: #2563eb;
  color: #ffffff;
  border-radius: 14px 4px 14px 14px;
  box-shadow: 0 3px 10px rgba(37, 99, 235, 0.22);
}

.empty-messages {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;

  .empty-pill {
    font-size: 13px;
    color: #94a3b8;
    background: #ffffff;
    border: 1px solid #ebeef5;
    padding: 8px 18px;
    border-radius: 999px;
  }
}
</style>
