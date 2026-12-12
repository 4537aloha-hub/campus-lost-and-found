<script setup>
defineProps({
  title: {
    required: true,
    type: String
  },
  subtitle: {
    type: String,
    default: ''
  }
})
</script>

<template>
  <section class="page-container campus-card">
    <div class="page-header">
      <div class="title-wrap">
        <h2 class="page-title">{{ title }}</h2>
        <p v-if="subtitle" class="page-subtitle">{{ subtitle }}</p>
      </div>
      <div class="header-actions">
        <slot name="button" />
      </div>
    </div>

    <div class="table-content">
      <slot name="table" />
    </div>
  </section>
</template>

<style scoped lang="scss">
.page-container {
  width: 100%;
  padding: 22px 24px 26px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding-bottom: 18px;
  margin-bottom: 18px;
  border-bottom: 1px solid #f1f5f9;
  flex-wrap: wrap;

  .page-title {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    color: #0f172a;
  }

  .page-subtitle {
    margin: 4px 0 0;
    font-size: 13px;
    color: #64748b;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }
}

.table-content {
  width: 100%;
  overflow-x: auto;
}

@media (max-width: 600px) {
  .page-container {
    padding: 16px 14px 20px;
  }
}
</style>
