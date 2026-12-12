<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import PageContainer from '@/Views/components/PageContainer.vue'
import Pagination from '@/Views/components/Pagination.vue'
import AppImage from '@/Views/components/AppImage.vue'
import { getClaimHistory } from '@/api/user.js'
import timeFormat from '@/utils/deteFormat.js'

const router = useRouter()
const historyClaims = ref([])
const loading = ref(false)
const total = ref(0)

const params = ref({
  pageNum: 1,
  pageSize: 10
})

const statusMetaMap = {
  approved: { text: '已通过', type: 'success' },
  rejected: { text: '已拒绝', type: 'danger' },
  cancelled: { text: '已取消', type: 'info' },
  pending: { text: '待处理', type: 'warning' }
}

const getStatusMeta = (status) => statusMetaMap[status] || { text: status || '未知', type: 'info' }

const fetchClaimHistory = async () => {
  loading.value = true
  try {
    const res = await getClaimHistory()
    historyClaims.value = res?.data?.list || []
    total.value = Number(res?.data?.total || 0)
  } catch (err) {
    ElMessage.error(err?.message || '获取认领历史失败')
  } finally {
    loading.value = false
  }
}

const onPageChange = (pageNum) => {
  params.value.pageNum = pageNum
  fetchClaimHistory()
}

onMounted(() => {
  fetchClaimHistory()
})
</script>

<template>
  <PageContainer title="认领处理历史">
    <template #table>
      <div v-loading="loading">
        <div v-if="!loading && historyClaims.length === 0" class="empty-wrap">
          <el-empty description="暂无已处理的认领历史记录" :image-size="100">
            <el-button type="primary" plain round @click="router.push('/user/claims/pending')">
              查看待处理认领
            </el-button>
          </el-empty>
        </div>

        <template v-else>
          <el-table :data="historyClaims" style="width: 100%">
            <el-table-column label="物品信息" min-width="210">
              <template #default="{ row }">
                <div class="item-cell">
                  <div class="thumb-box">
                    <AppImage :src="row.picture" compact preview radius="8px" />
                  </div>
                  <span class="item-title">{{ row.title }}</span>
                </div>
              </template>
            </el-table-column>

            <el-table-column prop="applicant_name" label="申请用户" width="125" />

            <el-table-column label="申请时间" width="150">
              <template #default="{ row }">
                <span class="time-text">{{ timeFormat(row.created_at) }}</span>
              </template>
            </el-table-column>

            <el-table-column label="处理时间" width="150">
              <template #default="{ row }">
                <span class="time-text">{{ timeFormat(row.updated_at) }}</span>
              </template>
            </el-table-column>

            <el-table-column label="处理结果" width="110" align="center">
              <template #default="{ row }">
                <el-tag
                  :type="getStatusMeta(row.status).type"
                  effect="light"
                  round
                  size="small"
                >
                  {{ getStatusMeta(row.status).text }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>

          <Pagination
            :total="total"
            :params="params"
            @page-change="onPageChange"
          />
        </template>
      </div>
    </template>
  </PageContainer>
</template>

<style scoped lang="scss">
.empty-wrap {
  padding: 40px 0;
}

.item-cell {
  display: flex;
  align-items: center;
  gap: 12px;

  .thumb-box {
    width: 50px;
    height: 50px;
    flex-shrink: 0;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid #f1f5f9;
  }

  .item-title {
    font-size: 14px;
    font-weight: 600;
    color: #0f172a;
  }
}

.time-text {
  font-size: 13px;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}
</style>
