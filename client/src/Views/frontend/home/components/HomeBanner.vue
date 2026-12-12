<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { Goods, Search } from '@element-plus/icons-vue'
import { usePublicDataStore } from '@/stores/modules/publicdata'
import AppImage from '@/Views/components/AppImage.vue'

const router = useRouter()
const publicDataStore = usePublicDataStore()
const { banners: bannerData } = storeToRefs(publicDataStore)

const defaultSlides = [
  {
    id: 'campus-guide-1',
    isGuide: true,
    title: '让每一份遗失的美好，都能顺利回家',
    subtitle: '涵盖校园卡、数码设备、学习用品与日常物件，实时发布、分类检索、在线沟通一站完成。',
    gradient: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 52%, #38bdf8 100%)'
  },
  {
    id: 'campus-guide-2',
    isGuide: true,
    title: '拾金不昧 · 智慧校园互助平台',
    subtitle: '快速浏览最新招领动态与寻物启事，支持脱敏联系与在线私信核对，安全透明交接。',
    gradient: 'linear-gradient(135deg, #0f766e 0%, #0ea5e9 55%, #3b82f6 100%)'
  }
]

const slides = computed(() => {
  if (bannerData.value && bannerData.value.length > 0) {
    return bannerData.value.map((item) => ({
      ...item,
      isGuide: false,
      displayTitle: item.title || '让每一件遗失物品，快速回到主人身边',
      displaySub: '快速检索校园失物招领动态，一键发起在线核对与安全交接'
    }))
  }
  return defaultSlides
})

const goFoundHall = (slide) => {
  if (slide?.link_url) {
    if (slide.link_url.startsWith('http')) {
      window.open(slide.link_url, '_blank', 'noopener')
      return
    }
    router.push(slide.link_url)
    return
  }
  router.push('/publish')
}

const goLostHall = () => {
  router.push('/lost')
}

const fetchBanners = async () => {
  try {
    await publicDataStore.fetchBanners()
  } catch (err) {
    console.error('获取轮播图失败:', err)
  }
}

onMounted(() => {
  fetchBanners()
})
</script>

<template>
  <section class="home-banner-section">
    <div class="banner-shell">
      <el-carousel
        height="340px"
        :interval="5500"
        arrow="hover"
        indicator-position="inside"
        class="campus-carousel"
      >
        <el-carousel-item v-for="slide in slides" :key="slide.id">
          <!-- 无后端图时的渐变校园引导卡片 -->
          <div
            v-if="slide.isGuide"
            class="banner-card guide-card"
            :style="{ background: slide.gradient }"
          >
            <div class="decor-circle c1"></div>
            <div class="decor-circle c2"></div>
            <div class="banner-content">
              <h2 class="banner-title">{{ slide.title }}</h2>
              <p class="banner-desc">{{ slide.subtitle }}</p>
              <div class="banner-actions">
                <el-button
                  class="banner-btn btn-primary-solid"
                  :icon="Goods"
                  @click="goFoundHall()"
                >
                  浏览招领大厅
                </el-button>
                <el-button
                  class="banner-btn btn-white-solid"
                  :icon="Search"
                  @click="goLostHall"
                >
                  前往失物中心
                </el-button>
              </div>
            </div>
          </div>

          <!-- 后端轮播图 + 渐变校园互助浮层 -->
          <div v-else class="banner-card image-card">
            <AppImage :src="slide.image_url" :alt="slide.displayTitle" fit="cover" :lazy="false" />
            <div class="image-overlay"></div>
            <div class="banner-content">
              <h2 class="banner-title">{{ slide.displayTitle }}</h2>
              <p class="banner-desc">{{ slide.displaySub }}</p>
              <div class="banner-actions">
                <el-button
                  class="banner-btn btn-primary-solid"
                  :icon="Goods"
                  @click="goFoundHall(slide)"
                >
                  浏览招领大厅
                </el-button>
                <el-button
                  class="banner-btn btn-white-solid"
                  :icon="Search"
                  @click="goLostHall"
                >
                  前往失物中心
                </el-button>
              </div>
            </div>
          </div>
        </el-carousel-item>
      </el-carousel>
    </div>
  </section>
</template>

<style scoped lang="scss">
.home-banner-section {
  max-width: 1240px;
  margin: 20px auto 0;
  padding: 0 24px;
}

.banner-shell {
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 12px 30px -8px rgba(37, 99, 235, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.7);
}

.campus-carousel {
  border-radius: 14px;
  overflow: hidden;

  :deep(.el-carousel__indicator .el-carousel__button) {
    width: 20px;
    height: 4px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.55);
  }

  :deep(.el-carousel__indicator.is-active .el-carousel__button) {
    width: 32px;
    background: #ffffff;
  }
}

.banner-card {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  overflow: hidden;
}

.guide-card {
  .decor-circle {
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.12);
    pointer-events: none;
  }

  .c1 {
    width: 340px;
    height: 340px;
    right: -60px;
    top: -100px;
  }

  .c2 {
    width: 220px;
    height: 220px;
    right: 160px;
    bottom: -90px;
    background: rgba(255, 255, 255, 0.08);
  }
}

.image-card {
  :deep(.app-image-wrapper) {
    position: absolute;
    inset: 0;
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
    border: none;
    border-radius: 8px;
    font-size: 14.5px;
    font-weight: 600;
    margin-left: 0;
    transition: all 0.2s ease;
  }

  .btn-primary-solid {
    background: #2563eb;
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);

    &:hover,
    &:focus {
      background: #1d4ed8;
      color: #ffffff;
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(37, 99, 235, 0.42);
    }
  }

  .btn-white-solid {
    background: #ffffff;
    color: #1d4ed8;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12);

    &:hover,
    &:focus {
      background: #eff6ff;
      color: #1d4ed8;
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(15, 23, 42, 0.16);
    }
  }
}

@media (max-width: 768px) {
  .home-banner-section {
    padding: 0 14px;
    margin-top: 14px;
  }

  .campus-carousel {
    :deep(.el-carousel__container) {
      height: 280px !important;
    }
  }

  .banner-content {
    padding: 0 40px 0 56px;
  }

  .banner-title {
    font-size: 23px;
  }

  .banner-desc {
    font-size: 13.5px;
    margin-bottom: 20px;
  }

  .banner-actions .banner-btn {
    height: 38px;
    padding: 0 16px;
    font-size: 13.5px;
  }
}
</style>
