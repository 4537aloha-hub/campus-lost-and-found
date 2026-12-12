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
import { connectSocket, onSocketMessage } from '@/utils/socket'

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

// 统一标准化并按 ID 去重追加消息，确保发送即时上屏且与 WS 推送不重复渲染
const getMessageKeyId = (msg) => {
  const raw = msg?.id ?? msg?.message_id
  if (raw === null || raw === undefined || raw === '') return ''
  return String(raw)
}

const appendMessageUnique = (incoming) => {
  const normalizedId = getMessageKeyId(incoming)
  const normalizedMsg = {
    ...incoming,
    id: incoming.id ?? incoming.message_id ?? `local-${Date.now()}-${Math.random()}`,
    message_id: incoming.message_id ?? incoming.id ?? null,
    created_at: incoming.created_at || new Date().toISOString(),
    isMine: Number(incoming.sender_id) === Number(currentUserId.value)
  }

  // 1. 优先按权威数据库 ID 去重
  if (normalizedId && !normalizedId.startsWith('local-')) {
    const existingIdx = messages.value.findIndex((m) => getMessageKeyId(m) === normalizedId)
    if (existingIdx !== -1) {
      messages.value[existingIdx] = {
        ...messages.value[existingIdx],
        ...normalizedMsg
      }
      return
    }

    // 若本地先插入了无数据库 ID 的临时兜底消息，收到同内容同发送者的权威推送时原地升级
    const now = Date.now()
    const tempIdx = messages.value.findIndex((m) => {
      const mId = getMessageKeyId(m)
      if (!mId.startsWith('local-')) return false
      const mTime = new Date(m.created_at || 0).getTime()
      return (
        Number(m.sender_id) === Number(normalizedMsg.sender_id) &&
        m.content === normalizedMsg.content &&
        Math.abs(now - mTime) < 15000
      )
    })
    if (tempIdx !== -1) {
      messages.value[tempIdx] = normalizedMsg
      return
    }
  } else {
    // 兼容旧版后端 WS 推送不含 id 时：10 秒内同发送者同内容视为已上屏的同一条消息
    const now = Date.now()
    const dupIdx = messages.value.findIndex((m) => {
      const mTime = new Date(m.created_at || 0).getTime()
      return (
        Number(m.sender_id) === Number(normalizedMsg.sender_id) &&
        m.content === normalizedMsg.content &&
        Math.abs(now - mTime) < 10000
      )
    })
    if (dupIdx !== -1) {
      return
    }
  }

  messages.value.push(normalizedMsg)
}

let unsubscribeSocket = null

// HTTP 发送成功后立即将消息上屏，不依赖 WS 推送到达；WS 后续推送将按 ID 自动去重
const handleSendSuccess = (payload) => {
  const isObj = payload && typeof payload === 'object'
  const text = isObj ? payload.content : String(payload || '')
  const serverMsg = isObj ? payload.serverMessage : null

  appendMessageUnique({
    id: serverMsg?.id ?? serverMsg?.message_id ?? `local-${Date.now()}`,
    message_id: serverMsg?.message_id ?? serverMsg?.id ?? null,
    session_id: props.currentSession?.session_id,
    sender_id: serverMsg?.sender_id ?? currentUserId.value,
    content: serverMsg?.content ?? text,
    avatar: serverMsg?.avatar || userStore.userInfo?.avatar || '',
    username: serverMsg?.username || userStore.userInfo?.username || '我',
    created_at: serverMsg?.created_at || new Date().toISOString()
  })
}

onMounted(() => {
  // 确保全局单例 WS 已建立（若已连接则直接复用，绝不销毁重建）
  if (userStore.userInfo?.id && userStore.token) {
    connectSocket(userStore.userInfo, userStore.token)
  }

  // 订阅全局 WS 消息总线（重连后自动持续有效，切会话或卸载组件只取消订阅而不关连接）
  unsubscribeSocket = onSocketMessage((data) => {
    if (data.type !== 'new_message') return
    if (
      props.currentSession &&
      Number(data.session_id) === Number(props.currentSession.session_id)
    ) {
      appendMessageUnique({
        id: data.id ?? data.message_id,
        message_id: data.message_id ?? data.id,
        session_id: data.session_id,
        sender_id: data.sender_id,
        content: data.content,
        avatar: data.avatar,
        username: data.username,
        created_at: data.created_at || new Date().toISOString()
      })
    }
  })
})

onUnmounted(() => {
  unsubscribeSocket?.()
  unsubscribeSocket = null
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
