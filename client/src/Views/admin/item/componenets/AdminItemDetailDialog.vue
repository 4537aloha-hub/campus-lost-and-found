<script setup>
import { computed } from 'vue'
import dayjs from 'dayjs'
import {
  Hash,
  Tag,
  CheckCircle2,
  MapPin,
  Phone,
  User,
  Clock,
  Layers,
  Image as ImageIcon,
  Trash2,
  RotateCcw,
  FileText
} from 'lucide-vue-next'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  item: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['close', 'closed', 'action'])

const hasValidPicture = computed(() => {
  const raw = props.item?.picture
  if (!raw || typeof raw !== 'string') return false
  const trimmed = raw.trim()
  return Boolean(trimmed && trimmed !== 'null' && trimmed !== 'undefined')
})

const getStatusText = (status) => {
  const statusMap = {
    unclaimed: '未认领',
    claimed: '已认领',
    completed: '已完成'
  }
  return statusMap[status] || status || '--'
}

const getStatusPillClass = (status) => {
  const map = {
    unclaimed: 'amber',
    claimed: 'green',
    completed: 'blue'
  }
  return map[status] || 'slate'
}

const getTypeText = (type) => {
  return type === 'lost' ? '失物' : '招领'
}

const isDeleted = computed(() => props.item?.is_deleted == 1)

const handleClose = () => {
  emit('close')
}

const handleAction = () => {
  if (!props.item) return
  emit('action', props.item)
}
</script>

<template>
  <el-drawer
    :model-value="visible"
    title="物品详情"
    direction="rtl"
    size="520px"
    class="admin-detail-drawer"
    append-to-body
    @close="handleClose"
    @closed="() => emit('closed')"
  >
    <div v-if="item && Object.keys(item).length" class="drawer-body">
      <!-- 顶部 16:9 图片预览区 -->
      <div class="preview-box">
        <el-image
          v-if="hasValidPicture"
          :src="item.picture"
          :preview-src-list="[item.picture]"
          fit="cover"
          preview-teleported
          hide-on-click-modal
          class="preview-image"
        >
          <template #error>
            <div class="preview-placeholder">
              <ImageIcon :size="28" :stroke-width="1.5" />
              <span>图片加载失败</span>
            </div>
          </template>
        </el-image>
        <div v-else class="preview-placeholder">
          <ImageIcon :size="28" :stroke-width="1.5" />
          <span>暂无物品图片</span>
        </div>
      </div>

      <!-- 标题与核心标签 -->
      <div class="title-block">
        <h3 class="item-title">{{ item.title || '未命名物品' }}</h3>
        <div class="badge-row">
          <span :class="['detail-pill', item.type === 'lost' ? 'rose' : 'green']">
            {{ getTypeText(item.type) }}
          </span>
          <span :class="['detail-pill', getStatusPillClass(item.status)]">
            {{ getStatusText(item.status) }}
          </span>
          <span v-if="isDeleted" class="detail-pill slate">已删除</span>
        </div>
      </div>

      <!-- 双列信息网格 -->
      <div class="info-grid">
        <div class="info-cell">
          <div class="cell-label">
            <Hash :size="13" :stroke-width="1.75" />
            <span>物品 ID</span>
          </div>
          <div class="cell-value tabular-nums">#{{ item.id }}</div>
        </div>

        <div class="info-cell">
          <div class="cell-label">
            <Tag :size="13" :stroke-width="1.75" />
            <span>物品类型</span>
          </div>
          <div class="cell-value">{{ getTypeText(item.type) }}</div>
        </div>

        <div class="info-cell">
          <div class="cell-label">
            <CheckCircle2 :size="13" :stroke-width="1.75" />
            <span>认领状态</span>
          </div>
          <div class="cell-value">{{ getStatusText(item.status) }}</div>
        </div>

        <div class="info-cell">
          <div class="cell-label">
            <MapPin :size="13" :stroke-width="1.75" />
            <span>地点</span>
          </div>
          <div class="cell-value">{{ item.location || '未指定' }}</div>
        </div>

        <div class="info-cell">
          <div class="cell-label">
            <Phone :size="13" :stroke-width="1.75" />
            <span>联系方式</span>
          </div>
          <div class="cell-value tabular-nums">{{ item.contact || '未提供' }}</div>
        </div>

        <div class="info-cell">
          <div class="cell-label">
            <User :size="13" :stroke-width="1.75" />
            <span>发布人</span>
          </div>
          <div class="cell-value">{{ item.username || '未知' }}</div>
        </div>

        <div class="info-cell" :class="{ span2: !(item.category_id || item.category) }">
          <div class="cell-label">
            <Clock :size="13" :stroke-width="1.75" />
            <span>发布时间</span>
          </div>
          <div class="cell-value tabular-nums">
            {{ item.created_at ? dayjs(item.created_at).format('YYYY-MM-DD HH:mm:ss') : '--' }}
          </div>
        </div>

        <div v-if="item.category_id || item.category" class="info-cell">
          <div class="cell-label">
            <Layers :size="13" :stroke-width="1.75" />
            <span>物品类别</span>
          </div>
          <div class="cell-value">{{ item.category || `#${item.category_id}` }}</div>
        </div>
      </div>

      <!-- 底部浅灰描述卡片 -->
      <div class="desc-section">
        <div class="desc-header">
          <FileText :size="14" :stroke-width="1.75" />
          <span>物品描述</span>
        </div>
        <div class="desc-card">
          {{ item.description || '发布人未填写详细描述' }}
        </div>
      </div>
    </div>

    <!-- 底部固定操作栏 -->
    <template #footer>
      <div class="drawer-footer">
        <el-button @click="handleClose">关闭</el-button>
        <el-button
          v-if="item && item.id"
          :type="isDeleted ? 'success' : 'danger'"
          plain
          class="footer-action-btn"
          @click="handleAction"
        >
          <RotateCcw v-if="isDeleted" :size="15" :stroke-width="1.75" />
          <Trash2 v-else :size="15" :stroke-width="1.75" />
          <span>{{ isDeleted ? '恢复物品' : '删除物品' }}</span>
        </el-button>
      </div>
    </template>
  </el-drawer>
