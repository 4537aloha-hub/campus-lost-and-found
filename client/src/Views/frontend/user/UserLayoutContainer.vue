<script setup>
import { ref, computed, onMounted, inject, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Goods,
  Search,
  ChatDotRound,
  Bell,
  Clock,
  Tickets,
  User,
  Lock
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/modules/userstore'
import {
  getItemListByUserIdFound,
  getItemListByUserIdLost,
  getPendingClaims
} from '@/api/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const publishRefreshTick = inject('publishRefreshTick', null)

const publishedTotal = ref(0)
const pendingTotal = ref(0)

const menuGroups = [
  {
    title: '物品与沟通',
    items: [
      { label: '我发布的', path: '/user/found', icon: Goods },
      { label: '我丢失的', path: '/user/lost', icon: Search },
      { label: '发起的会话', path: '/user/chats', icon: ChatDotRound }
    ]
  },
  {
    title: '认领与账号',
    items: [
      { label: '待处理认领', path: '/user/claims/pending', icon: Bell, showBadge: true },
      { label: '认领历史', path: '/user/claims/history', icon: Clock },
      { label: '我的申请', path: '/user/claims/myclaims', icon: Tickets },
      { label: '基本资料', path: '/user/profile', icon: User, matchPrefix: '/user/profile' },
      { label: '安全中心', path: '/user/security', icon: Lock, matchPrefix: '/user/security' }
    ]
  }
]

const flatMenuItems = computed(() => menuGroups.flatMap((g) => g.items))

const isItemActive = (item) => {
  if (item.matchPrefix) {
    return route.path.startsWith(item.matchPrefix)
  }
  return route.path === item.path
}

const avatarSrc = computed(() => {
  const raw = userStore.userInfo?.avatar
  if (!raw || raw === '/default-avatar.png') return ''
  return raw
})

const userInitial = computed(() => {
  const name = userStore.userInfo?.username || '同'
  return name.slice(0, 1).toUpperCase()
})

const fetchUserStats = async () => {
  if (!userStore.token) return
  try {
    const [foundRes, lostRes, pendingRes] = await Promise.allSettled([
      getItemListByUserIdFound({ pageNum: 1, pageSize: 1 }),
      getItemListByUserIdLost({ pageNum: 1, pageSize: 1 }),
      getPendingClaims()
    ])
    const foundCount =
      foundRes.status === 'fulfilled' ? Number(foundRes.value?.data?.total || 0) : 0
    const lostCount =
      lostRes.status === 'fulfilled' ? Number(lostRes.value?.data?.total || 0) : 0
    publishedTotal.value = foundCount + lostCount
    pendingTotal.value =
      pendingRes.status === 'fulfilled' ? Number(pendingRes.value?.data?.total || 0) : 0
  } catch (err) {
    console.error('获取个人统计数据失败:', err)
  }
}

if (publishRefreshTick) {
  watch(publishRefreshTick, () => {
    fetchUserStats()
  })
}

watch(
  () => route.path,
  () => {
    fetchUserStats()
  }
)

onMounted(async () => {
  if (userStore.token && !userStore.userInfo) {
    try {
      await userStore.FetUserInfo()
    } catch (err) {
      console.error('UserLayoutContainer 获取用户信息失败:', err?.message || err)
    }
  }
  fetchUserStats()
})
</script>

<template>
  <div class="user-center-page">
    <div class="user-center-shell">
      <!-- 左侧名片与分组导航栏 -->
      <aside class="user-sidebar">
        <!-- 个人名片卡 -->
        <div class="profile-card campus-card">
          <div class="profile-top">
            <el-avatar :size="54" :src="avatarSrc" class="profile-avatar">
              {{ userInitial }}
            </el-avatar>
            <div v-if="userStore.userInfo" class="profile-meta">
              <div class="profile-name" :title="userStore.userInfo.username">
                {{ userStore.userInfo.username }}
              </div>
              <div class="profile-id">学号 {{ userStore.userInfo.student_id || '--' }}</div>
            </div>
            <div v-else class="profile-meta">
              <RouterLink to="/login?redirect=/user/profile" class="login-link">
                点击登录账号
              </RouterLink>
            </div>
          </div>

          <div class="profile-stats">
            <div class="stat-item" @click="router.push('/user/found')">
              <span class="stat-value">{{ publishedTotal }}</span>
              <span class="stat-label">已发布</span>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item" @click="router.push('/user/claims/pending')">
              <span class="stat-value" :class="{ highlight: pendingTotal > 0 }">
                {{ pendingTotal }}
              </span>
              <span class="stat-label">待处理认领</span>
            </div>
          </div>
        </div>

        <!-- 桌面端分组菜单 -->
        <nav class="sidebar-nav campus-card" aria-label="个人中心菜单">
          <div
            v-for="(group, gIndex) in menuGroups"
            :key="group.title"
            class="menu-group"
            :class="{ 'with-divider': gIndex > 0 }"
          >
            <div class="group-title">{{ group.title }}</div>
            <RouterLink
              v-for="item in group.items"
              :key="item.path"
              :to="item.path"
              class="menu-item"
              :class="{ active: isItemActive(item) }"
            >
              <span class="active-bar"></span>
              <el-icon class="menu-icon"><component :is="item.icon" /></el-icon>
              <span class="menu-label">{{ item.label }}</span>
              <span
                v-if="item.showBadge && pendingTotal > 0"
                class="menu-badge"
              >
                {{ pendingTotal > 99 ? '99+' : pendingTotal }}
              </span>
            </RouterLink>
          </div>
        </nav>

        <!-- 移动端横向滚动导航 -->
        <div class="mobile-tabs">
          <RouterLink
            v-for="item in flatMenuItems"
            :key="item.path"
            :to="item.path"
            class="mobile-tab"
            :class="{ active: isItemActive(item) }"
          >
            {{ item.label }}
          </RouterLink>
        </div>
      </aside>

      <!-- 右侧内容区域 -->
      <main class="user-main-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.user-center-page {
  width: 100%;
  padding: 24px 24px 48px;
}

