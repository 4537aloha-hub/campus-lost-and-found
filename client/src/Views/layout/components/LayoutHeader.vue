<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Plus,
  User,
  Document,
  ChatDotRound,
  Lock,
  SwitchButton,
  ArrowDown,
  Menu
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/modules/userstore'
import { preloadFrontendRoute } from '@/utils/routePreload'
import logoImg from '@/assets/imgs/Campus_Lost_Found_Logo.png'

const emit = defineEmits(['open-publish'])

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const mobileDrawerOpen = ref(false)

const navItems = [
  { label: '首页', path: '/home', matchPrefix: '/home' },
  { label: '失物中心', path: '/lost', matchPrefix: '/lost' },
  { label: '失物招领', path: '/publish', matchPrefix: '/publish' },
  { label: '我的', path: '/user/profile', matchPrefix: '/user' }
]

const isNavActive = (item) => {
  if (item.matchPrefix === '/home') {
    return route.path === '/' || route.path === '/home'
  }
  return route.path.startsWith(item.matchPrefix)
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

const handlePublishClick = () => {
  if (!userStore.token) {
    ElMessage.warning('请先登录后再发布信息')
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  emit('open-publish')
}

const handleDropdownCommand = (command) => {
  if (command === 'logout') {
    userStore.loginOut()
    return
  }
  router.push(command)
}

const handleMobileNav = (path) => {
  mobileDrawerOpen.value = false
  router.push(path)
}

const handlePublishHover = () => {
  if (!userStore.token) {
    preloadFrontendRoute('/login')
  } else {
    preloadFrontendRoute('publishDialog')
  }
}

onMounted(() => {
  // 后台静默补全用户信息，不阻塞首屏渲染
  if (userStore.token && !userStore.userInfo) {
    userStore.FetUserInfo({ silentError: true }).catch((err) => {
      console.error('LayoutHeader 获取用户信息失败:', err?.message || err)
    })
  }
})
</script>

<template>
  <header class="campus-navbar">
    <div class="navbar-inner">
      <!-- 左侧 Logo -->
      <RouterLink to="/home" class="brand">
        <div class="brand-logo">
          <el-image :src="logoImg" alt="校园失物招领" fit="cover" class="brand-logo-img" />
        </div>
        <div class="brand-text">
          <span class="brand-name">校园失物招领</span>
          <span class="brand-sub">Campus Lost &amp; Found</span>
        </div>
      </RouterLink>

      <!-- 中间水平导航菜单 -->
      <nav class="nav-menu" aria-label="主导航">
        <RouterLink
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="nav-link"
          :class="{ active: isNavActive(item) }"
          @mouseenter="preloadFrontendRoute(item.path)"
          @focus="preloadFrontendRoute(item.path)"
        >
          <span>{{ item.label }}</span>
          <span class="active-indicator"></span>
        </RouterLink>
      </nav>

      <!-- 右侧操作区 -->
      <div class="nav-actions">
        <el-button
          type="primary"
          round
          class="publish-btn"
          :icon="Plus"
          @mouseenter="handlePublishHover"
          @click="handlePublishClick"
        >
          发布信息
        </el-button>

        <!-- 已登录用户菜单 -->
        <el-dropdown
          v-if="userStore.userInfo"
          trigger="click"
          placement="bottom-end"
          @command="handleDropdownCommand"
        >
          <div class="user-trigger">
            <el-avatar :size="34" :src="avatarSrc" class="user-avatar">
              {{ userInitial }}
            </el-avatar>
            <span class="user-name">{{ userStore.userInfo.username }}</span>
            <el-icon class="caret-icon"><ArrowDown /></el-icon>
          </div>

          <template #dropdown>
            <el-dropdown-menu class="user-dropdown-menu">
              <div class="dropdown-user-brief">
                <div class="brief-name">{{ userStore.userInfo.username }}</div>
                <div class="brief-id">学号：{{ userStore.userInfo.student_id || '--' }}</div>
              </div>
              <el-dropdown-item
                command="/user/profile"
                :icon="User"
                divided
                @mouseenter="preloadFrontendRoute('/user/profile')"
              >
                基本资料
              </el-dropdown-item>
              <el-dropdown-item
                command="/user/found"
                :icon="Document"
                @mouseenter="preloadFrontendRoute('/user/found')"
              >
                我发布的
              </el-dropdown-item>
              <el-dropdown-item
                command="/user/chats"
                :icon="ChatDotRound"
                @mouseenter="preloadFrontendRoute('/user/chats')"
              >
                发起的会话
              </el-dropdown-item>
              <el-dropdown-item
                command="/user/security"
                :icon="Lock"
                @mouseenter="preloadFrontendRoute('/user/security')"
              >
                安全中心
              </el-dropdown-item>
              <el-dropdown-item command="logout" :icon="SwitchButton" divided class="logout-item">
                退出登录
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <!-- 未登录按钮 -->
        <div v-else class="auth-actions">
          <el-button
            text
            @mouseenter="preloadFrontendRoute('/login')"
            @click="router.push('/login')"
          >
            登录
          </el-button>
          <el-button
            plain
            round
            size="small"
            @mouseenter="preloadFrontendRoute('/register')"
            @click="router.push('/register')"
          >
            注册
          </el-button>
        </div>

        <!-- 移动端汉堡按钮 -->
        <el-button
          class="mobile-menu-btn"
          text
          circle
          :icon="Menu"
          @click="mobileDrawerOpen = true"
        />
      </div>
    </div>

    <!-- 移动端抽屉导航 -->
    <el-drawer
      v-model="mobileDrawerOpen"
      direction="rtl"
      size="260px"
      :with-header="false"
      append-to-body
    >
      <div class="mobile-drawer-body">
        <div class="drawer-brand">
          <div class="brand-logo small">
            <el-image :src="logoImg" alt="校园失物招领" fit="cover" class="brand-logo-img" />
          </div>
          <span>校园失物招领</span>
        </div>

        <div class="drawer-nav">
          <div
            v-for="item in navItems"
            :key="item.path"
            class="drawer-nav-item"
            :class="{ active: isNavActive(item) }"
            @click="handleMobileNav(item.path)"
          >
            {{ item.label }}
          </div>
        </div>

        <div class="drawer-footer">
          <el-button
            type="primary"
            round
            style="width: 100%"
            :icon="Plus"
            @click="mobileDrawerOpen = false; handlePublishClick()"
          >
            发布信息
          </el-button>
        </div>
      </div>
    </el-drawer>
  </header>
</template>

<style scoped lang="scss">
.campus-navbar {
  position: sticky;
  top: 0;
  z-index: 1000;
  width: 100%;
  height: 64px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid #ebeef5;
  box-shadow: 0 1px 6px rgba(15, 23, 42, 0.04);
}

.navbar-inner {
  max-width: 1240px;
  height: 100%;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;

  .brand-logo {
    width: 38px;
    height: 38px;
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
    display: block;
  }

  .brand-text {
    display: flex;
    flex-direction: column;
    line-height: 1.2;

    .brand-name {
      font-size: 17px;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: 0.3px;
    }

    .brand-sub {
      font-size: 11px;
      color: #94a3b8;
      font-weight: 500;
    }
  }
}

.nav-menu {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 100%;

  .nav-link {
    position: relative;
    height: 100%;
    padding: 0 18px;
    display: flex;
    align-items: center;
    font-size: 15px;
    font-weight: 500;
    color: #475569;
    transition: color 0.2s ease;

    .active-indicator {
      position: absolute;
      bottom: 8px;
      left: 50%;
      width: 0;
      height: 3px;
      border-radius: 999px;
      background: #2563eb;
      transform: translateX(-50%);
      transition: width 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    }

    &:hover {
      color: #2563eb;
    }

    &.active {
      color: #2563eb;
      font-weight: 600;

      .active-indicator {
        width: 24px;
      }
    }
  }
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
}

.publish-btn {
  font-weight: 600;
  padding: 8px 18px;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.24);
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(37, 99, 235, 0.32);
  }
}

