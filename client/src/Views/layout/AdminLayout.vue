<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LayoutDashboard,
  Users,
  Package,
  FolderTree,
  ClipboardCheck,
  Megaphone,
  Image as ImageIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  LogOut
} from 'lucide-vue-next'
import { useUserStore } from '@/stores/modules/userstore'
import { useAdminStore } from '@/stores/modules/adminstore'
import { maskEmail } from '@/utils/mask'
import '@/styles/admin.scss'
import adminDefaultAvatar from '@/assets/imgs/admin_default_avatar.jpg'
import logoImg from '@/assets/imgs/Campus_Lost_Found_Logo.png'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const adminStore = useAdminStore()

const isCollapsed = ref(false)

// 侧边栏菜单配置（严格保留全部现有路由）
const menuItems = [
  { path: '/admin/dashboard', label: '控制台', icon: LayoutDashboard },
  { path: '/admin/users', label: '用户管理', icon: Users },
  { path: '/admin/items', label: '物品管理', icon: Package },
  { path: '/admin/categories', label: '分类管理', icon: FolderTree },
  { path: '/admin/claims', label: '认领审核', icon: ClipboardCheck, hasBadge: true },
  { path: '/admin/notices', label: '公告管理', icon: Megaphone },
  { path: '/admin/banners', label: '轮播图管理', icon: ImageIcon }
]

// 路由标题映射（用于顶栏动态面包屑）
const routeTitleMap = {
  '/admin/dashboard': '控制台',
  '/admin/users': '用户管理',
  '/admin/items': '物品管理',
  '/admin/categories': '分类管理',
  '/admin/claims': '认领审核',
  '/admin/notices': '公告管理',
  '/admin/banners': '轮播图管理'
}

const currentBreadcrumb = computed(() => {
  return routeTitleMap[route.path] || route.meta?.title || '控制台'
})

// 待审核数量（动态角标，0 时隐藏）
const pendingCount = computed(() => adminStore.pendingAuditCount || 0)
const pendingBadgeText = computed(() => (pendingCount.value > 99 ? '99+' : String(pendingCount.value)))

// 当前用户信息
const currentUser = computed(() => {
  return userStore.userInfo || { username: '管理员', email: '' }
})

const avatarUrl = computed(() => {
  const raw = currentUser.value?.avatar
  if (!raw || raw === '/default-avatar.png') return adminDefaultAvatar
  return raw
})

const userInitial = computed(() => {
  const name = currentUser.value?.username || 'A'
  return name.slice(0, 1).toUpperCase()
})

// 跳转认领审核页
const goToClaims = () => {
  router.push('/admin/claims')
}

// 返回前台
const goToFrontend = () => {
  sessionStorage.setItem('adminViewFrontend', '1')
  router.push('/home')
}

// 退出登录
const handleLogout = () => {
  sessionStorage.removeItem('adminViewFrontend')
  userStore.loginOut()
}

// 7 个核心后台页面 KeepAlive 缓存白名单
const adminCachedViews = [
  'AdminDashboard',
  'AdminUsers',
  'AdminItems',
  'AdminCategories',
  'AdminClaims',
  'AdminNotices',
  'AdminBanners'
]

// 后台路由动态导入映射（与 router/admin.js 共用同一批 chunk，用于空闲静默预加载）
const adminChunkLoaders = {
  '/admin/dashboard': () => import('@/Views/admin/dashboard/index.vue'),
  '/admin/users': () => import('@/Views/admin/user/index.vue'),
  '/admin/items': () => import('@/Views/admin/item/index.vue'),
  '/admin/categories': () => import('@/Views/admin/category/index.vue'),
  '/admin/claims': () => import('@/Views/admin/claim/index.vue'),
  '/admin/notices': () => import('@/Views/admin/notice/index.vue'),
  '/admin/banners': () => import('@/Views/admin/banner/index.vue')
}

let preloadCancelled = false
let idleHandle = null
let delayTimer = null
let fallbackTimer = null
let loadListener = null

