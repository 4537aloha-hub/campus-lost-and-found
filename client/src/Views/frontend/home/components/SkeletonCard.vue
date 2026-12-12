<script setup>
import SkeletonRect from '@/Views/components/Skeleton/SkeletonRect.vue'
import SkeletonLine from '@/Views/components/Skeleton/SkeletonLine.vue'
</script>

<template>
  <div class="skeleton-feed-card">
    <div class="cover-skeleton">
      <SkeletonRect w="100%" h="100%" :radius="0" />
    </div>
    <div class="body-skeleton">
      <SkeletonLine w="72%" h="18px" />
      <div class="desc-skeleton">
        <SkeletonLine w="100%" h="13px" />
        <SkeletonLine w="80%" h="13px" />
      </div>
      <div class="meta-skeleton">
        <SkeletonLine w="45%" h="12px" />
        <SkeletonLine w="25%" h="12px" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.skeleton-feed-card {
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #ebeef5;
  overflow: hidden;
}

.cover-skeleton {
  width: 100%;
  aspect-ratio: 4 / 3;
}

.body-skeleton {
  padding: 14px 16px 16px;
}

.desc-skeleton {
  margin: 10px 0 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.meta-skeleton {
  padding-top: 10px;
  border-top: 1px solid #f1f5f9;
  display: flex;
  justify-content: space-between;
}
</style>
