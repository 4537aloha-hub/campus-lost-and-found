<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import {
  Edit,
  Lock,
  Goods,
  Bell,
  ChatDotRound,
  ArrowRight
} from '@element-plus/icons-vue'
import {
  User,
  IdCard,
  GraduationCap,
  BookOpen,
  Mail,
  Calendar,
  Copy,
  Check,
  Plus,
  Pencil
} from 'lucide-vue-next'
import { useUserStore } from '@/stores/modules/userstore'
import { maskEmail } from '@/utils/mask'

const router = useRouter()
const userStore = useUserStore()

const user = computed(() => userStore.userInfo)
const copiedStudentId = ref(false)
let copyTimer = null

const avatarSrc = computed(() => {
  const raw = user.value?.avatar
  if (!raw || raw === '/default-avatar.png') return ''
  return raw
})

const userInitial = computed(() => {
  const name = user.value?.username || '同'
  return name.slice(0, 1).toUpperCase()
})

// 兼容多种注册时间字段名并格式化为 YYYY-MM-DD
const formattedRegisterDate = computed(() => {
  const raw =
    user.value?.create_time ||
    user.value?.created_at ||
    user.value?.createTime ||
    user.value?.register_time
  if (!raw) return '--'
  const parsed = dayjs(raw)
  return parsed.isValid() ? parsed.format('YYYY-MM-DD') : String(raw).slice(0, 10)
})

// 脱敏后的绑定邮箱（如 453***@gmail.com）
const maskedEmail = computed(() => maskEmail(user.value?.email))

// 仅在静默刷新且尚未拿到字段值时展示局部骨架占位
const isFieldLoading = (val) => {
  return userStore.profileRefreshing && (!val || val === '--')
}

// 动态计算资料完整度（基于 6 项核心资料字段）
const profileCompleteness = computed(() => {
  if (!user.value) return 0
  const checks = [
    Boolean(user.value.username && String(user.value.username).trim()),
    Boolean(user.value.student_id && String(user.value.student_id).trim()),
    Boolean(user.value.grade && String(user.value.grade).trim()),
    Boolean(user.value.major && String(user.value.major).trim()),
    Boolean(user.value.email && String(user.value.email).trim()),
    Boolean(avatarSrc.value || formattedRegisterDate.value !== '--')
  ]
  const filled = checks.filter(Boolean).length
  return Math.round((filled / checks.length) * 100)
})

const completenessTone = computed(() => {
  if (profileCompleteness.value >= 100) return 'green'
  if (profileCompleteness.value >= 60) return 'blue'
  return 'amber'
})

const goToEditProfile = () => {
  router.push({ name: 'edituserinfo' })
}

const goToSecurity = () => {
  router.push('/user/security')
}

// 复制学号到剪贴板
const copyStudentId = async () => {
  const text = user.value?.student_id
  if (!text) return
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(String(text))
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = String(text)
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    copiedStudentId.value = true
    ElMessage.success('已复制学号')
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copiedStudentId.value = false
    }, 1800)
  } catch {
    ElMessage.error('复制失败，请手动复制')
  }
}

const quickCards = computed(() => [
  {
    title: '账号安全',
    icon: Lock,
    color: '#2563eb',
    bg: '#eff6ff',
    to: '/user/security'
  },
  {
    title: '我发布的招领',
    icon: Goods,
    color: '#10b981',
    bg: '#ecfdf5',
    to: '/user/found'
  },
  {
    title: '待处理认领',
    icon: Bell,
    color: '#f59e0b',
    bg: '#fffbeb',
    to: '/user/claims/pending'
  },
  {
    title: '发起的会话',
    icon: ChatDotRound,
    color: '#8b5cf6',
    bg: '#f5f3ff',
    to: '/user/chats'
  }
])

onMounted(() => {
  // 已有缓存时先渲染主体；若缺少注册时间或完整资料则在后台静默刷新，不阻塞首屏
  if (
    userStore.token &&
    (!user.value ||
      (!user.value.create_time && !user.value.created_at && !user.value.createTime))
  ) {
    userStore.fetchUserOverview().catch(() => {})
  }
})
</script>

