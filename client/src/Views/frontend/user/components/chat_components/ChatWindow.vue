<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Link, CircleCheck } from '@element-plus/icons-vue'
import MessageList from './MessageList.vue'
import ChatInput from './ChatInput.vue'
import AppImage from '@/Views/components/AppImage.vue'
import { getMessage } from '@/api/chat'
import { getItemDetail } from '@/api/home'
import { applyClaim } from '@/api/user'
import { useUserStore } from '@/stores/modules/userstore'
import { getSocket, waitSocket } from '@/utils/socket'

const props = defineProps({
  currentSession: {
    type: Object,
    default: () => null
  }
})

const router = useRouter()
const userStore = useUserStore()
const currentUserId = computed(() => userStore.userInfo?.id)

const messages = ref([])
const itemContext = ref(null)
const loadingMessages = ref(false)

const isItemClaimed = computed(
  () => itemContext.value?.status === 'claimed' || itemContext.value?.status === 0
)

const isOwnItem = computed(() => itemContext.value?.user_id === currentUserId.value)

const itemDetailPath = computed(() => {
  if (!props.currentSession?.item_id) return ''
  const type = itemContext.value?.type || 'found'
  return `/detail/${type}/${props.currentSession.item_id}`
})

const peerName = computed(() => {
  if (!props.currentSession) return ''
  return props.currentSession.user1_id === currentUserId.value
    ? props.currentSession.user2_name
    : props.currentSession.user1_name
})

const loadItemContext = async (itemId) => {
  if (!itemId) {
    itemContext.value = null
    return
  }
  try {
    const detail = await getItemDetail(itemId)
    itemContext.value = detail || null
  } catch {
    itemContext.value = null
  }
}

const handleClaim = async () => {
  if (!props.currentSession?.item_id) return
  try {
    await ElMessageBox.confirm(
      '经过双方在线核对确认后，是否立即提交该物品的认领申请？',
      '发起认领申请',
      {
        confirmButtonText: '确认提交',
        cancelButtonText: '取消',
        type: 'info'
      }
    )
    await applyClaim(props.currentSession.item_id)
    ElMessage.success('认领申请已发送，请等待对方确认')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error?.message || '认领申请提交失败')
    }
  }
}

watch(
  () => props.currentSession,
  async (newSession) => {
    if (!newSession) {
      messages.value = []
      itemContext.value = null
      return
    }

    loadingMessages.value = true
    loadItemContext(newSession.item_id)
    try {
      const res = await getMessage({ session_id: newSession.session_id })
      const list = Array.isArray(res?.data) ? res.data : []
      messages.value = list.map((msg) => ({
        ...msg,
        isMine: msg.sender_id === currentUserId.value
      }))
    } catch (err) {
      console.error('获取聊天记录失败:', err)
    } finally {
      loadingMessages.value = false
    }
  },
  { immediate: true }
)

let wsHandler = null

const attachWebSocketListener = () => {
  const ws = getSocket()
  if (!ws) return

  wsHandler = (event) => {
    try {
      const data = JSON.parse(event.data)
      if (data.type === 'new_message') {
        if (props.currentSession && data.session_id === props.currentSession.session_id) {
          messages.value.push({
            id: `ws-${Date.now()}-${Math.random()}`,
            sender_id: data.sender_id,
            content: data.content,
            avatar: data.avatar,
            username: data.username,
            created_at: new Date().toISOString(),
            isMine: data.sender_id === currentUserId.value
          })
        }
      }
    } catch (err) {
      console.error('解析 WebSocket 消息失败:', err)
    }
  }

  ws.addEventListener('message', wsHandler)
}

const removeWebSocketListener = () => {
  const ws = getSocket()
  if (ws && wsHandler) {
    ws.removeEventListener('message', wsHandler)
  }
}

// 发送成功后若 WS 未连接，做本地兜底回显
const handleSendSuccess = (content) => {
  const ws = getSocket()
  if (!ws || ws.readyState !== 1) {
    messages.value.push({
      id: `local-${Date.now()}`,
      sender_id: currentUserId.value,
      content,
      avatar: userStore.userInfo?.avatar,
      username: userStore.userInfo?.username,
      created_at: new Date().toISOString(),
      isMine: true
    })
  }
}

onMounted(async () => {
  try {
    await waitSocket()
    attachWebSocketListener()
  } catch (err) {
    console.warn('WebSocket 尚未建立:', err)
  }
})

onUnmounted(() => {
  removeWebSocketListener()
})
</script>

<template>
  <div class="chat-window">
    <template v-if="currentSession">
      <!-- 顶部会话对象与关联物品上下文卡片 -->
      <div class="chat-top-area">
        <div class="peer-bar">
          <span class="peer-title">{{ peerName || '校园会话' }}</span>
          <span class="peer-tip">请核对物品细节并在校内公共场所完成交接</span>
        </div>

        <!-- 关联物品上下文卡片 -->
        <div class="item-context-card">
          <div class="context-thumb">
            <AppImage
              :src="currentSession.item_picture || itemContext?.picture"
              compact
              radius="8px"
            />
          </div>

          <div class="context-info">
            <div class="context-title-row">
              <span class="context-title" :title="currentSession.item_title">
                {{ currentSession.item_title || itemContext?.title || '关联物品' }}
              </span>
              <el-tag
                :type="isItemClaimed ? 'info' : 'success'"
                effect="light"
                round
                size="small"
              >
                {{ isItemClaimed ? '已认领' : '待认领' }}
              </el-tag>
            </div>
            <div v-if="itemContext?.location" class="context-sub">
              地点：{{ itemContext.location }}
            </div>
          </div>

          <div class="context-actions">
            <el-button
              v-if="itemDetailPath"
              link
              type="primary"
              size="small"
              :icon="Link"
              @click="router.push(itemDetailPath)"
            >
              查看详情
            </el-button>
            <el-button
              v-if="!isOwnItem"
              type="primary"
              plain
              round
              size="small"
              :icon="CircleCheck"
              :disabled="isItemClaimed"
              @click="handleClaim"
            >
              {{ isItemClaimed ? '已认领' : '认领物品' }}
            </el-button>
          </div>
        </div>
      </div>

      <!-- 消息气泡列表 -->
      <div class="message-container" v-loading="loadingMessages">
        <MessageList :messages="messages" />
      </div>

      <!-- 底部消息输入区 -->
      <ChatInput
        :session-id="currentSession.session_id"
        @send-success="handleSendSuccess"
      />
    </template>

    <div v-else class="no-session-placeholder">
      <el-empty description="从左侧选择一个会话开始沟通" :image-size="100" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.chat-window {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #f8fafc;
}

.chat-top-area {
  background: #ffffff;
  border-bottom: 1px solid #ebeef5;
  padding: 12px 20px 14px;
  flex-shrink: 0;
}

.peer-bar {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;

  .peer-title {
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
  }

  .peer-tip {
    font-size: 12px;
    color: #94a3b8;
  }
}

.item-context-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;

  .context-thumb {
    width: 46px;
    height: 46px;
    flex-shrink: 0;
    border-radius: 8px;
    overflow: hidden;
  }

  .context-info {
    flex: 1;
    min-width: 0;

    .context-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .context-title {
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .context-sub {
      margin-top: 3px;
      font-size: 12px;
      color: #64748b;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .context-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }
}

.message-container {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.no-session-placeholder {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
}

@media (max-width: 640px) {
  .peer-bar .peer-tip {
    display: none;
  }

  .item-context-card {
    flex-wrap: wrap;
    padding: 8px 10px;

    .context-actions {
      width: 100%;
      justify-content: flex-end;
    }
  }
}
</style>
