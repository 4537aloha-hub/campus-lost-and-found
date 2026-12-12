<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus,
  Play,
  ZoomIn,
  Link2,
  Pencil,
  Trash2,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight
} from 'lucide-vue-next'
import {
  getHomeBanner,
  deleteBanner,
  updateBannerStatus
} from '@/api/admin'
import BannerDialog from './componenets/BannerDialog.vue'

defineOptions({ name: 'AdminBanners' })

const BannerDialogVisible = ref()
const banners = ref([])
const loading = ref(true)

// Lightbox 单图大图预览
const previewImage = ref('')
const previewTitle = ref('')
const previewVisible = ref(false)

// 前台轮播效果模拟预览弹窗
const carouselPreviewVisible = ref(false)
const activeSlideIndex = ref(0)
const isAutoplayPaused = ref(false)
let autoplayTimer = null

// 筛选出“显示中”的轮播图并按排序权重正序排列
const activeBanners = computed(() => {
  return banners.value
    .filter((item) => Number(item.status) === 1)
    .slice()
    .sort((a, b) => {
      const diff = Number(a.sort ?? 0) - Number(b.sort ?? 0)
      if (diff !== 0) return diff
      return Number(a.id ?? 0) - Number(b.id ?? 0)
    })
})

const currentSlide = computed(() => {
  if (activeBanners.value.length === 0) return null
  return activeBanners.value[activeSlideIndex.value] || activeBanners.value[0]
})

const formatSortWeight = (sort) => {
  const num = Number(sort ?? 0)
  if (Number.isNaN(num)) return '#00'
  return `#${String(Math.max(0, num)).padStart(2, '0')}`
}

const hasValidLink = (url) => {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  return Boolean(trimmed && trimmed !== 'null' && trimmed !== 'undefined')
}

const loadBanners = async () => {
  loading.value = true
  try {
    const res = await getHomeBanner()
    if (res.status === 0) {
      banners.value = res.data || []
    }
  } catch (err) {
    console.error('获取轮播图列表失败:', err)
  } finally {
    loading.value = false
  }
}

const openAddDialog = () => {
  BannerDialogVisible.value.open()
}

const openEditDialog = (item) => {
  BannerDialogVisible.value.open(item)
}