<template>
  <div class="profile-page">
    <template v-if="user">
      <!-- 顶部统一浅蓝渐变个人名片横幅 -->
      <section class="hero-card">
        <div class="hero-identity">
          <el-avatar :size="72" :src="avatarSrc" class="hero-avatar">
            {{ userInitial }}
          </el-avatar>
          <div class="hero-text">
            <div class="name-row">
              <h2 class="username">{{ user.username }}</h2>
              <el-tag type="primary" effect="light" round size="small">
                {{ user.role === 'admin' ? '管理员' : '在校学生' }}
              </el-tag>
            </div>
            <p class="sub-info">
              学号：<span class="tabular-nums">{{ user.student_id || '未填写' }}</span>
              <span class="dot">·</span>
              {{ user.major || '暂未填写专业' }}
              <template v-if="user.grade">（{{ user.grade }}）</template>
            </p>
          </div>
        </div>

        <el-button
          type="primary"
          round
          class="edit-btn"
          :icon="Edit"
          @click="goToEditProfile"
        >
          编辑资料
        </el-button>
      </section>

      <!-- 基本资料：现代极简 SaaS 微卡片信息网格 -->
      <section class="info-card campus-card">
        <div class="section-header">
          <h3>基本资料</h3>

          <div class="section-actions">
            <span :class="['completeness-pill tabular-nums', completenessTone]">
              <span class="pill-dot"></span>
              <span>完整度 {{ profileCompleteness }}%</span>
            </span>
            <button type="button" class="ghost-edit-btn" @click="goToEditProfile">
              <Pencil :size="13" :stroke-width="1.75" />
              <span>编辑资料</span>
            </button>
          </div>
        </div>

        <div class="info-grid">
          <!-- 1. 用户名 -->
          <div class="info-tile">
            <div class="tile-label">
              <User :size="14" :stroke-width="1.75" class="tile-icon" />
              <span>用户名</span>
            </div>
            <div class="tile-value" :title="user.username">
              {{ user.username || '未填写' }}
            </div>
          </div>

          <!-- 2. 学号（悬停可复制） -->
          <div class="info-tile copyable-tile">
            <div class="tile-label">
              <IdCard :size="14" :stroke-width="1.75" class="tile-icon" />
              <span>学号</span>
            </div>
            <div class="tile-value-row">
              <span class="tile-value tabular-nums" :title="user.student_id">
                {{ user.student_id || '未填写' }}
              </span>
              <button
                v-if="user.student_id"
                type="button"
                class="copy-btn"
                :class="{ copied: copiedStudentId }"
                :title="copiedStudentId ? '已复制' : '复制学号'"
                @click="copyStudentId"
              >
                <Check v-if="copiedStudentId" :size="14" :stroke-width="2" />
                <Copy v-else :size="14" :stroke-width="1.75" />
              </button>
            </div>
          </div>

          <!-- 3. 年级（未填写时交互式引导） -->
          <div class="info-tile">
            <div class="tile-label">
              <GraduationCap :size="14" :stroke-width="1.75" class="tile-icon" />
              <span>年级</span>
            </div>
            <el-skeleton v-if="isFieldLoading(user.grade)" animated class="tile-skeleton">
              <template #template>
                <el-skeleton-item variant="text" style="width: 96px; height: 18px;" />
              </template>
            </el-skeleton>
            <div v-else-if="user.grade" class="tile-value" :title="user.grade">
              {{ user.grade }}
            </div>
            <button v-else type="button" class="fill-guide-btn" @click="goToEditProfile">
              <Plus :size="13" :stroke-width="2" />
              <span>点击补充年级</span>
            </button>
          </div>

          <!-- 4. 专业（未填写时交互式引导） -->
          <div class="info-tile">
            <div class="tile-label">
              <BookOpen :size="14" :stroke-width="1.75" class="tile-icon" />
              <span>专业</span>
            </div>
            <el-skeleton v-if="isFieldLoading(user.major)" animated class="tile-skeleton">
              <template #template>
                <el-skeleton-item variant="text" style="width: 120px; height: 18px;" />
              </template>
            </el-skeleton>
            <div v-else-if="user.major" class="tile-value" :title="user.major">
              {{ user.major }}
            </div>
            <button v-else type="button" class="fill-guide-btn" @click="goToEditProfile">
              <Plus :size="13" :stroke-width="2" />
              <span>点击补充专业</span>
            </button>
          </div>

          <!-- 5. 绑定邮箱（附绿色已绑定胶囊，脱敏显示） -->
          <div class="info-tile">
            <div class="tile-label-row">
              <div class="tile-label">
                <Mail :size="14" :stroke-width="1.75" class="tile-icon" />
                <span>绑定邮箱</span>
              </div>
              <span v-if="user.email" class="bound-pill">已绑定</span>
            </div>
            <el-skeleton v-if="isFieldLoading(user.email)" animated class="tile-skeleton">
              <template #template>
                <el-skeleton-item variant="text" style="width: 148px; height: 18px;" />
              </template>
            </el-skeleton>
            <div v-else-if="user.email" class="tile-value email-value">
              {{ maskedEmail }}
            </div>
            <button v-else type="button" class="fill-guide-btn" @click="goToSecurity">
              <Plus :size="13" :stroke-width="2" />
              <span>点击绑定邮箱</span>
            </button>
          </div>

          <!-- 6. 注册时间 -->
          <div class="info-tile">
            <div class="tile-label">
              <Calendar :size="14" :stroke-width="1.75" class="tile-icon" />
              <span>注册时间</span>
            </div>
            <el-skeleton v-if="isFieldLoading(formattedRegisterDate)" animated class="tile-skeleton">
              <template #template>
                <el-skeleton-item variant="text" style="width: 108px; height: 18px;" />
              </template>
            </el-skeleton>
            <div v-else class="tile-value tabular-nums">
              {{ formattedRegisterDate }}
            </div>
          </div>
        </div>
      </section>

      <!-- 快捷功能入口卡片 -->
      <section class="quick-grid">
        <div
          v-for="card in quickCards"
          :key="card.title"
          class="quick-card campus-card campus-card-hover"
          @click="router.push(card.to)"
        >
          <div class="quick-icon" :style="{ background: card.bg, color: card.color }">
            <el-icon><component :is="card.icon" /></el-icon>
          </div>
          <div class="quick-content">
            <div class="quick-title">{{ card.title }}</div>
          </div>
          <el-icon class="quick-arrow"><ArrowRight /></el-icon>
        </div>
      </section>
    </template>

    <div v-else-if="userStore.token" class="campus-card profile-skeleton-card">
      <el-skeleton animated :rows="5" />
    </div>

    <div v-else class="campus-card empty-card">
      <el-empty description="请先登录后查看个人资料">
        <el-button type="primary" round @click="router.push('/login')">前往登录</el-button>
      </el-empty>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.profile-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
}

