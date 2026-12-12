<script setup>
import { topProgress } from '@/utils/topProgress'

const { state } = topProgress
</script>

<template>
  <div
    class="top-progress-bar"
    :class="{ 'is-visible': state.visible }"
    aria-hidden="true"
  >
    <div
      class="top-progress-inner"
      :style="{ width: `${state.percent}%` }"
    ></div>
  </div>
</template>

<style scoped lang="scss">
.top-progress-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  z-index: 9999;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.2s ease;

  &.is-visible {
    opacity: 1;
  }
}

.top-progress-inner {
  height: 100%;
  background: #2563eb;
  box-shadow: 0 0 8px rgba(37, 99, 235, 0.55);
  transition: width 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
</style>
