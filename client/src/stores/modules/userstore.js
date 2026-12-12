import { defineStore } from "pinia";
import { ref } from "vue";
import {
  getUserInfo,
  getUserOverview,
  getItemListByUserIdFound,
  getItemListByUserIdLost,
  getPendingClaims,
} from '@/api/user'
import router from '@/router/fronted'

export const useUserStore = defineStore("user", () => {
  const token = ref('')
  const userInfo = ref(null)
  const updateEmailStep = ref(0) // 0: 未开始, 1: 旧邮箱验证通过, 2: 新邮箱输入完成

  // 个人中心侧栏实时统计与加载态（不阻塞首屏，支持局部骨架屏）
  const userStats = ref({
    publishedTotal: 0,
    pendingTotal: 0,
  })
  const statsLoaded = ref(false)
  const profileRefreshing = ref(false)
  let overviewPending = null

  const applyProfilePayload = (raw) => {
    if (!raw) return
    const { stats, ...profile } = raw
    if (profile.create_time && !profile.created_at) {
      profile.created_at = profile.create_time
    }
    userInfo.value = profile
    if (stats && typeof stats === 'object') {
      userStats.value = {
        publishedTotal: Number(stats.publishedTotal || 0),
        pendingTotal: Number(stats.pendingTotal || 0),
      }
      statsLoaded.value = true
    }
  }

  // 获取用户信息
  const FetUserInfo = async (config = {}) => {
    const res = await getUserInfo(config);
    if (!res || res.status !== 0 || !res.data) {
      throw new Error(res?.message || '获取用户信息失败')
    }
    applyProfilePayload(res.data)
    return userInfo.value
  }

  // 个人中心静默聚合刷新：优先 1 次请求获取最新资料 + 统计数，兼容旧后端自动降级
  const fetchUserOverview = async () => {
    if (!token.value) return null
    if (overviewPending) return overviewPending

    profileRefreshing.value = true
    overviewPending = (async () => {
      try {
        const res = await getUserOverview({ silentError: true })
        if (res?.status === 0 && res.data) {
          if (res.data.userInfo) {
            applyProfilePayload(res.data.userInfo)
          }
          if (res.data.stats) {
            userStats.value = {
              publishedTotal: Number(res.data.stats.publishedTotal || 0),
              pendingTotal: Number(res.data.stats.pendingTotal || 0),
            }
            statsLoaded.value = true
          }
          return res.data
        }
      } catch {
        // 兼容旧版后端（无 /my/overview 路由）：回退并行拉取
      }

      const [infoRes, foundRes, lostRes, pendingRes] = await Promise.allSettled([
        getUserInfo({ silentError: true }),
        getItemListByUserIdFound({ pageNum: 1, pageSize: 1 }),
        getItemListByUserIdLost({ pageNum: 1, pageSize: 1 }),
        getPendingClaims(),
      ])

      if (infoRes.status === 'fulfilled' && infoRes.value?.status === 0 && infoRes.value.data) {
        applyProfilePayload(infoRes.value.data)
      }

      if (!statsLoaded.value || foundRes.status === 'fulfilled' || lostRes.status === 'fulfilled' || pendingRes.status === 'fulfilled') {
        const foundCount =
          foundRes.status === 'fulfilled' ? Number(foundRes.value?.data?.total || 0) : userStats.value.publishedTotal
        const lostCount =
          lostRes.status === 'fulfilled' ? Number(lostRes.value?.data?.total || 0) : 0
        const pendingCount =
          pendingRes.status === 'fulfilled' ? Number(pendingRes.value?.data?.total || 0) : userStats.value.pendingTotal

        if (foundRes.status === 'fulfilled' || lostRes.status === 'fulfilled') {
          userStats.value.publishedTotal =
            (foundRes.status === 'fulfilled' ? foundCount : 0) +
            (lostRes.status === 'fulfilled' ? lostCount : 0)
        }
        if (pendingRes.status === 'fulfilled') {
          userStats.value.pendingTotal = pendingCount
        }
        statsLoaded.value = true
      }

      return { userInfo: userInfo.value, stats: userStats.value }
    })().finally(() => {
      profileRefreshing.value = false
      overviewPending = null
    })

    return overviewPending
  }

  const setToken = (tokenValue) => {
    token.value = tokenValue
  }

  // 保存用户信息
  const UserInfo = (data) => {
    applyProfilePayload(data)
  }

  // 退出登录
  const loginOut = () => {
    token.value = ''
    userInfo.value = null
    userStats.value = { publishedTotal: 0, pendingTotal: 0 }
    statsLoaded.value = false
    updateEmailStep.value = 0 // 退出清空换邮箱状态
    router.push('/login')
  }

  // 设置邮箱验证步骤
  const setUpdateEmailStep = (step) => {
    updateEmailStep.value = step
  }

  // 重置邮箱验证步骤
  const resetUpdateEmailStep = () => {
    updateEmailStep.value = 0
  }

  return {
    token,
    userInfo,
    userStats,
    statsLoaded,
    profileRefreshing,
    updateEmailStep,
    setToken,
    UserInfo,
    loginOut,
    FetUserInfo,
    fetchUserOverview,
    setUpdateEmailStep,
    resetUpdateEmailStep,
  }
},
{
  persist: {
    key: 'user',
    pick: ['token', 'userInfo'] // updateEmailStep不持久化，刷新页面重置流程
  }
});
