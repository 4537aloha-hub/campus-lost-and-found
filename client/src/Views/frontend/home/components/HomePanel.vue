<script setup>
import { ArrowRight } from '@element-plus/icons-vue'

defineProps({
  title: {
    type: String,
    required: true
  },
  subtitle: {
    type: String,
    default: ''
  },
  moreLink: {
    type: String,
    default: ''
  },
  moreText: {
    type: String,
    default: '查看全部'
  },
  accent: {
    type: String,
    default: '#2563eb'
  }
})
</script>

<template>
  <section class="home-panel">
    <div class="panel-header">
      <div class="title-group">
        <span class="title-bar" :style="{ background: accent }"></span>
        <div>
          <h2 class="panel-title">{{ title }}</h2>
          <p v-if="subtitle" class="panel-subtitle">{{ subtitle }}</p>
        </div>
      </div>

      <RouterLink v-if="moreLink" :to="moreLink" class="more-link">
        <span>{{ moreText }}</span>
        <el-icon><ArrowRight /></el-icon>
      </RouterLink>
    </div>

    <div class="panel-body">
      <slot />
    </div>
  </section>
</template>

<style scoped lang="scss">
.home-panel {
  max-width: 1240px;
  margin: 34px auto;
  padding: 0 24px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  gap: 12px;
}

.title-group {
  display: flex;
  align-items: center;
  gap: 12px;

  .title-bar {
    width: 4px;
    height: 24px;
    border-radius: 999px;
    flex-shrink: 0;
  }

  .panel-title {
    margin: 0;
    font-size: 21px;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.2;
  }

  .panel-subtitle {
    margin: 4px 0 0;
    font-size: 13px;
    color: #64748b;
  }
}

.more-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  font-weight: 500;
  color: #2563eb;
  padding: 6px 12px;
  border-radius: 999px;
  transition: all 0.2s ease;

  &:hover {
    background: #eff6ff;
    transform: translateX(2px);
  }
}

.panel-body {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

@media (max-width: 1080px) {
  .panel-body {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .home-panel {
    padding: 0 14px;
    margin: 24px auto;
  }

  .panel-body {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
}

@media (max-width: 480px) {
  .panel-body {
    grid-template-columns: 1fr;
  }
}
</style>