const preloadOtherAdminChunks = () => {
  if (typeof window === 'undefined') return
  const pendingLoaders = Object.entries(adminChunkLoaders)
    .filter(([path]) => path !== route.path)
    .map(([, loader]) => loader)

  const runNext = (index) => {
    if (preloadCancelled || index >= pendingLoaders.length) return
    pendingLoaders[index]()
      .catch(() => {})
      .finally(() => {
        if (preloadCancelled) return
        fallbackTimer = setTimeout(() => runNext(index + 1), 200)
      })
  }

  const startAfterDelay = () => {
    if (preloadCancelled) return
    delayTimer = setTimeout(() => {
      if (preloadCancelled) return
      if (typeof window.requestIdleCallback === 'function') {
        idleHandle = window.requestIdleCallback(() => runNext(0), { timeout: 2000 })
      } else {
        runNext(0)
      }
    }, 3000)
  }

  if (document.readyState === 'complete') {
    startAfterDelay()
  } else {
    loadListener = () => startAfterDelay()
    window.addEventListener('load', loadListener, { once: true })
  }
}

onMounted(() => {
  // 异步静默拉取待审核红点，不阻塞路由切换
  adminStore.fetchPendingAuditCount()
  // window load 完成并延迟 3000ms 后再静默预加载其余后台路由 chunk
  preloadOtherAdminChunks()
})

onUnmounted(() => {
  preloadCancelled = true
  if (loadListener && typeof window !== 'undefined') {
    window.removeEventListener('load', loadListener)
  }
  if (idleHandle && typeof window !== 'undefined' && typeof window.cancelIdleCallback === 'function') {
    window.cancelIdleCallback(idleHandle)
  }
  if (delayTimer) clearTimeout(delayTimer)
  if (fallbackTimer) clearTimeout(fallbackTimer)
})
</script>