const handleDelete = async (id) => {
  try {
    await ElMessageBox.confirm('确定删除该轮播图吗？删除后将无法恢复。', '删除确认', {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await deleteBanner(id)
    if (res && res.status !== 0) {
      return ElMessage.error(res.message || '删除失败')
    }

    ElMessage.success('删除成功')
    loadBanners()
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') {
      console.error('删除轮播图失败:', err)
    }
  }
}

const handleStatusChange = async (item) => {
  try {
    const res = await updateBannerStatus(item.id, item.status)
    if (res && res.status !== 0) {
      item.status = item.status === 1 ? 0 : 1
      return ElMessage.error(res.message || '状态修改失败')
    }
    ElMessage.success(item.status === 1 ? '已设为显示中' : '已设为隐藏')
  } catch (err) {
    item.status = item.status === 1 ? 0 : 1
    if (!err?._toastShown) {
      ElMessage.error(err?.message || '状态修改失败')
    }
  }
}

const openLightbox = (item) => {
  previewImage.value = item.image_url
  previewTitle.value = item.title || '轮播图预览'
  previewVisible.value = true
}

// 轮播模拟预览逻辑
const stopAutoplay = () => {
  if (autoplayTimer) {
    clearInterval(autoplayTimer)
    autoplayTimer = null
  }
}

const startAutoplay = () => {
  stopAutoplay()
  if (!carouselPreviewVisible.value || activeBanners.value.length <= 1) return
  autoplayTimer = setInterval(() => {
    if (!isAutoplayPaused.value && activeBanners.value.length > 1) {
      activeSlideIndex.value = (activeSlideIndex.value + 1) % activeBanners.value.length
    }
  }, 3500)
}

const openCarouselPreview = () => {
  activeSlideIndex.value = 0
  isAutoplayPaused.value = false
  carouselPreviewVisible.value = true
}

const prevSlide = () => {
  if (activeBanners.value.length <= 1) return
  activeSlideIndex.value =
    (activeSlideIndex.value - 1 + activeBanners.value.length) % activeBanners.value.length
  startAutoplay()
}

const nextSlide = () => {
  if (activeBanners.value.length <= 1) return
  activeSlideIndex.value = (activeSlideIndex.value + 1) % activeBanners.value.length
  startAutoplay()
}

const goToSlide = (index) => {
  activeSlideIndex.value = index
  startAutoplay()
}

watch(carouselPreviewVisible, (visible) => {
  if (visible) {
    activeSlideIndex.value = 0
    startAutoplay()
  } else {
    stopAutoplay()
  }
})

const onBannerSuccess = () => {
  loadBanners()
}

onMounted(loadBanners)

onUnmounted(() => {
  stopAutoplay()
})
</script>

<template>
  <div class="banners-page">
    <!-- 顶部极简统计与主操作栏 -->
    <div class="compact-action-bar">
      <span class="summary-text tabular-nums">
        共 {{ banners.length }} 张轮播图 · {{ activeBanners.length }} 张显示中
      </span>

      <div class="header-actions">
        <button
          type="button"
          class="preview-trigger-btn"
          @click="openCarouselPreview"
        >
          <Play :size="15" :stroke-width="1.75" />
          <span>预览轮播效果</span>
        </button>

        <el-button type="primary" class="primary-icon-btn" @click="openAddDialog">
          <Plus :size="16" :stroke-width="2" />
          <span>新增轮播图</span>
        </el-button>
      </div>
    </div>

    <!-- 3 列 16:9 视觉卡片网格 -->
    <div v-loading="loading" class="banner-grid-wrap">
      <div v-if="banners.length > 0" class="banner-grid">
        <article
          v-for="item in banners"
          :key="item.id"
          class="banner-card saas-card saas-card-hover"
        >
          <!-- 16:9 封面图区 -->
          <div class="cover-box" @click="openLightbox(item)">
            <img :src="item.image_url" :alt="item.title" loading="lazy" class="cover-img" />

            <!-- 左上角磨砂玻璃排序权重 -->
            <span class="glass-pill sort-badge tabular-nums">
              {{ formatSortWeight(item.sort) }}
            </span>

            <!-- 右上角磨砂玻璃状态胶囊 -->
            <span :class="['glass-pill status-badge', item.status === 1 ? 'visible' : 'hidden']">
              <span class="dot"></span>
              <span>{{ item.status === 1 ? '显示中' : '已隐藏' }}</span>
            </span>

            <!-- 悬停暗色遮罩与查看大图按钮 -->
            <div class="cover-mask">
              <button
                type="button"
                class="zoom-btn"
                @click.stop="openLightbox(item)"
              >
                <ZoomIn :size="15" :stroke-width="1.75" />
                <span>查看大图</span>
              </button>
            </div>
          </div>

          <!-- 信息区 -->
          <div class="card-body">
            <h3 class="banner-title" :title="item.title">
              {{ item.title || '未命名轮播图' }}
            </h3>

            <div class="banner-link" :class="{ empty: !hasValidLink(item.link_url) }">
              <Link2 :size="14" :stroke-width="1.75" class="link-icon" />
              <span class="link-text" :title="hasValidLink(item.link_url) ? item.link_url : ''">
                {{ hasValidLink(item.link_url) ? item.link_url : '无跳转链接' }}
              </span>
            </div>
          </div>

          <!-- 底部操作栏 -->
          <div class="card-footer">
            <div class="switch-group">
              <el-switch
                v-model="item.status"
                size="small"
                :active-value="1"
                :inactive-value="0"
                @change="() => handleStatusChange(item)"
              />
              <span class="switch-hint">{{ item.status === 1 ? '已开启' : '已关闭' }}</span>
            </div>

            <div class="card-actions">
              <button
                type="button"
                class="ghost-action-btn primary"
                @click="openEditDialog(item)"
              >
                <Pencil :size="14" :stroke-width="1.75" />
                <span>编辑</span>
              </button>
              <button
                type="button"
                class="ghost-action-btn danger"
                @click="handleDelete(item.id)"
              >
                <Trash2 :size="14" :stroke-width="1.75" />
                <span>删除</span>
              </button>
            </div>
          </div>
        </article>
      </div>

      <!-- 空状态 -->
      <div v-else-if="!loading" class="empty-card saas-card">
        <ImageIcon :size="36" :stroke-width="1.5" />
        <p>暂无轮播图配置，点击右上角「新增轮播图」添加首页封面</p>
      </div>
    </div>

    <!-- 新增 / 编辑轮播图弹窗 -->
    <BannerDialog ref="BannerDialogVisible" @success="onBannerSuccess" />

    <!-- Lightbox 大图预览弹窗 -->
    <el-dialog
      v-model="previewVisible"
      :title="previewTitle"
      width="860px"
      class="admin-saas-dialog lightbox-dialog"
      destroy-on-close
    >
      <div class="lightbox-stage">
        <img :src="previewImage" :alt="previewTitle" class="lightbox-img" />
      </div>
    </el-dialog>

    <!-- 前台轮播效果模拟预览弹窗 -->
    <el-dialog
      v-model="carouselPreviewVisible"
      title="前台轮播效果预览"
      width="780px"
      class="admin-saas-dialog carousel-preview-dialog"
      destroy-on-close
    >
      <div v-if="activeBanners.length > 0" class="preview-simulator">
        <div
          class="carousel-stage"
          @mouseenter="isAutoplayPaused = true"
          @mouseleave="isAutoplayPaused = false"
        >
          <transition name="slide-fade" mode="out-in">
            <div :key="currentSlide.id" class="slide-frame">
              <img :src="currentSlide.image_url" :alt="currentSlide.title" class="slide-img" />
              <div class="slide-caption">
                <div class="caption-left">
                  <span class="caption-sort tabular-nums">
                    {{ formatSortWeight(currentSlide.sort) }}
                  </span>
                  <span class="caption-title">{{ currentSlide.title || '未命名轮播图' }}</span>
                </div>
                <span class="caption-counter tabular-nums">
                  {{ activeSlideIndex + 1 }} / {{ activeBanners.length }}
                </span>
              </div>
            </div>
          </transition>

          <!-- 左右切换箭头 -->
          <template v-if="activeBanners.length > 1">
            <button
              type="button"
              class="carousel-arrow prev"
              aria-label="上一张"
              @click="prevSlide"
            >
              <ChevronLeft :size="20" :stroke-width="2" />
            </button>
            <button
              type="button"
              class="carousel-arrow next"
              aria-label="下一张"
              @click="nextSlide"
            >
              <ChevronRight :size="20" :stroke-width="2" />
            </button>
          </template>

          <!-- 底部圆点指示器 -->
          <div v-if="activeBanners.length > 1" class="carousel-dots">
            <button
              v-for="(slide, idx) in activeBanners"
              :key="slide.id"
              type="button"
              :class="['dot-btn', { active: idx === activeSlideIndex }]"
              :aria-label="`切换到第 ${idx + 1} 张`"
              @click="goToSlide(idx)"
            ></button>
          </div>
        </div>

        <!-- 底部预览信息栏 -->
        <div class="simulator-meta">
          <div class="sim-link">
            <Link2 :size="14" :stroke-width="1.75" />
            <span>
              {{ hasValidLink(currentSlide?.link_url) ? currentSlide.link_url : '无跳转链接' }}
            </span>
          </div>
          <span class="sim-tip tabular-nums">
            共 {{ activeBanners.length }} 张显示中轮播图 · 按排序权重正序轮播（悬停可暂停）
          </span>
        </div>
      </div>

      <div v-else class="preview-empty">
        <ImageIcon :size="36" :stroke-width="1.5" />
        <p>当前没有处于「显示中」状态的轮播图，请先开启至少一张轮播图。</p>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped lang="scss">
.banners-page {
  display: flex;
  flex-direction: column;
}

.compact-action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;

  .summary-text {
    font-size: 13px;
    color: #64748b;
  }
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.preview-trigger-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #334155;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: #cbd5e1;
    background: #f8fafc;
    color: #2563eb;
  }
}

