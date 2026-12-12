<script setup>
defineProps({
  total: {
    type: Number,
    default: 0
  },
  params: {
    type: Object,
    default: () => ({ pageNum: 1, pageSize: 12 })
  }
})

const emit = defineEmits(['page-change'])

const onPageChange = (page) => {
  emit('page-change', page)
}
</script>

<template>
  <div v-if="total > 0" class="pagination">
    <el-pagination
      v-model:current-page="params.pageNum"
      :page-size="params.pageSize"
      background
      layout="total, prev, pager, next, jumper"
      :total="total"
      @current-change="onPageChange"
    />
  </div>
</template>

<style lang="scss" scoped>
.pagination {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}
</style>