.tile-skeleton {
  display: flex;
  align-items: center;
  min-height: 22px;
}

.profile-skeleton-card {
  padding: 28px;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

.hero-card {
  background: linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%);
  border: 1px solid #dbeafe;
  border-radius: 12px;
  padding: 24px 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.05);

  .hero-identity {
    display: flex;
    align-items: center;
    gap: 18px;
    min-width: 0;
  }

  .hero-avatar {
    border: 3px solid #ffffff;
    background: linear-gradient(135deg, #2563eb 0%, #60a5fa 100%);
    color: #ffffff;
    font-size: 26px;
    font-weight: 700;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.18);
    flex-shrink: 0;
  }

  .hero-text {
    min-width: 0;

    .name-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .username {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.3;
    }

    .sub-info {
      margin: 6px 0 0;
      font-size: 13.5px;
      color: #475569;
      line-height: 1.5;

      .dot {
        margin: 0 6px;
        color: #94a3b8;
      }
    }
  }

  .edit-btn {
    flex-shrink: 0;
    font-weight: 500;
  }
}

/* 基本资料微卡片信息网格 */
.info-card {
  padding: 22px 24px 24px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);

  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 18px;

    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: #0f172a;
      line-height: 1.35;
    }

    .section-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }
  }
}

.completeness-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;

  .pill-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  &.green {
    background: #ecfdf5;
    color: #059669;
    .pill-dot {
      background: #10b981;
    }
  }

  &.blue {
    background: #eff6ff;
    color: #2563eb;
    .pill-dot {
      background: #2563eb;
    }
  }

  &.amber {
    background: #fffbeb;
    color: #d97706;
    .pill-dot {
      background: #f59e0b;
    }
  }
}

.ghost-edit-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: #475569;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: #eff6ff;
    color: #2563eb;
  }
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.info-tile {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  background: #f8fafc;
  border: 1px solid #f1f5f9;
  border-radius: 10px;
  padding: 14px 16px;
  min-width: 0;
  transition: all 0.2s ease;

  &:hover {
    background: #ffffff;
    border-color: #e2e8f0;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
  }
}

.tile-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tile-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: #64748b;

  .tile-icon {
    color: #94a3b8;
    flex-shrink: 0;
  }
}

.bound-pill {
  padding: 1px 7px;
  border-radius: 999px;
  background: #ecfdf5;
  color: #059669;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.5;
  flex-shrink: 0;
}

.tile-value-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.tile-value {
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.email-value {
    font-size: 14px;
  }
}

.copy-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  flex-shrink: 0;
  opacity: 0;
  transition: all 0.2s ease;

  &:hover {
    background: #eff6ff;
    border-color: #dbeafe;
    color: #2563eb;
  }

  &.copied {
    opacity: 1;
    background: #ecfdf5;
    border-color: #a7f3d0;
    color: #10b981;
  }
}

.copyable-tile:hover .copy-btn {
  opacity: 1;
}

.fill-guide-btn {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 7px;
  border: 1px dashed #bfdbfe;
  background: #eff6ff;
  color: #2563eb;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: #dbeafe;
    border-color: #93c5fd;
    color: #1d4ed8;
  }
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.quick-card {
  padding: 18px 20px;
  display: flex;
  align-items: center;
  gap: 14px;
  cursor: pointer;

  .quick-icon {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    flex-shrink: 0;
  }

  .quick-content {
    flex: 1;
    min-width: 0;

    .quick-title {
      font-size: 15px;
      font-weight: 600;
      color: #0f172a;
    }
  }

  .quick-arrow {
    color: #94a3b8;
    font-size: 16px;
    flex-shrink: 0;
    transition: transform 0.2s ease, color 0.2s ease;
  }

  &:hover .quick-arrow {
    color: #64748b;
    transform: translateX(2px);
  }
}

.empty-card {
  padding: 56px 20px;
}

@media (max-width: 1024px) {
  .info-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .hero-card {
    padding: 20px 18px;
  }

  .quick-grid {
    grid-template-columns: 1fr;
  }

  .info-card {
    padding: 18px 16px;
  }

  .copy-btn {
    opacity: 1;
  }
}

@media (max-width: 520px) {
  .info-grid {
    grid-template-columns: 1fr;
  }
}
</style>