<template>
  <div class="admin-root">
    <!-- 极简浅色侧边栏 -->
    <aside class="admin-aside" :class="{ collapsed: isCollapsed }">
      <div class="brand" @click="router.push('/admin/dashboard')">
        <div class="brand-logo">
          <img :src="logoImg" alt="校园失物招领" class="brand-logo-img" />
        </div>
        <div v-if="!isCollapsed" class="brand-info">
          <span class="brand-title">失物招领</span>
          <span class="brand-sub">Admin Console</span>
        </div>
      </div>

      <nav class="admin-menu" aria-label="后台导航">
        <el-tooltip
          v-for="item in menuItems"
          :key="item.path"
          :content="item.hasBadge && pendingCount > 0 ? `${item.label}（${pendingCount} 待审核）` : item.label"
          placement="right"
          :disabled="!isCollapsed"
        >
          <router-link :to="item.path" class="menu-item" active-class="active">
            <span class="menu-icon-wrap">
              <component :is="item.icon" :size="18" :stroke-width="1.75" class="menu-icon" />
              <span
                v-if="isCollapsed && item.hasBadge && pendingCount > 0"
                class="collapsed-dot"
              ></span>
            </span>
            <span v-if="!isCollapsed" class="menu-text">{{ item.label }}</span>
            <span
              v-if="!isCollapsed && item.hasBadge && pendingCount > 0"
              class="menu-badge tabular-nums"
            >
              {{ pendingBadgeText }}
            </span>
          </router-link>
        </el-tooltip>
      </nav>

      <div class="aside-footer">
        <button
          type="button"
          class="collapse-btn"
          :title="isCollapsed ? '展开侧边栏' : '折叠侧边栏'"
          @click="isCollapsed = !isCollapsed"
        >
          <PanelLeftOpen v-if="isCollapsed" :size="17" :stroke-width="1.75" />
          <PanelLeftClose v-else :size="17" :stroke-width="1.75" />
          <span v-if="!isCollapsed">收起菜单</span>
        </button>
      </div>
    </aside>

    <!-- 主内容区域 -->
    <div class="admin-main">
      <!-- 增强顶栏 -->
      <header class="admin-header">
        <div class="header-left">
          <nav class="breadcrumb" aria-label="面包屑导航">
            <router-link to="/admin/dashboard" class="crumb-root">管理后台</router-link>
            <ChevronRight :size="14" :stroke-width="1.75" class="crumb-sep" />
            <span class="crumb-current">{{ currentBreadcrumb }}</span>
          </nav>
        </div>

        <div class="header-right">
          <!-- 待审核消息铃铛 -->
          <el-tooltip
            :content="pendingCount > 0 ? `${pendingCount} 条待审核记录，点击处理` : '暂无待审核记录'"
            placement="bottom"
          >
            <button
              type="button"
              class="header-icon-btn"
              aria-label="待审核消息"
              @click="goToClaims"
            >
              <Bell :size="18" :stroke-width="1.75" />
              <span v-if="pendingCount > 0" class="bell-badge tabular-nums">
                {{ pendingBadgeText }}
              </span>
            </button>
          </el-tooltip>

          <!-- 返回前台轻量按钮 -->
          <button type="button" class="frontend-link-btn" @click="goToFrontend">
            <ExternalLink :size="15" :stroke-width="1.75" />
            <span>返回前台</span>
          </button>

          <span class="header-divider"></span>

          <!-- 当前管理员头像与下拉菜单 -->
          <el-dropdown trigger="click" placement="bottom-end">
            <div class="user-trigger">
              <el-avatar :size="30" :src="avatarUrl" class="admin-avatar">
                {{ userInitial }}
              </el-avatar>
              <span class="user-name">{{ currentUser.username }}</span>
              <ChevronDown :size="14" :stroke-width="1.75" class="user-caret" />
            </div>
            <template #dropdown>
              <el-dropdown-menu class="admin-user-dropdown">
                <div class="dropdown-profile">
                  <div class="profile-name">{{ currentUser.username }}</div>
                  <div class="profile-role">{{ currentUser.email ? maskEmail(currentUser.email) : '系统管理员' }}</div>
                </div>
                <el-dropdown-item divided class="logout-dropdown-item" @click="handleLogout">
                  <span class="dropdown-item-inner">
                    <LogOut :size="15" :stroke-width="1.75" />
                    <span>退出登录</span>
                  </span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="admin-content">
        <div class="admin-content-inner">
          <router-view v-slot="{ Component }">
            <KeepAlive :include="adminCachedViews">
              <component :is="Component" />
            </KeepAlive>
          </router-view>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped lang="scss">
.admin-root {
  display: flex;
  min-height: 100vh;
  width: 100%;
  background: #f8fafc;
}

/* 侧边栏 */
.admin-aside {
  width: 236px;
  flex-shrink: 0;
  background: #ffffff;
  border-right: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  transition: width 0.2s ease;
  position: sticky;
  top: 0;
  height: 100vh;
  z-index: 20;

  &.collapsed {
    width: 68px;

    .brand {
      justify-content: center;
      padding: 0;
    }

    .admin-menu {
      padding: 16px 10px;
    }

    .menu-item {
      justify-content: center;
      padding: 10px;
    }

    .collapse-btn {
      justify-content: center;
      padding: 9px;
    }
  }
}

.brand {
  height: 60px;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 18px;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s ease;

  .brand-logo {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    overflow: hidden;
    background: transparent;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    filter: drop-shadow(0 3px 6px rgba(37, 99, 235, 0.22));
  }

  .brand-logo-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .brand-info {
    display: flex;
    flex-direction: column;
    min-width: 0;

    .brand-title {
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.25;
      letter-spacing: -0.01em;
    }

    .brand-sub {
      font-size: 11px;
      font-weight: 500;
      color: #94a3b8;
      line-height: 1.2;
      margin-top: 1px;
    }
  }
}

.admin-menu {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px 12px;
  overflow-y: auto;
}