.user-center-shell {
  max-width: 1240px;
  margin: 0 auto;
  display: flex;
  align-items: flex-start;
  gap: 24px;
}

.user-sidebar {
  width: 248px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: sticky;
  top: 88px;
}

.profile-card {
  padding: 20px 18px 16px;
  background: linear-gradient(180deg, #eff6ff 0%, #ffffff 48%);

  .profile-top {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
  }

  .profile-avatar {
    flex-shrink: 0;
    background: linear-gradient(135deg, #2563eb 0%, #60a5fa 100%);
    color: #ffffff;
    font-size: 20px;
    font-weight: 700;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.22);
  }

  .profile-meta {
    min-width: 0;
    flex: 1;

    .profile-name {
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .profile-id {
      margin-top: 3px;
      font-size: 12px;
      color: #64748b;
    }

    .login-link {
      font-size: 14px;
      font-weight: 600;
      color: #2563eb;
    }
  }

  .profile-stats {
    display: flex;
    align-items: center;
    padding: 10px 0 2px;
    border-top: 1px solid #f1f5f9;

    .stat-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      cursor: pointer;
      border-radius: 8px;
      padding: 4px 0;
      transition: background 0.2s ease;

      &:hover {
        background: #f8fafc;
      }

      .stat-value {
        font-size: 19px;
        font-weight: 700;
        color: #0f172a;
        font-variant-numeric: tabular-nums;

        &.highlight {
          color: #2563eb;
        }
      }

      .stat-label {
        font-size: 12px;
        color: #64748b;
      }
    }

    .stat-divider {
      width: 1px;
      height: 26px;
      background: #e2e8f0;
    }
  }
}

.sidebar-nav {
  padding: 12px 10px;
}

.menu-group {
  &.with-divider {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid #f1f5f9;
  }

  .group-title {
    padding: 4px 12px 8px;
    font-size: 12px;
    font-weight: 600;
    color: #94a3b8;
    letter-spacing: 0.4px;
  }
}

.menu-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 2px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #475569;
  transition: all 0.2s ease;

  .active-bar {
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: 0;
    border-radius: 0 4px 4px 0;
    background: #2563eb;
    transition: height 0.2s ease;
  }

  .menu-icon {
    font-size: 16px;
    color: #64748b;
    transition: color 0.2s ease;
  }

  .menu-label {
    flex: 1;
  }

  .menu-badge {
    min-width: 20px;
    height: 20px;
    padding: 0 6px;
    border-radius: 999px;
    background: #ef4444;
    color: #ffffff;
    font-size: 11px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  &:hover {
    background: #f8fafc;
    color: #2563eb;

    .menu-icon {
      color: #2563eb;
    }
  }

  &.active {
    background: #eff6ff;
    color: #2563eb;
    font-weight: 600;

    .active-bar {
      height: 20px;
    }

    .menu-icon {
      color: #2563eb;
    }
  }
}

.mobile-tabs {
  display: none;
}

.user-main-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

@media (max-width: 900px) {
  .user-center-page {
    padding: 14px 14px 36px;
  }

  .user-center-shell {
    flex-direction: column;
    gap: 14px;
  }

  .user-sidebar {
    width: 100%;
    position: static;
  }

  .sidebar-nav {
    display: none;
  }

  .mobile-tabs {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 4px;

    .mobile-tab {
      flex-shrink: 0;
      padding: 8px 14px;
      border-radius: 999px;
      background: #ffffff;
      border: 1px solid #ebeef5;
      font-size: 13px;
      font-weight: 500;
      color: #475569;

      &.active {
        background: #2563eb;
        border-color: #2563eb;
        color: #ffffff;
      }
    }
  }

  .user-main-content {
    width: 100%;
  }
}
</style>
