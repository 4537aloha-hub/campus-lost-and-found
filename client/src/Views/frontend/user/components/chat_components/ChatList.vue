<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Goods } from '@element-plus/icons-vue'
import { getSessionList, deleteSession } from '@/api/chat'
import { useUserStore } from '@/stores/modules/userstore'
import { shortDateFormat } from '@/utils/deteFormat'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const emit = defineEmits(['select-session', 'delete-session'])

const sessionList = ref([])
const selectedSessionId = ref(null)
const loading = ref(false)

const currentUserId = computed(() => userStore.userInfo?.id)

const contextMenu = ref({
  visible: false,
  x: 0,
  y: 0,
  session: null
})

const getPeerName = (item) => {
  return item.user1_id === currentUserId.value ? item.user2_name : item.user1_name
}

const getPeerInitial = (item) => {
  const name = getPeerName(item) || '友'
  return name.slice(0, 1).toUpperCase()
}

const getPeerAvatar = (item) => {
  const avatar = item.user1_id === currentUserId.value ? item.user2_avatar : item.user1_avatar
  if (!avatar || avatar === '/default-avatar.png') return ''
  return avatar
}

const handleSelect = (item) => {
  selectedSessionId.value = item.session_id
  router.replace({
    query: {
      session_id: item.session_id
    }
  })
  emit('select-session', item)
}