.menu-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 9px;
  color: #475569;
  font-size: 14px;
  font-weight: 400;
  text-decoration: none;
  transition: all 0.2s ease;
  white-space: nowrap;

  .menu-icon-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .menu-icon {
    color: #64748b;
    transition: color 0.2s ease;
  }

  .menu-text {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .menu-badge {
    min-width: 20px;
    height: 20px;
    padding: 0 6px;
    border-radius: 999px;
    background: #fef2f2;
    color: #ef4444;
    font-size: 11px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
  }

  .collapsed-dot {
    position: absolute;
    top: -2px;
    right: -3px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #ef4444;
    border: 1.5px solid #ffffff;
  }

  &:hover {
    background: #f8fafc;
    color: #0f172a;

    .menu-icon {
      color: #334155;
    }
  }

  &.active {
    background: #eff6ff;
    color: #2563eb;
    font-weight: 500;

    .menu-icon {
      color: #2563eb;
    }

    .menu-badge {
      background: #ef4444;
      color: #ffffff;
    }
  }
}

.aside-footer {
  padding: 12px;
  border-top: 1px solid #f1f5f9;
  flex-shrink: 0;

  .collapse-btn {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 9px 12px;
    border: 1px solid transparent;
    border-radius: 8px;
    background: transparent;
    color: #64748b;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
      background: #f8fafc;
      border-color: #e2e8f0;
      color: #0f172a;
    }
  }
}

/* 右侧主体 */
.admin-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.admin-header {
  position: sticky;
  top: 0;
  z-index: 15;
  height: 60px;
  padding: 0 28px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;

  .crumb-root {
    color: #64748b;
    font-weight: 400;
    transition: color 0.2s ease;

    &:hover {
      color: #2563eb;
    }
  }

  .crumb-sep {
    color: #cbd5e1;
  }

  .crumb-current {
    color: #0f172a;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-icon-btn {
  position: relative;
  width: 36px;
  height: 36px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: transparent;
  color: #475569;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: #f8fafc;
    border-color: #e2e8f0;
    color: #0f172a;
  }

  .bell-badge {
    position: absolute;
    top: 2px;
    right: 2px;
    min-width: 17px;
    height: 17px;
    padding: 0 4px;
    border-radius: 999px;
    background: #ef4444;
    color: #ffffff;
    font-size: 10px;
    font-weight: 600;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1.5px solid #ffffff;
  }
}

.frontend-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #475569;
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

.header-divider {
  width: 1px;
  height: 20px;
  background: #e2e8f0;
  margin: 0 2px;
}

.user-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px 4px 4px;
  border-radius: 999px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: #f8fafc;
    border-color: #e2e8f0;
  }

  .admin-avatar {
    background: #eff6ff;
    color: #2563eb;
    font-weight: 600;
    font-size: 13px;
    border: 1px solid #dbeafe;
  }

  .user-name {
    font-size: 13px;
    font-weight: 500;
    color: #0f172a;
    max-width: 110px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .user-caret {
    color: #94a3b8;
  }
}

.dropdown-profile {
  padding: 10px 16px 8px;
  min-width: 168px;

  .profile-name {
    font-size: 14px;
    font-weight: 600;
    color: #0f172a;
  }

  .profile-role {
    font-size: 12px;
    color: #94a3b8;
    margin-top: 2px;
  }
}

.dropdown-item-inner {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #ef4444;
  font-weight: 500;
}

/* 内容区 */
.admin-content {
  flex: 1;
  padding: 20px 24px 28px;
  overflow-x: hidden;
}

.admin-content-inner {
  width: 100%;
  max-width: 1520px;
  margin: 0 auto;
}

@media (max-width: 1024px) {
  .admin-header {
    padding: 0 18px;
  }

  .admin-content {
    padding: 18px;
  }
}

@media (max-width: 900px) {
  .admin-aside {
    width: 68px;

    .brand-info,
    .menu-text,
    .menu-badge,
    .collapse-btn span {
      display: none;
    }

    .brand {
      justify-content: center;
      padding: 0;
    }

    .menu-item {
      justify-content: center;
      padding: 10px;
    }
  }

  .frontend-link-btn span {
    display: none;
  }
}
</style>
