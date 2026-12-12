<script setup>
import SkeletonRect from '@/Views/components/Skeleton/SkeletonRect.vue'
import SkeletonLine from '@/Views/components/Skeleton/SkeletonLine.vue'
</script>

<template>
  <div class="skeleton-hall-card">
    <div class="cover">
      <SkeletonRect w="100%" h="100%" :radius="0" />
    </div>
    <div class="info">
      <SkeletonLine w="70%" h="18px" />
      <div class="lines">
        <SkeletonLine w="100%" h="13px" />
        <SkeletonLine w="78%" h="13px" />
      </div>
      <div class="footer">
        <SkeletonLine w="45%" h="12px" />
        <SkeletonLine w="24%" h="12px" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.skeleton-hall-card {
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #ebeef5;
  overflow: hidden;
}

.cover {
  width: 100%;
  aspect-ratio: 4 / 3;
}

.info {
  padding: 14px 16px 16px;
}

.lines {
  margin: 10px 0 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.footer {
  padding-top: 10px;
  border-top: 1px solid #f1f5f9;
  display: flex;
  justify-content: space-between;
}
</style>
