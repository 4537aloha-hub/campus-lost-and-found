<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { Goods, Search } from '@element-plus/icons-vue'

const STAGE_WIDTH = 1192
const STAGE_HEIGHT = 340

const props = defineProps({
  imageUrl: {
    type: String,
    default: ''
  },
  title: {
    type: String,
    default: ''
  },
  showOverlay: {
    type: Boolean,
    default: true
  },
  slideCount: {
    type: Number,
    default: 0
  },
  activeIndex: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['select-slide'])

const containerRef = ref(null)
const scale = ref(1)
let resizeObserver = null

const displayTitle = computed(() => {
  const trimmed = String(props.title || '').trim()
  return trimmed || '让每一件遗失物品，快速回到主人身边'
})

const displaySub = '快速检索校园失物招领动态，一键发起在线核对与安全交接'

const updateScale = () => {
  const el = containerRef.value
  if (!el) return
  const width = el.clientWidth
  if (width > 0) {
    scale.value = width / STAGE_WIDTH
  }
}

const stageStyle = computed(() => ({
  width: `${STAGE_WIDTH}px`,
  height: `${STAGE_HEIGHT}px`,
  transform: `scale(${scale.value})`
}))

onMounted(() => {
  updateScale()
  if (typeof ResizeObserver !== 'undefined' && containerRef.value) {
    resizeObserver = new ResizeObserver(() => {
      updateScale()
    })
    resizeObserver.observe(containerRef.value)
  }
})

onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})
</script>

<template>
  <div ref="containerRef" class="banner-preview-viewport">
    <div class="banner-preview-stage" :style="stageStyle">
      <img
        v-if="imageUrl"
        :src="imageUrl"
        :alt="displayTitle"
        class="stage-image"
      />

      <template v-if="showOverlay">
        <div class="image-overlay"></div>
        <div class="banner-content">
          <h2 class="banner-title">{{ displayTitle }}</h2>
          <p class="banner-desc">{{ displaySub }}</p>
          <div class="banner-actions">
            <span class="banner-btn btn-primary-solid">
              <el-icon><Goods /></el-icon>
              <span>浏览招领大厅</span>
            </span>
            <span class="banner-btn btn-white-solid">
              <el-icon><Search /></el-icon>
              <span>前往失物中心</span>
            </span>
          </div>
        </div>
      </template>

      <div v-if="slideCount > 1" class="stage-indicators">
        <button
          v-for="idx in slideCount"
          :key="idx"
          type="button"
          :class="['indicator-bar', { active: idx - 1 === activeIndex }]"
          :aria-label="`切换到第 ${idx} 张`"
          @click.stop="emit('select-slide', idx - 1)"
        ></button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.banner-preview-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 1192 / 340;
  overflow: hidden;
  background: #0f172a;
}

.banner-preview-stage {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: top left;
  display: flex;
  align-items: center;
  overflow: hidden;
  text-align: left;
  user-select: none;
}

.stage-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
}

.image-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    95deg,
    rgba(15, 23, 42, 0.78) 0%,
    rgba(30, 58, 138, 0.54) 48%,
    rgba(15, 23, 42, 0.18) 100%
  );
  z-index: 1;
}

.banner-content {
  position: relative;
  z-index: 2;
  max-width: 680px;
  padding: 0 56px 0 76px;
  color: #ffffff;
}

.banner-title {
  margin: 0 0 14px;
  font-size: 32px;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: 0.3px;
  color: #ffffff;
}

.banner-desc {
  margin: 0 0 28px;
  font-size: 15px;
  line-height: 1.65;
  color: rgba(255, 255, 255, 0.9);
}

.banner-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;

  .banner-btn {
    height: 42px;
    padding: 0 22px;
    border-radius: 8px;
    font-size: 14.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    pointer-events: none;
  }

  .btn-primary-solid {
    background: #2563eb;
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);
  }

  .btn-white-solid {
    background: #ffffff;
    color: #1d4ed8;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12);
  }
}

.stage-indicators {
  position: absolute;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 8px;

  .indicator-bar {
    width: 20px;
    height: 4px;
    padding: 0;
    border: none;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.55);
    cursor: pointer;
    transition: all 0.2s ease;

    &.active {
      width: 32px;
      background: #ffffff;
    }

    &:hover:not(.active) {
      background: rgba(255, 255, 255, 0.85);
    }
  }
}
</style>
