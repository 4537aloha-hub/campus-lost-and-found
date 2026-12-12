import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getBanners, getNoticeList } from '@/api/home'

const CACHE_TTL_MS = 5 * 60 * 1000 // 5 分钟内存缓存

/**
 * 公共低频静态数据 Store（轮播图、校园公告）
 * 5 分钟内直接复用内存缓存，并对并发请求做去重，减少弱网下重复请求
 */
export const usePublicDataStore = defineStore('publicData', () => {
  const banners = ref([])
  const bannersLoadedAt = ref(0)
  let bannersPending = null

  const notices = ref([])
  const noticesLoadedAt = ref(0)
  let noticesPending = null

  const fetchBanners = async (force = false) => {
    const now = Date.now()
    if (!force && bannersLoadedAt.value > 0 && now - bannersLoadedAt.value < CACHE_TTL_MS) {
      return banners.value
    }

    if (bannersPending && !force) {
      return bannersPending
    }

    bannersPending = getBanners()
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : []
        banners.value = list
        bannersLoadedAt.value = Date.now()
        return list
      })
      .finally(() => {
        bannersPending = null
      })

    return bannersPending
  }

  const fetchNotices = async (force = false) => {
    const now = Date.now()
    if (!force && noticesLoadedAt.value > 0 && now - noticesLoadedAt.value < CACHE_TTL_MS) {
      return notices.value
    }

    if (noticesPending && !force) {
      return noticesPending
    }

    noticesPending = getNoticeList()
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : []
        notices.value = list
        noticesLoadedAt.value = Date.now()
        return list
      })
      .finally(() => {
        noticesPending = null
      })

    return noticesPending
  }

  const invalidateBanners = () => {
    bannersLoadedAt.value = 0
  }

  const invalidateNotices = () => {
    noticesLoadedAt.value = 0
  }

  return {
    banners,
    notices,
    fetchBanners,
    fetchNotices,
    invalidateBanners,
    invalidateNotices,
  }
})