.user-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px 4px 4px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.2s ease;

  &:hover {
    background: #f1f5f9;
    border-color: #e2e8f0;
  }

  .user-avatar {
    background: linear-gradient(135deg, #2563eb 0%, #60a5fa 100%);
    color: #fff;
    font-weight: 600;
    font-size: 14px;
  }

  .user-name {
    font-size: 14px;
    font-weight: 500;
    color: #1e293b;
    max-width: 96px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .caret-icon {
    font-size: 12px;
    color: #94a3b8;
  }
}

.auth-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.mobile-menu-btn {
  display: none;
  font-size: 20px;
}

.dropdown-user-brief {
  padding: 10px 16px 8px;
  min-width: 168px;

  .brief-name {
    font-size: 14px;
    font-weight: 600;
    color: #0f172a;
  }

  .brief-id {
    font-size: 12px;
    color: #94a3b8;
    margin-top: 2px;
  }
}

:deep(.logout-item) {
  color: #ef4444;
}

.mobile-drawer-body {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 8px 4px;

  .drawer-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
    padding-bottom: 18px;
    border-bottom: 1px solid #f1f5f9;

    .brand-logo.small {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      overflow: hidden;
      background: transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      .brand-logo-img {
        width: 100%;
        height: 100%;
        display: block;
      }
    }
  }

  .drawer-nav {
    flex: 1;
    padding: 16px 0;
    display: flex;
    flex-direction: column;
    gap: 6px;

    .drawer-nav-item {
      padding: 12px 16px;
      border-radius: 10px;
      font-size: 15px;
      font-weight: 500;
      color: #475569;
      cursor: pointer;

      &.active {
        background: #eff6ff;
        color: #2563eb;
        font-weight: 600;
      }
    }
  }
}

@media (max-width: 900px) {
  .brand .brand-sub {
    display: none;
  }

  .nav-menu .nav-link {
    padding: 0 12px;
  }
}

@media (max-width: 720px) {
  .navbar-inner {
    padding: 0 14px;
    gap: 10px;
  }

  .nav-menu {
    display: none;
  }

  .publish-btn {
    padding: 8px 12px;
    font-size: 13px;
  }

  .user-trigger .user-name,
  .user-trigger .caret-icon {
    display: none;
  }

  .user-trigger {
    padding: 2px;
  }

  .mobile-menu-btn {
    display: inline-flex;
  }
}
</style>
