<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Promotion } from '@element-plus/icons-vue'
import { sendMessage } from '@/api/chat'

const props = defineProps({
  sessionId: {
    type: Number,
    default: null
  }
})

const emit = defineEmits(['send-success'])

const content = ref('')
const sending = ref(false)

const isDisabled = computed(() => !props.sessionId || !content.value.trim() || sending.value)

const handleKeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    handleSendMessage()
  }
}

const handleSendMessage = async () => {
  const trimmed = content.value.trim()
  if (!props.sessionId || !trimmed || sending.value) return

  sending.value = true
  try {
    const res = await sendMessage({
      session_id: props.sessionId,
      content: trimmed
    })
    emit('send-success', {
      content: trimmed,
      serverMessage: res?.data || null
    })
    content.value = ''
  } catch (err) {
    if (!err?._toastShown) {
      ElMessage.error(err?.message || '发送消息失败')
    }
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="chat-input-box">
    <el-input
      v-model="content"
      type="textarea"
      :rows="3"
      resize="none"
      placeholder="输入消息核对物品特征...（Enter 发送，Shift + Enter 换行）"
      class="msg-textarea"
      @keydown="handleKeydown"
    />

    <div class="input-toolbar">
      <span class="shortcut-tip">按 Enter 快速发送，Shift + Enter 换行</span>
      <el-button
        type="primary"
        round
        size="default"
        :icon="Promotion"
        :loading="sending"
        :disabled="isDisabled"
        @click="handleSendMessage"
      >
        发送
      </el-button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.chat-input-box {
  background: #ffffff;
  border-top: 1px solid #ebeef5;
  padding: 12px 16px 14px;
  flex-shrink: 0;
}

.msg-textarea {
  :deep(.el-textarea__inner) {
    border: none;
    box-shadow: none;
    padding: 4px 2px;
    font-size: 14px;
    line-height: 1.55;
    color: #1e293b;
    background: transparent;

    &:focus {
      box-shadow: none;
    }
  }
}

.input-toolbar {
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  .shortcut-tip {
    font-size: 12px;
    color: #94a3b8;
  }
}

@media (max-width: 600px) {
  .input-toolbar .shortcut-tip {
    display: none;
  }

  .input-toolbar {
    justify-content: flex-end;
  }
}
</style>