</template>

<style scoped lang="scss">
.drawer-body {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.preview-box {
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  background: #f8fafc;

  .preview-image {
    width: 100%;
    height: 100%;
    display: block;
  }

  .preview-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: #94a3b8;
    font-size: 13px;
    background: #f8fafc;
  }
}

.title-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f1f5f9;

  .item-title {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: #0f172a;
    line-height: 1.4;
    word-break: break-word;
  }

  .badge-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
}

.detail-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;

  &.rose {
    background: #fef2f2;
    color: #dc2626;
  }

  &.green {
    background: #ecfdf5;
    color: #059669;
  }

  &.amber {
    background: #fffbeb;
    color: #d97706;
  }

  &.blue {
    background: #eff6ff;
    color: #2563eb;
  }

  &.slate {
    background: #f1f5f9;
    color: #64748b;
  }
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 18px;
}

.info-cell {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;

  &.span2 {
    grid-column: 1 / -1;
  }

  .cell-label {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    font-weight: 500;
    color: #94a3b8;
  }

  .cell-value {
    font-size: 14px;
    font-weight: 500;
    color: #1e293b;
    word-break: break-word;
  }
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

.desc-section {
  display: flex;
  flex-direction: column;
  gap: 8px;

  .desc-header {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: #475569;
  }

  .desc-card {
    padding: 14px 16px;
    border-radius: 10px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    font-size: 14px;
    line-height: 1.65;
    color: #334155;
    min-height: 76px;
    word-break: break-word;
    white-space: pre-wrap;
  }
}

.drawer-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}

.footer-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  :deep(> span) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
}
</style>