const handleDelete = async (item) => {
  if (!item || !item.session_id) return
  contextMenu.value.visible = false

  try {
    await ElMessageBox.confirm('确定从消息列表中移除该会话吗？', '移除会话', {
      confirmButtonText: '确认移除',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const removedIndex = sessionList.value.findIndex((s) => s.session_id === item.session_id)
    await deleteSession(item.session_id)
    sessionList.value = sessionList.value.filter((s) => s.session_id !== item.session_id)
    emit('delete-session', item.session_id)

    if (selectedSessionId.value === item.session_id) {
      const nextSession =
        sessionList.value[removedIndex] || sessionList.value[removedIndex - 1] || null
      selectedSessionId.value = nextSession ? nextSession.session_id : null
      router.replace({
        query: nextSession ? { session_id: nextSession.session_id } : {}
      })
      emit('select-session', nextSession)
    }

    ElMessage.success('会话已移除')
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error(err?.message || '移除会话失败')
    }
  }
}

const handleRightClick = (e, item) => {
  contextMenu.value = {
    visible: true,
    x: e.clientX,
    y: e.clientY,
    session: item
  }
}

const closeContextMenu = () => {
  contextMenu.value.visible = false
}

const fetchSessions = async () => {
  loading.value = true
  try {
    const res = await getSessionList()
    sessionList.value = Array.isArray(res?.data) ? res.data : []

    const querySessionId = route.query.session_id ? Number(route.query.session_id) : null
    if (querySessionId) {
      const matched = sessionList.value.find((item) => item.session_id === querySessionId)
      if (matched) {
        selectedSessionId.value = matched.session_id
        emit('select-session', matched)
        return
      }
    }

    if (sessionList.value.length > 0 && !selectedSessionId.value) {
      const first = sessionList.value[0]
      selectedSessionId.value = first.session_id
      emit('select-session', first)
    }
  } catch (err) {
    console.error('获取会话列表失败:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  window.addEventListener('click', closeContextMenu)
  fetchSessions()
})

onUnmounted(() => {
  window.removeEventListener('click', closeContextMenu)
})
</script>

<template>
  <aside class="chat-list-panel" v-loading="loading">
    <div class="list-header">
      <span class="list-title">会话列表</span>
      <span class="list-count">{{ sessionList.length }}</span>
    </div>

    <div v-if="sessionList.length > 0" class="list-scroll">
      <div
        v-for="item in sessionList"
        :key="item.session_id"
        class="chat-item"
        :class="{ active: selectedSessionId === item.session_id }"
        @click="handleSelect(item)"
        @contextmenu.prevent="handleRightClick($event, item)"
      >
        <el-avatar :size="42" :src="getPeerAvatar(item)" class="peer-avatar">
          {{ getPeerInitial(item) }}
        </el-avatar>

        <div class="item-info">
          <div class="info-top">
            <span class="peer-name">{{ getPeerName(item) || '校园用户' }}</span>
            <span class="last-time">{{ shortDateFormat(item.last_time) }}</span>
          </div>

          <div v-if="item.item_title" class="item-tag-row">
            <el-icon><Goods /></el-icon>
            <span class="item-tag-text">{{ item.item_title }}</span>
          </div>

          <div class="last-msg">
            {{ item.last_message || '暂无聊天消息，快打个招呼吧' }}
          </div>
        </div>

        <button
          type="button"
          class="delete-btn"
          title="移除会话"
          @click.stop="handleDelete(item)"
        >
          <el-icon><Delete /></el-icon>
        </button>
      </div>
    </div>

    <div v-else class="empty-list">
      <el-empty description="暂无会话记录" :image-size="76" />
    </div>

    <!-- 右键菜单 -->
    <div
      v-if="contextMenu.visible"
      class="context-menu"
      :style="{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }"
    >
      <button type="button" class="context-item danger" @click="handleDelete(contextMenu.session)">
        <el-icon><Delete /></el-icon>
        <span>从消息列表中移除</span>
      </button>
    </div>
  </aside>
</template>

<style scoped lang="scss">
.chat-list-panel {
  width: 286px;
  flex-shrink: 0;
  border-right: 1px solid #ebeef5;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.list-header {
  height: 56px;
  padding: 0 18px;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;

  .list-title {
    font-size: 15px;
    font-weight: 700;
    color: #0f172a;
  }

  .list-count {
    font-size: 12px;
    font-weight: 600;
    color: #2563eb;
    background: #eff6ff;
    padding: 2px 8px;
    border-radius: 999px;
  }
}

.list-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.chat-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 12px 10px;
  border-radius: 10px;
  cursor: pointer;
  margin-bottom: 4px;
  transition: background 0.2s ease;

  &:hover {
    background: #f8fafc;

    .delete-btn {
      opacity: 1;
    }
  }

  &.active {
    background: #eff6ff;

    .peer-name {
      color: #1d4ed8;
    }
  }

  .peer-avatar {
    flex-shrink: 0;
    background: linear-gradient(135deg, #2563eb 0%, #60a5fa 100%);
    color: #ffffff;
    font-weight: 600;
  }

  .item-info {
    flex: 1;
    min-width: 0;
  }

  .info-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-bottom: 3px;

    .peer-name {
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .last-time {
      font-size: 11px;
      color: #94a3b8;
      flex-shrink: 0;
    }
  }

  .item-tag-row {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    padding: 1px 6px;
    border-radius: 4px;
    background: #f1f5f9;
    color: #475569;
    font-size: 11px;
    margin-bottom: 4px;

    .item-tag-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .last-msg {
    font-size: 12px;
    color: #94a3b8;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .delete-btn {
    position: absolute;
    right: 8px;
    bottom: 8px;
    width: 24px;
    height: 24px;
    border-radius: 6px;
    border: none;
    background: rgba(255, 255, 255, 0.92);
    color: #94a3b8;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0;
    transition: all 0.2s ease;

    &:hover {
      background: #fee2e2;
      color: #ef4444;
    }
  }
}

.empty-list {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.context-menu {
  position: fixed;
  z-index: 2000;
  background: #ffffff;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  padding: 6px;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.12);

  .context-item {
    border: none;
    background: transparent;
    padding: 8px 12px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    cursor: pointer;

    &.danger {
      color: #ef4444;
      &:hover {
        background: #fef2f2;
      }
    }
  }
}

@media (max-width: 720px) {
  .chat-list-panel {
    width: 84px;

    .list-header {
      padding: 0 8px;
      justify-content: center;

      .list-count {
        display: none;
      }
    }

    .chat-item {
      justify-content: center;
      padding: 10px 4px;

      .item-info,
      .delete-btn {
        display: none;
      }
    }
  }
}
</style>