.primary-icon-btn {
  :deep(> span) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
}

/* 3 列响应式网格 */
.banner-grid-wrap {
  min-height: 220px;
}

.banner-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  align-items: stretch;
}

.banner-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
}

/* 16:9 封面区域 */
.cover-box {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #f1f5f9;
  cursor: pointer;

  .cover-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform 0.3s ease;
  }

  &:hover .cover-img {
    transform: scale(1.04);
  }
}

.glass-pill {
  position: absolute;
  top: 10px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.52);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
}

.sort-badge {
  left: 10px;
  letter-spacing: 0.02em;
}

.status-badge {
  right: 10px;
  font-weight: 500;

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  &.visible .dot {
    background: #10b981;
    box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.35);
  }

  &.hidden .dot {
    background: #cbd5e1;
  }
}

.cover-mask {
  position: absolute;
  inset: 0;
  z-index: 3;
  background: rgba(15, 23, 42, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: all 0.2s ease;
}

.cover-box:hover .cover-mask {
  opacity: 1;
}

.zoom-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: rgba(255, 255, 255, 0.94);
  color: #0f172a;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.18);
  transition: all 0.2s ease;

  &:hover {
    background: #ffffff;
    transform: scale(1.03);
  }
}

/* 卡片信息区 */
.card-body {
  padding: 14px 16px 12px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.banner-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.banner-link {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #475569;
  min-width: 0;

  .link-icon {
    flex-shrink: 0;
    color: #94a3b8;
  }

  .link-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &.empty {
    color: #94a3b8;
  }
}

/* 底部操作栏 */
.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 16px 12px;
  border-top: 1px solid #f1f5f9;
}

