<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Message, Lock, UserFilled, Checked } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/modules/userstore'

const router = useRouter()
const userStore = useUserStore()

const user = computed(() => userStore.userInfo || {})

const isProfileComplete = computed(() => Boolean(user.value.grade && user.value.major))

const securityItems = computed(() => [
  {
    key: 'email',
    title: '绑定邮箱',
    tagText: user.value.email ? '已绑定' : '未绑定',
    tagType: user.value.email ? 'success' : 'warning',
    btnText: user.value.email ? '更换邮箱' : '去绑定',
    btnType: user.value.email ? 'default' : 'primary',
    icon: Message,
    iconColor: '#2563eb',
    iconBg: '#eff6ff',
    action: () => router.push({ name: 'verifyoldemail' })
  },
  {
    key: 'password',
    title: '设定密码',
    tagText: '已设置',
    tagType: 'success',
    btnText: '修改密码',
    btnType: 'primary',
    plain: true,
    icon: Lock,
    iconColor: '#10b981',
    iconBg: '#ecfdf5',
    action: () => router.push({ name: 'verifypwdemail' })
  },
  {
    key: 'profile',
    title: '个人资料',
    tagText: isProfileComplete.value ? '已完善' : '待补充',
    tagType: isProfileComplete.value ? 'success' : 'info',
    btnText: '修改资料',
    btnType: 'default',
    icon: UserFilled,
    iconColor: '#f59e0b',
    iconBg: '#fffbeb',
    action: () => router.push({ name: 'edituserinfo' })
  }
])
</script>

<template>
  <div class="security-page">
    <!-- 顶部安全状态概览 -->
    <div class="security-banner campus-card">
      <div class="banner-icon">
        <el-icon><Checked /></el-icon>
      </div>
      <div class="banner-text">
        <h2>账号安全中心</h2>
      </div>
    </div>

    <!-- 三项安全设置卡片 -->
    <div class="security-list">
      <div
        v-for="item in securityItems"
        :key="item.key"
        class="security-card campus-card"
      >
        <div
          class="item-icon"
          :style="{ background: item.iconBg, color: item.iconColor }"
        >
          <el-icon><component :is="item.icon" /></el-icon>
        </div>

        <div class="item-body">
          <div class="item-head">
            <span class="item-title">{{ item.title }}</span>
            <el-tag :type="item.tagType" size="small" effect="light" round>
              {{ item.tagText }}
            </el-tag>
          </div>
        </div>

        <div class="item-action">
          <el-button
            :type="item.btnType"
            :plain="item.plain"
            round
            @click="item.action"
          >
            {{ item.btnText }}
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.security-page {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.security-banner {
  padding: 22px 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  background: linear-gradient(120deg, #eff6ff 0%, #ffffff 65%);

  .banner-icon {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    background: #2563eb;
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    flex-shrink: 0;
    box-shadow: 0 6px 14px rgba(37, 99, 235, 0.24);
  }

  .banner-text {
    h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
    }
  }
}

.security-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.security-card {
  padding: 20px 24px;
  display: flex;
  align-items: center;
  gap: 18px;
  transition: all 0.2s ease;

  &:hover {
    border-color: #dbeafe;
    box-shadow: 0 6px 18px rgba(37, 99, 235, 0.08);
  }

  .item-icon {
    width: 46px;
    height: 46px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    flex-shrink: 0;
  }

  .item-body {
    flex: 1;
    min-width: 0;

    .item-head {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .item-title {
      font-size: 15.5px;
      font-weight: 600;
      color: #0f172a;
    }
  }

  .item-action {
    flex-shrink: 0;

    .el-button {
      min-width: 96px;
    }
  }
}

@media (max-width: 640px) {
  .security-card {
    flex-direction: column;
    align-items: flex-start;
    padding: 16px;

    .item-action {
      width: 100%;

      .el-button {
        width: 100%;
      }
    }
  }
}
</style>
