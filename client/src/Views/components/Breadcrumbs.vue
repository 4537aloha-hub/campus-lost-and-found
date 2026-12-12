<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/modules/userstore'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const breadcrumbs = computed(() => {
  const { meta } = route
  if (!Array.isArray(meta.breadcrumb)) return []
  return meta.breadcrumb.map((item) => (typeof item === 'string' ? { text: item } : item))
})

const handleBreadcrumbClick = (index, text) => {
  if (index === breadcrumbs.value.length - 1) return

  const textRouteMap = {
    基本资料: 'userinfo',
    账号安全: 'usersecurity',
    验证原邮箱: 'verifyoldemail',
    验证邮箱: 'verifypwdemail',
    设置新邮箱: 'updateemail',
    验证新邮箱: 'newemailverify'
  }

  const targetName = textRouteMap[text]
  if (!targetName) return

  if (targetName === 'verifyoldemail' && userStore.updateEmailStep >= 1) {
    userStore.setUpdateEmailStep(0)
  }
  router.replace({ name: targetName })
}
</script>

<template>
  <el-breadcrumb
    v-if="breadcrumbs.length"
    :separator-icon="ArrowRight"
    class="breadcrumb-wrap"
  >
    <el-breadcrumb-item
      v-for="(item, index) in breadcrumbs"
      :key="index"
      class="breadcrumb-item"
      :class="{ clickable: index < breadcrumbs.length - 1 }"
      @click="handleBreadcrumbClick(index, item.text)"
    >
      {{ item.text }}
    </el-breadcrumb-item>
  </el-breadcrumb>
</template>

<style scoped lang="scss">
.breadcrumb-wrap {
  margin-bottom: 14px;
  font-size: 13px;
}

.breadcrumb-item {
  &.clickable {
    cursor: pointer;

    :deep(.el-breadcrumb__inner) {
      color: #64748b;
      transition: color 0.2s ease;

      &:hover {
        color: #2563eb;
      }
    }
  }

  &:not(.clickable) {
    :deep(.el-breadcrumb__inner) {
      color: #0f172a;
      font-weight: 600;
    }
  }
}
</style>