.switch-group {
  display: flex;
  align-items: center;
  gap: 8px;

  .switch-hint {
    font-size: 12px;
    color: #64748b;
  }
}

.card-actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 56px 20px;
  color: #94a3b8;

  p {
    margin: 0;
    font-size: 14px;
  }
}

/* Lightbox 大图预览 */
.lightbox-stage {
  width: 100%;
  border-radius: 12px;
  overflow: hidden;
  background: #0f172a;
  display: flex;
  align-items: center;
  justify-content: center;

  .lightbox-img {
    width: 100%;
    max-height: 70vh;
    object-fit: contain;
    display: block;
  }
}

/* 前台轮播效果模拟预览弹窗 */
.preview-simulator {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.carousel-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  overflow: hidden;
  background: #0f172a;
  border: 1px solid #e2e8f0;
}

.slide-frame {
  position: relative;
  width: 100%;
  height: 100%;

  .slide-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .slide-caption {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 36px 20px 36px;
    background: linear-gradient(180deg, rgba(15, 23, 42, 0) 0%, rgba(15, 23, 42, 0.72) 100%);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    color: #ffffff;
  }

  .caption-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .caption-sort {
    padding: 2px 8px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.2);
    backdrop-filter: blur(4px);
    font-size: 12px;
    font-weight: 600;
    flex-shrink: 0;
  }

  .caption-title {
    font-size: 16px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .caption-counter {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.85);
    flex-shrink: 0;
  }
}

.carousel-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 4;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(6px);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(15, 23, 42, 0.72);
    transform: translateY(-50%) scale(1.06);
  }

  &.prev {
    left: 14px;
  }

  &.next {
    right: 14px;
  }
}

.carousel-dots {
  position: absolute;
  left: 50%;
  bottom: 12px;
  transform: translateX(-50%);
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 6px;

  .dot-btn {
    width: 7px;
    height: 7px;
    padding: 0;
    border: none;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.45);
    cursor: pointer;
    transition: all 0.2s ease;

    &.active {
      width: 22px;
      background: #ffffff;
    }

    &:hover:not(.active) {
      background: rgba(255, 255, 255, 0.78);
    }
  }
}

.simulator-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 12px;

  .sim-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #334155;
    max-width: 360px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sim-tip {
    color: #94a3b8;
  }
}

.preview-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 48px 20px;
  color: #94a3b8;

  p {
    margin: 0;
    font-size: 14px;
  }
}

/* 轮播过渡微动效 */
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: opacity 0.2s ease;
}

.slide-fade-enter-from,
.slide-fade-leave-to {
  opacity: 0;
}

@media (max-width: 1120px) {
  .banner-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .banner-grid {
    grid-template-columns: 1fr;
  }
}
</style>
