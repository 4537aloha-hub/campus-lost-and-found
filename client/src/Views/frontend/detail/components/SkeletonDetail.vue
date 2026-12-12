<script setup>
import SkeletonRect from '@/Views/components/Skeleton/SkeletonRect.vue'
import SkeletonLine from '@/Views/components/Skeleton/SkeletonLine.vue'
</script>

<template>
  <div class="detail-page">
    <div class="detail-container">
      <div class="detail-card campus-card">
        <div class="media-col">
          <div class="media-frame">
            <SkeletonRect w="100%" h="100%" :radius="12" />
          </div>
        </div>

        <div class="info-col">
          <div class="badges">
            <SkeletonRect w="76px" h="24px" :radius="12" />
            <SkeletonRect w="64px" h="24px" :radius="12" />
          </div>
          <SkeletonLine w="65%" h="28px" style="margin: 14px 0 20px" />
          <div class="meta-skeleton">
            <SkeletonLine w="70%" h="16px" />
            <SkeletonLine w="55%" h="16px" />
            <SkeletonLine w="60%" h="16px" />
          </div>
          <SkeletonLine w="90px" h="15px" style="margin: 20px 0 10px" />
          <SkeletonLine w="95%" h="14px" />
          <SkeletonLine w="80%" h="14px" style="margin-top: 8px" />
          <div class="actions">
            <SkeletonRect w="168px" h="40px" :radius="20" />
            <SkeletonRect w="152px" h="40px" :radius="20" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.detail-page {
  padding: 48px 24px 56px;
}

.detail-container {
  max-width: 1140px;
  margin: 0 auto;
}

.detail-card {
  display: grid;
  grid-template-columns: 440px minmax(0, 1fr);
  gap: 36px;
  padding: 28px;
}

.media-frame {
  width: 100%;
  aspect-ratio: 1 / 1;
}

.badges {
  display: flex;
  gap: 10px;
}

.meta-skeleton {
  background: #f8fafc;
  border-radius: 12px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.actions {
  margin-top: 32px;
  display: flex;
  gap: 12px;
}

@media (max-width: 960px) {
  .detail-card {
    grid-template-columns: 1fr;
  }
}
</style>
