<script setup>
import { computed } from 'vue'
import { Location, Clock } from '@element-plus/icons-vue'
import { shortDateFormat } from '@/utils/deteFormat'
import AppImage from '@/Views/components/AppImage.vue'

const props = defineProps({
  item: {
    type: Object,
    default: () => ({})
  }
})

const isFound = computed(() => props.item.type === 'found')
const isClaimed = computed(() => props.item.status === 'claimed' || props.item.status === 0)
const typeLabel = computed(() => (isFound.value ? '失物招领' : '物品遗失'))
const statusLabel = computed(() => (isClaimed.value ? '已认领' : '待认领'))
const timeLabel = computed(() => shortDateFormat(props.item.created_at) || '刚刚')
</script>

<template>
  <RouterLink :to="`/detail/${item.type || 'found'}/${item.id}`" class="hall-item-card">
    <div class="cover-box">
      <AppImage
        :src="item.picture"
        :alt="item.title"
        fit="cover"
        empty-text="暂未上传物品图片"
      />
      <span class="float-tag type-tag" :class="isFound ? 'is-found' : 'is-lost'">
        {{ typeLabel }}
      </span>
      <span class="float-tag status-tag" :class="isClaimed ? 'is-claimed' : 'is-unclaimed'">
        <span class="dot"></span>
        {{ statusLabel }}
      </span>
    </div>

    <div class="card-body">
      <h3 class="card-title" :title="item.title">{{ item.title || '未命名物品' }}</h3>
      <p class="card-desc">
        {{ item.description || '发布者暂未补充详细描述，点击查看物品详情。' }}
      </p>
      <div class="card-footer">
        <span class="meta-item loc" :title="item.location || '校内区域'">
          <el-icon><Location /></el-icon>
          <span class="loc-text">{{ item.location || '校内区域' }}</span>
        </span>
        <span class="meta-item time">
          <el-icon><Clock /></el-icon>
          <span>{{ timeLabel }}</span>
        </span>
      </div>
    </div>
  </RouterLink>
</template>

<style scoped lang="scss">
.hall-item-card {
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #ebeef5;
  overflow: hidden;
  text-decoration: none;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
  transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1),
    box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1),
    border-color 0.25s ease;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 24px -6px rgba(37, 99, 235, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.05);
    border-color: #dbeafe;

    .cover-box :deep(.el-image__inner) {
      transform: scale(1.05);
    }

    .card-title {
      color: #2563eb;
    }
  }
}

.cover-box {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: #f1f5f9;
}

.float-tag {
  position: absolute;
  top: 10px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  backdrop-filter: blur(8px);
}

.type-tag {
  left: 10px;
  color: #ffffff;

  &.is-found {
    background: rgba(37, 99, 235, 0.88);
  }

  &.is-lost {
    background: rgba(245, 158, 11, 0.92);
  }
}

.status-tag {
  right: 10px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.1);

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  &.is-unclaimed {
    color: #059669;
    .dot {
      background: #10b981;
    }
  }

  &.is-claimed {
    color: #64748b;
    .dot {
      background: #94a3b8;
    }
  }
}

.card-body {
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.card-title {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.2s ease;
}

.card-desc {
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 1.6;
  color: #64748b;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 41.6px;
}

.card-footer {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  color: #94a3b8;

  .meta-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .loc {
    flex: 1;
    color: #64748b;

    .loc-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .time {
    flex-shrink: 0;
  }
}
</style>
