<script setup>
import { computed } from 'vue'
import { Picture } from '@element-plus/icons-vue'

const props = defineProps({
  src: {
    type: String,
    default: ''
  },
  alt: {
    type: String,
    default: '物品图片'
  },
  fit: {
    type: String,
    default: 'cover'
  },
  lazy: {
    type: Boolean,
    default: true
  },
  preview: {
    type: Boolean,
    default: false
  },
  emptyText: {
    type: String,
    default: '暂无图片'
  },
  compact: {
    type: Boolean,
    default: false
  },
  radius: {
    type: String,
    default: '0px'
  }
})

const validSrc = computed(() => {
  if (!props.src || typeof props.src !== 'string') return ''
  const trimmed = props.src.trim()
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return ''
  return trimmed
})

const previewList = computed(() => {
  return props.preview && validSrc.value ? [validSrc.value] : []
})
</script>

<template>
  <div class="app-image-wrapper" :style="{ borderRadius: radius }">
    <el-image
      v-if="validSrc"
      class="app-image-inner"
      :src="validSrc"
      :alt="alt"
      :fit="fit"
      :loading="lazy ? 'lazy' : 'eager'"
      :preview-src-list="previewList"
      preview-teleported
      hide-on-click-modal
    >
      <template #placeholder>
        <div class="app-image-placeholder" :class="{ compact }">
          <el-icon class="placeholder-icon"><Picture /></el-icon>
        </div>
      </template>
      <template #error>
        <div class="app-image-fallback" :class="{ compact }">
          <el-icon class="fallback-icon"><Picture /></el-icon>
          <span v-if="!compact" class="fallback-text">{{ emptyText }}</span>
        </div>
      </template>
    </el-image>

    <div v-else class="app-image-fallback" :class="{ compact }">
      <el-icon class="fallback-icon"><Picture /></el-icon>
      <span v-if="!compact" class="fallback-text">{{ emptyText }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.app-image-wrapper {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: #f1f5f9;
  display: block;
  position: relative;
}

.app-image-inner {
  width: 100%;
  height: 100%;
  display: block;

  :deep(.el-image__inner) {
    width: 100%;
    height: 100%;
    display: block;
    transition: transform 0.35s ease;
  }
}

.app-image-placeholder,
.app-image-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: linear-gradient(145deg, #f8fafc 0%, #eef2f7 100%);
  color: #94a3b8;
  user-select: none;

  .fallback-icon,
  .placeholder-icon {
    font-size: 28px;
    color: #cbd5e1;
  }

  .fallback-text {
    font-size: 12px;
    color: #94a3b8;
    letter-spacing: 0.5px;
  }

  &.compact {
    gap: 0;
    .fallback-icon,
    .placeholder-icon {
      font-size: 20px;
    }
  }
}
</style>
