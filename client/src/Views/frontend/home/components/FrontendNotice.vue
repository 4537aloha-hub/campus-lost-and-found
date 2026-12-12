<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { usePublicDataStore } from '@/stores/modules/publicdata'

const props = defineProps({
  title: {
    type: String,
    default: '校园公告'
  }
})

const publicDataStore = usePublicDataStore()
const { notices: rawNotices } = storeToRefs(publicDataStore)

const defaultNotices = [
  {
    id: 'default-1',
    title: '欢迎使用校园失物招领平台，拾金不昧、互助暖心',
    content: '交接贵重物品请选择教学楼大厅、图书馆门厅或校园门卫室等公共场所当面核对。',
    tagText: '置顶',
    tagType: 'danger',
    date: ''
  }
]

const detailDialogVisible = ref(false)
const activeNotice = ref(null)

const formatDate = (rawTime) => {
  if (!rawTime) return ''
  const date = new Date(rawTime)
  if (Number.isNaN(date.getTime())) return String(rawTime).slice(0, 10)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const resolveNoticeTag = (item) => {
  if (item.is_top === 1) {
    return { tagText: '置顶', tagType: 'danger' }
  }
  if (item.priority === 3) {
    return { tagText: '紧急', tagType: 'danger' }
  }
  if (item.priority === 2) {
    return { tagText: '重要', tagType: 'warning' }
  }
  return { tagText: '通知', tagType: 'primary' }
}

const openNoticeDetail = (item) => {
  if (!item.content) return
  activeNotice.value = item
  detailDialogVisible.value = true
}

const notices = computed(() => {
  const list = rawNotices.value || []
  if (!Array.isArray(list) || list.length === 0) {
    return defaultNotices
  }
  const sorted = [...list].sort((a, b) => {
    const topDiff = (b.is_top || 0) - (a.is_top || 0)
    if (topDiff !== 0) return topDiff
    const tA = new Date(a.create_time || a.created_at || 0).getTime()
    const tB = new Date(b.create_time || b.created_at || 0).getTime()
    return tB - tA
  })

  return sorted.map((item, idx) => {
    if (typeof item === 'string') {
      return {
        id: `notice-${idx}`,
        title: item,
        content: '',
        tagText: '通知',
        tagType: 'primary',
        date: ''
      }
    }
    const { tagText, tagType } = resolveNoticeTag(item)
    return {
      id: item.id ?? `notice-${idx}`,
      title: item.title || item.content || '校园通知公告',
      content: item.content || '',
      tagText,
      tagType,
      date: formatDate(item.create_time || item.created_at || item.update_time)
    }
  })
})

const loadNotices = async () => {
  try {
    await publicDataStore.fetchNotices()
  } catch (err) {
    console.error('获取公告失败:', err)
  }
}

onMounted(() => {
  loadNotices()
})
</script>

<template>
  <section class="notice-section">
    <div class="notice-panel">
      <div class="notice-panel-header">
        <span class="header-bar"></span>
        <h2 class="header-title">{{ title }}</h2>
      </div>

      <ul class="notice-list">
        <li
          v-for="item in notices"
          :key="item.id"
          class="notice-item"
          :class="{ clickable: Boolean(item.content) }"
          @click="openNoticeDetail(item)"
        >
          <div class="notice-main">
            <el-tag
              :type="item.tagType"
              size="small"
              effect="light"
              class="notice-tag"
            >
              {{ item.tagText }}
            </el-tag>
            <span class="notice-title" :title="item.title">{{ item.title }}</span>
          </div>
          <span v-if="item.date" class="notice-date">{{ item.date }}</span>
        </li>
      </ul>
    </div>

    <el-dialog
      v-model="detailDialogVisible"
      :title="activeNotice?.title || '公告详情'"
      width="520px"
    >
      <div v-if="activeNotice" class="notice-dialog-body">
        <div class="dialog-meta">
          <el-tag :type="activeNotice.tagType" size="small" effect="light">
            {{ activeNotice.tagText }}
          </el-tag>
          <span v-if="activeNotice.date" class="dialog-date">
            发布日期：{{ activeNotice.date }}
          </span>
        </div>
        <p class="dialog-content">{{ activeNotice.content }}</p>
      </div>
    </el-dialog>
  </section>
</template>

<style scoped lang="scss">
.notice-section {
  max-width: 1240px;
  margin: 24px auto 0;
  padding: 0 24px;
}

.notice-panel {
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #ebeef5;
  padding: 18px 24px;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.notice-panel-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 14px;
  border-bottom: 1px solid #f1f5f9;

  .header-bar {
    width: 4px;
    height: 18px;
    border-radius: 999px;
    background: #2563eb;
    flex-shrink: 0;
  }

  .header-title {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.2;
  }
}

.notice-list {
  list-style: none;
  margin: 0;
  padding: 4px 0 0;
}

.notice-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 8px;
  border-bottom: 1px solid #f8fafc;
  border-radius: 8px;
  transition: background-color 0.2s ease;

  &:last-child {
    border-bottom: none;
  }

  &.clickable {
    cursor: pointer;

    &:hover {
      background-color: #f8fafc;

      .notice-title {
        color: #2563eb;
      }
    }
  }
}

.notice-main {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;

  .notice-tag {
    flex-shrink: 0;
    font-weight: 500;
  }

  .notice-title {
    font-size: 14px;
    color: #1e293b;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: color 0.2s ease;
  }
}

.notice-date {
  font-size: 13px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.notice-dialog-body {
  .dialog-meta {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 14px;

    .dialog-date {
      font-size: 13px;
      color: #94a3b8;
    }
  }

  .dialog-content {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.75;
    color: #334155;
    white-space: pre-wrap;
  }
}

@media (max-width: 768px) {
  .notice-section {
    padding: 0 14px;
    margin-top: 16px;
  }

  .notice-panel {
    padding: 14px 16px;
  }

  .notice-item {
    padding: 10px 4px;
    gap: 10px;
  }
}
</style>
